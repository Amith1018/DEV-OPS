import logging
from datetime import date, datetime
from flask import Blueprint, request, jsonify
from app import db
from app.middleware.auth_middleware import admin_required
from app.models.user import User
from app.models.doctor import Doctor
from app.models.appointment import Appointment
from app.models.email_otp import EmailOTP
from app.models.sms_log import SMSLog
from app.models.notification import Notification
from app.services.sns_service import send_sms
from app.services.email_service import send_appointment_status_email
from app.services.lambda_service import dispatch_email, publish_appointment_event
from app.services.notification_service import create_user_notification
from app.utils.validators import parse_positive_int

admin_bp = Blueprint('admin', __name__)
logger = logging.getLogger(__name__)


@admin_bp.route('/dashboard', methods=['GET'])
@admin_required
def get_dashboard_metrics():
    today = date.today()

    total_users = User.query.filter_by(role='user').count()
    total_appointments = Appointment.query.count()
    today_appointments = Appointment.query.filter_by(appointment_date=today).count()
    pending_appointments = Appointment.query.filter_by(status='pending').count()
    confirmed_appointments = Appointment.query.filter_by(status='confirmed').count()
    cancelled_appointments = Appointment.query.filter_by(status='cancelled').count()
    completed_appointments = Appointment.query.filter_by(status='completed').count()
    total_doctors = Doctor.query.filter_by(status='active').count()

    # Recent 6 appointments
    recent_appointments = Appointment.query.order_by(Appointment.created_at.desc()).limit(6).all()

    # Unread notifications & latest notification
    unread_notifications = Notification.query.filter_by(recipient_role='admin', is_read=False).count()
    latest_notif = Notification.query.filter_by(recipient_role='admin').order_by(Notification.created_at.desc()).first()

    return jsonify({
        'success': True,
        'metrics': {
            'total_users': total_users,
            'total_appointments': total_appointments,
            'today_appointments': today_appointments,
            'pending_appointments': pending_appointments,
            'confirmed_appointments': confirmed_appointments,
            'cancelled_appointments': cancelled_appointments,
            'completed_appointments': completed_appointments,
            'total_doctors': total_doctors,
            'unread_notifications': unread_notifications
        },
        'latest_notification': latest_notif.to_dict() if latest_notif else None,
        'recent_appointments': [apt.to_dict() for apt in recent_appointments]
    }), 200


@admin_bp.route('/users', methods=['GET'])
@admin_required
def get_all_users():
    search_query = request.args.get('q', '').strip()
    query = User.query.filter_by(role='user')

    if search_query:
        query = query.filter(
            (User.full_name.ilike(f"%{search_query}%")) |
            (User.email.ilike(f"%{search_query}%")) |
            (User.mobile.ilike(f"%{search_query}%"))
        )

    users = query.order_by(User.created_at.desc()).all()
    user_list = []
    for u in users:
        u_data = u.to_dict()
        u_data['appointments_count'] = len(u.appointments)
        user_list.append(u_data)

    return jsonify({
        'success': True,
        'count': len(user_list),
        'users': user_list
    }), 200


@admin_bp.route('/users/<int:user_id>', methods=['GET'])
@admin_required
def get_user_details(user_id):
    user = User.query.get(user_id)
    if not user:
        return jsonify({'success': False, 'message': 'User not found.'}), 404

    appointments = Appointment.query.filter_by(user_id=user_id).order_by(
        Appointment.appointment_date.desc(),
        Appointment.appointment_time.desc()
    ).all()

    sms_logs = SMSLog.query.filter_by(user_id=user_id).order_by(SMSLog.created_at.desc()).all()

    return jsonify({
        'success': True,
        'user': user.to_dict(),
        'appointments': [apt.to_dict() for apt in appointments],
        'sms_logs': [s.to_dict() for s in sms_logs]
    }), 200


