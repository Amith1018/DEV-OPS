import logging
import random
from datetime import datetime, date
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models.user import User
from app.models.doctor import Doctor
from app.models.appointment import Appointment
from app.models.notification import Notification
from app.services.sns_service import send_sms
from app.services.email_service import send_appointment_confirmation, send_appointment_status_email
from app.services.lambda_service import dispatch_email, publish_appointment_event
from app.services.notification_service import create_admin_notification

appointment_bp = Blueprint('appointments', __name__)
logger = logging.getLogger(__name__)

def generate_appointment_code():
    today_str = datetime.utcnow().strftime('%Y%m%d')
    random_digits = random.randint(1000, 9999)
    return f"APT-{today_str}-{random_digits}"

@appointment_bp.route('', methods=['POST'])
@jwt_required()
def book_appointment():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user:
        return jsonify({'success': False, 'message': 'User profile not found.'}), 404

    data = request.get_json() or {}
    doctor_id = data.get('doctor_id')
    appointment_date_str = data.get('appointment_date')
    appointment_time = data.get('appointment_time', '').strip()
    reason = data.get('reason', '').strip()

    # Validations
    if not doctor_id:
        return jsonify({'success': False, 'message': 'Please select a doctor.'}), 400
    if not appointment_date_str:
        return jsonify({'success': False, 'message': 'Please select an appointment date.'}), 400
    if not appointment_time:
        return jsonify({'success': False, 'message': 'Please select an appointment time slot.'}), 400

    doctor = Doctor.query.get(doctor_id)
    if not doctor or doctor.status != 'active':
        return jsonify({'success': False, 'message': 'The selected doctor is currently unavailable.'}), 400

    try:
        apt_date = datetime.strptime(appointment_date_str, '%Y-%m-%d').date()
        if apt_date < date.today():
            return jsonify({'success': False, 'message': 'Appointment date cannot be in the past.'}), 400
    except ValueError:
        return jsonify({'success': False, 'message': 'Invalid date format. Expected YYYY-MM-DD.'}), 400

    # Prevent duplicate booking for the same doctor and slot on that date
    conflict = Appointment.query.filter(
        Appointment.doctor_id == doctor.id,
        Appointment.appointment_date == apt_date,
        Appointment.appointment_time == appointment_time,
        Appointment.status != 'cancelled'
    ).first()

    if conflict:
        return jsonify({
            'success': False,
            'message': f'This slot ({appointment_time}) on {appointment_date_str} is already booked for Dr. {doctor.doctor_name}. Please choose another time.'
        }), 409

    # Generate unique code
    code = generate_appointment_code()
    while Appointment.query.filter_by(appointment_code=code).first():
        code = generate_appointment_code()

    new_appointment = Appointment(
        appointment_code=code,
        user_id=user.id,
        doctor_id=doctor.id,
        appointment_date=apt_date,
        appointment_time=appointment_time,
        reason=reason if reason else 'General Consultation',
        status='pending'
    )

    try:
        db.session.add(new_appointment)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Could not book appointment: {str(e)}'}), 500

    doc_title = doctor.doctor_name if doctor.doctor_name.startswith("Dr.") else f"Dr. {doctor.doctor_name}"

    # Send SMS notification using AWS SNS
    sms_message = (
        f"Hello {user.full_name}, your hospital appointment has been booked successfully. "
        f"Appointment ID: {code}. Doctor: {doc_title}. "
        f"Date: {apt_date.strftime('%d-%b-%Y')}. Time: {appointment_time}. Thank you!"
    )

    sms_res = send_sms(
        mobile=user.mobile,
        message=sms_message,
        user_id=user.id,
        appointment_id=new_appointment.id
    )

    # Send confirmation email asynchronously via Email Lambda (or local dev fallback outside production)
    email_res = dispatch_email(
        "appointment_confirmation",
        {
            "to_email": user.email,
            "patient_name": user.full_name,
            "appointment_code": new_appointment.appointment_code,
            "doctor_name": doc_title,
            "department": doctor.specialization,
            "appointment_date": apt_date.strftime("%d-%b-%Y"),
            "appointment_time": new_appointment.appointment_time,
            "status": new_appointment.status,
            "idempotency_key": f"apt-confirm-{new_appointment.appointment_code}",
        },
        local_sender=lambda: send_appointment_confirmation(user=user, appointment=new_appointment),
        async_invoke=True,
    )
    email_status = email_res.get('status', 'failed')
    if not email_res.get('success'):
        logger.error("Failed to dispatch confirmation email for appointment_code=%s status=%s", new_appointment.appointment_code, email_status)

    # Automatically create real-time Admin Notification
    create_admin_notification(
        title="New Appointment Booking",
        message=f"A new appointment has been booked by {user.full_name} for {doc_title} ({doctor.specialization}).",
        notification_type='booking',
        appointment_id=new_appointment.id
    )

    publish_appointment_event(
        "appointment.booked",
        {
            "appointment_id": new_appointment.id,
            "appointment_code": new_appointment.appointment_code,
            "user_id": user.id,
            "doctor_id": doctor.id,
            "appointment_date": apt_date.strftime("%Y-%m-%d"),
            "appointment_time": new_appointment.appointment_time,
            "status": new_appointment.status,
        },
    )

    if email_status == 'queued':
        response_message = 'Appointment booked successfully! Confirmation email has been queued for delivery and SMS has been processed.'
    elif email_res.get('success'):
        response_message = 'Appointment booked successfully! Confirmation email and SMS have been dispatched.'
    else:
        response_message = 'Appointment booked successfully, though confirmation email delivery could not be queued.'

    return jsonify({
        'success': True,
        'message': response_message,
        'appointment': new_appointment.to_dict(),
        'sms_status': sms_res.get('delivery_status'),
        'email_status': email_status,
        'sms_info': 'SMS notification processed.'
    }), 201


