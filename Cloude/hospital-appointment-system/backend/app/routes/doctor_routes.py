from flask import Blueprint, request, jsonify
from app.models.doctor import Doctor

doctor_bp = Blueprint('doctors', __name__)

@doctor_bp.route('', methods=['GET'])
def get_doctors():
    specialization = request.args.get('specialization', '').strip()
    query = Doctor.query.filter_by(status='active')

    if specialization:
        query = query.filter(Doctor.specialization.ilike(f"%{specialization}%"))

    doctors = query.order_by(Doctor.doctor_name.asc()).all()
    return jsonify({
        'success': True,
        'count': len(doctors),
        'doctors': [doc.to_dict() for doc in doctors]
    }), 200


@doctor_bp.route('/<int:doctor_id>', methods=['GET'])
def get_doctor(doctor_id):
    doctor = Doctor.query.get(doctor_id)
    if not doctor:
        return jsonify({'success': False, 'message': 'Doctor not found.'}), 404

    return jsonify({
        'success': True,
        'doctor': doctor.to_dict()
    }), 200