def _delete_patient_records(patients: list[User]) -> int:
    """Delete non-admin patient accounts and associated OTP/notification records."""
    if not patients:
        return 0

    user_ids = [p.id for p in patients]
    emails = [p.email for p in patients if p.email]

    Notification.query.filter(Notification.user_id.in_(user_ids)).delete(synchronize_session=False)
    if emails:
        EmailOTP.query.filter(EmailOTP.email.in_(emails)).delete(synchronize_session=False)

    for patient in patients:
        db.session.delete(patient)

    return len(patients)


@admin_bp.route('/users/<int:user_id>', methods=['DELETE'])
@admin_required
def delete_user(user_id):
    user = User.query.get(user_id)
    if not user:
        return jsonify({'success': False, 'message': 'User not found.'}), 404

    if user.role == 'admin':
        return jsonify({'success': False, 'message': 'Admin accounts cannot be deleted.'}), 403

    full_name = user.full_name
    try:
        _delete_patient_records([user])
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        logger.error("Failed to delete user_id=%s: %s", user_id, type(e).__name__)
        return jsonify({'success': False, 'message': 'Failed to delete patient account.'}), 500

    return jsonify({
        'success': True,
        'message': f"Patient '{full_name}' deleted successfully.",
        'deleted_user_id': user_id
    }), 200


@admin_bp.route('/users', methods=['DELETE'])
@admin_required
def delete_all_patient_users():
    patients = User.query.filter_by(role='user').all()
    if not patients:
        return jsonify({
            'success': True,
            'deleted_count': 0,
            'message': 'No patient accounts found to delete.'
        }), 200

    try:
        deleted_count = _delete_patient_records(patients)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        logger.error("Failed to delete all patient accounts: %s", type(e).__name__)
        return jsonify({'success': False, 'message': 'Failed to delete patient accounts.'}), 500

    return jsonify({
        'success': True,
        'deleted_count': deleted_count,
        'message': f'{deleted_count} patient account(s) deleted successfully. Admin accounts were preserved.'
    }), 200


@admin_bp.route('/appointments', methods=['GET'])
@admin_required
def get_all_appointments():
    status = request.args.get('status', '').strip().lower()
    search = request.args.get('q', '').strip()
    doctor_id = request.args.get('doctor_id', '').strip()
    date_filter = request.args.get('date', '').strip()

    query = Appointment.query.join(User, Appointment.user_id == User.id).join(Doctor, Appointment.doctor_id == Doctor.id)

    if status and status != 'all':
        query = query.filter(Appointment.status == status)

    if doctor_id:
        parsed_doctor_id = parse_positive_int(doctor_id)
        if parsed_doctor_id is not None:
            query = query.filter(Appointment.doctor_id == parsed_doctor_id)

    if date_filter:
        try:
            filter_date = datetime.strptime(date_filter, '%Y-%m-%d').date()
            query = query.filter(Appointment.appointment_date == filter_date)
        except ValueError:
            pass

    if search:
        query = query.filter(
            (Appointment.appointment_code.ilike(f"%{search}%")) |
            (User.full_name.ilike(f"%{search}%")) |
            (User.mobile.ilike(f"%{search}%")) |
            (Doctor.doctor_name.ilike(f"%{search}%"))
        )

    appointments = query.order_by(
        Appointment.appointment_date.desc(),
        Appointment.appointment_time.desc()
    ).all()

    return jsonify({
        'success': True,
        'count': len(appointments),
        'appointments': [apt.to_dict() for apt in appointments]
    }), 200