@appointment_bp.route('/my', methods=['GET'])
@jwt_required()
def get_my_appointments():
    user_id = int(get_jwt_identity())
    appointments = Appointment.query.filter_by(user_id=user_id).order_by(
        Appointment.appointment_date.desc(),
        Appointment.appointment_time.desc()
    ).all()

    return jsonify({
        'success': True,
        'count': len(appointments),
        'appointments': [apt.to_dict() for apt in appointments]
    }), 200


@appointment_bp.route('/<int:appointment_id>', methods=['GET'])
@jwt_required()
def get_appointment_details(appointment_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    apt = Appointment.query.get(appointment_id)

    if not apt:
        return jsonify({'success': False, 'message': 'Appointment not found.'}), 404

    # Allow access if user is owner or admin
    if apt.user_id != user_id and (not user or user.role != 'admin'):
        return jsonify({'success': False, 'message': 'Unauthorized to view this appointment.'}), 403

    return jsonify({
        'success': True,
        'appointment': apt.to_dict()
    }), 200


@appointment_bp.route('/<int:appointment_id>/cancel', methods=['PUT'])
@jwt_required()
def cancel_appointment(appointment_id):
    user_id = int(get_jwt_identity())
    apt = Appointment.query.get(appointment_id)

    if not apt:
        return jsonify({'success': False, 'message': 'Appointment not found.'}), 404

    if apt.user_id != user_id:
        return jsonify({'success': False, 'message': 'Unauthorized to cancel this appointment.'}), 403

    if apt.status == 'cancelled':
        return jsonify({'success': False, 'message': 'Appointment is already cancelled.'}), 400

    previous_status = apt.status
    apt.status = 'cancelled'
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Failed to cancel appointment: {str(e)}'}), 500

    doc_name = apt.doctor.doctor_name if apt.doctor else "Specialist Doctor"
    doc_title = doc_name if doc_name.startswith("Dr.") else f"Dr. {doc_name}"
    # Cancellation SMS
    sms_message = (
        f"Hello {apt.patient.full_name}, your appointment {apt.appointment_code} "
        f"with {doc_title} on {apt.appointment_date.strftime('%d-%b-%Y')} "
        f"has been cancelled upon your request."
    )
    send_sms(
        mobile=apt.patient.mobile,
        message=sms_message,
        user_id=apt.user_id,
        appointment_id=apt.id
    )

    # Cancellation Email asynchronously via Email Lambda
    email_res = dispatch_email(
        "appointment_status",
        {
            "to_email": apt.patient.email,
            "patient_name": apt.patient.full_name,
            "appointment_code": apt.appointment_code,
            "doctor_name": doc_title,
            "department": apt.doctor.specialization if apt.doctor else "General",
            "appointment_date": apt.appointment_date.strftime("%d-%b-%Y"),
            "appointment_time": apt.appointment_time,
            "status": apt.status,
            "idempotency_key": f"apt-cancel-{apt.appointment_code}",
        },
        local_sender=lambda: send_appointment_status_email(user=apt.patient, appointment=apt, previous_status=previous_status),
        async_invoke=True,
    )
    email_status = email_res.get('status', 'failed')
    if not email_res.get('success'):
        logger.error("Failed to dispatch cancellation email for appointment_code=%s status=%s", apt.appointment_code, email_status)

    # Automatically notify Admin of cancellation
    create_admin_notification(
        title="Appointment Cancelled by Patient",
        message=f"Appointment {apt.appointment_code} for {apt.patient.full_name} was cancelled by the patient.",
        notification_type='cancellation',
        appointment_id=apt.id
    )

    publish_appointment_event(
        "appointment.cancelled",
        {
            "appointment_id": apt.id,
            "appointment_code": apt.appointment_code,
            "user_id": apt.user_id,
            "doctor_id": apt.doctor_id,
            "cancelled_by": "patient",
        },
    )

    return jsonify({
        'success': True,
        'message': 'Appointment cancelled successfully.' if email_res.get('success') else 'Appointment cancelled successfully, though cancellation email could not be queued.',
        'email_status': email_status,
        'appointment': apt.to_dict()
    }), 200


@appointment_bp.route('/my-notifications', methods=['GET'])
@jwt_required()
def get_user_notifications():
    user_id = int(get_jwt_identity())
    notifs = Notification.query.filter(
        (Notification.user_id == user_id) |
        ((Notification.recipient_role == 'user') & (Notification.related_appointment_id.in_(
            [a.id for a in Appointment.query.filter_by(user_id=user_id).all()]
        )))
    ).order_by(Notification.created_at.desc()).limit(50).all()

    return jsonify({
        'success': True,
        'count': len(notifs),
        'notifications': [n.to_dict() for n in notifs]
    }), 200