@admin_bp.route('/appointments/<int:appointment_id>/status', methods=['PUT'])
@admin_required
def update_appointment_status(appointment_id):
    apt = Appointment.query.get(appointment_id)
    if not apt:
        return jsonify({'success': False, 'message': 'Appointment not found.'}), 404

    data = request.get_json() or {}
    new_status = data.get('status', '').strip().lower()

    valid_statuses = ['pending', 'confirmed', 'cancelled', 'completed']
    if new_status not in valid_statuses:
        return jsonify({
            'success': False,
            'message': f"Invalid status. Must be one of: {', '.join(valid_statuses)}"
        }), 400

    previous_status = apt.status
    apt.status = new_status

    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Failed to update status: {str(e)}'}), 500

    sms_result = None
    email_res = None
    doc_name = apt.doctor.doctor_name if apt.doctor else "Specialist Doctor"
    doc_title = doc_name if doc_name.startswith("Dr.") else f"Dr. {doc_name}"

    if new_status != previous_status:
        # Send status update email for every meaningful status transition (confirmed, cancelled, completed, pending)
        if apt.patient and apt.patient.email:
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
                    "idempotency_key": f"apt-status-{apt.appointment_code}-{previous_status}-to-{new_status}",
                },
                local_sender=lambda: send_appointment_status_email(user=apt.patient, appointment=apt, previous_status=previous_status),
                async_invoke=True,
            )
            if not email_res.get('success'):
                logger.error(
                    "Failed to dispatch appointment status email for appointment_code=%s transition=%s->%s status=%s",
                    apt.appointment_code,
                    previous_status,
                    new_status,
                    email_res.get('status'),
                )

        if new_status == 'confirmed':
            sms_msg = (
                f"Hello {apt.patient.full_name}, your appointment {apt.appointment_code} "
                f"with {doc_title} on {apt.appointment_date.strftime('%d-%b-%Y')} "
                f"at {apt.appointment_time} has been CONFIRMED. Please arrive 15 minutes before your slot."
            )
            sms_result = send_sms(
                mobile=apt.patient.mobile,
                message=sms_msg,
                user_id=apt.user_id,
                appointment_id=apt.id
            )
            create_user_notification(
                user_id=apt.user_id,
                title="Appointment Confirmed",
                message=f"Your appointment {apt.appointment_code} with {doc_title} on {apt.appointment_date.strftime('%d-%b-%Y')} at {apt.appointment_time} has been CONFIRMED.",
                notification_type='status_update',
                appointment_id=apt.id
            )
            publish_appointment_event(
                "appointment.confirmed",
                {"appointment_id": apt.id, "appointment_code": apt.appointment_code, "user_id": apt.user_id},
            )
        elif new_status == 'cancelled':
            sms_msg = (
                f"Hello {apt.patient.full_name}, your appointment {apt.appointment_code} "
                f"with {doc_title} on {apt.appointment_date.strftime('%d-%b-%Y')} "
                f"has been CANCELLED by the hospital administration. Please contact support for assistance."
            )
            sms_result = send_sms(
                mobile=apt.patient.mobile,
                message=sms_msg,
                user_id=apt.user_id,
                appointment_id=apt.id
            )
            create_user_notification(
                user_id=apt.user_id,
                title="Appointment Cancelled",
                message=f"Your appointment {apt.appointment_code} with {doc_title} has been cancelled by hospital administration.",
                notification_type='status_update',
                appointment_id=apt.id
            )
            publish_appointment_event(
                "appointment.cancelled",
                {"appointment_id": apt.id, "appointment_code": apt.appointment_code, "user_id": apt.user_id, "cancelled_by": "admin"},
            )
        else:
            create_user_notification(
                user_id=apt.user_id,
                title=f"Appointment {new_status.capitalize()}",
                message=f"Your appointment {apt.appointment_code} with {doc_title} status has been updated to {new_status.upper()}.",
                notification_type='status_update',
                appointment_id=apt.id
            )
            if new_status == 'completed':
                publish_appointment_event(
                    "appointment.completed",
                    {"appointment_id": apt.id, "appointment_code": apt.appointment_code, "user_id": apt.user_id},
                )

    response_message = f"Appointment status updated to '{new_status}'."
    if email_res is not None and not email_res.get('success'):
        response_message = (
            f"Appointment status updated to '{new_status}', "
            "though the status notification email could not be queued."
        )

    return jsonify({
        'success': True,
        'message': response_message,
        'appointment': apt.to_dict(),
        'sms_sent': sms_result.get('success') if sms_result else False,
        'email_status': email_res.get('status') if email_res else None,
    }), 200


# ========================================================
# ADMIN NOTIFICATIONS APIS (REAL-TIME DATABASE NOTIFICATIONS)
# ========================================================

@admin_bp.route('/notifications', methods=['GET'])
@admin_required
def get_admin_notifications():
    notif_type = request.args.get('type', 'all').strip().lower()
    status = request.args.get('status', 'all').strip().lower()
    limit = parse_positive_int(request.args.get('limit', 50), default=50, min_value=1, max_value=200)

    query = Notification.query.filter_by(recipient_role='admin')

    if notif_type and notif_type != 'all':
        query = query.filter_by(notification_type=notif_type)

    if status == 'unread':
        query = query.filter_by(is_read=False)
    elif status == 'read':
        query = query.filter_by(is_read=True)

    notifications = query.order_by(Notification.created_at.desc()).limit(limit).all()
    unread_count = Notification.query.filter_by(recipient_role='admin', is_read=False).count()

    return jsonify({
        'success': True,
        'count': len(notifications),
        'unread_count': unread_count,
        'notifications': [n.to_dict() for n in notifications]
    }), 200


@admin_bp.route('/notifications/unread-count', methods=['GET'])
@admin_required
def get_admin_unread_count():
    unread_count = Notification.query.filter_by(recipient_role='admin', is_read=False).count()
    latest_notif = Notification.query.filter_by(recipient_role='admin').order_by(Notification.created_at.desc()).first()

    return jsonify({
        'success': True,
        'unread_count': unread_count,
        'latest_notification': latest_notif.to_dict() if latest_notif else None
    }), 200


@admin_bp.route('/notifications/<int:notification_id>/read', methods=['PUT'])
@admin_required
def mark_notification_read(notification_id):
    notif = Notification.query.get(notification_id)
    if not notif or notif.recipient_role != 'admin':
        return jsonify({'success': False, 'message': 'Notification not found.'}), 404

    notif.is_read = True
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Database error: {str(e)}'}), 500

    unread_count = Notification.query.filter_by(recipient_role='admin', is_read=False).count()
    return jsonify({
        'success': True,
        'message': 'Notification marked as read.',
        'unread_count': unread_count,
        'notification': notif.to_dict()
    }), 200


@admin_bp.route('/notifications/read-all', methods=['PUT'])
@admin_required
def mark_all_notifications_read():
    try:
        Notification.query.filter_by(recipient_role='admin', is_read=False).update({'is_read': True})
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Database error: {str(e)}'}), 500

    return jsonify({
        'success': True,
        'message': 'All admin notifications marked as read.',
        'unread_count': 0
    }), 200


@admin_bp.route('/notifications/<int:notification_id>', methods=['DELETE'])
@admin_required
def delete_notification(notification_id):
    notif = Notification.query.get(notification_id)
    if not notif or notif.recipient_role != 'admin':
        return jsonify({'success': False, 'message': 'Notification not found.'}), 404

    try:
        db.session.delete(notif)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Database error: {str(e)}'}), 500

    unread_count = Notification.query.filter_by(recipient_role='admin', is_read=False).count()
    return jsonify({
        'success': True,
        'message': 'Notification deleted successfully.',
        'unread_count': unread_count
    }), 200


@admin_bp.route('/sms-logs', methods=['GET'])
@admin_required
def get_sms_logs():
    logs = SMSLog.query.order_by(SMSLog.created_at.desc()).limit(100).all()
    return jsonify({
        'success': True,
        'count': len(logs),
        'logs': [log.to_dict() for log in logs]
    }), 200
