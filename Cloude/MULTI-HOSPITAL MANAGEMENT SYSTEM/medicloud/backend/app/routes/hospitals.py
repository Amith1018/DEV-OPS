from flask import Blueprint, jsonify, request

from app.extensions import db
from app.models import Department, Doctor, Hospital
from app.utils import clean_str, paginate_query

hospitals_bp = Blueprint("hospitals", __name__)


@hospitals_bp.route("", methods=["GET"])
def public_list_hospitals():
    """Public directory of active, non-deleted MediCloud hospitals."""
    query = Hospital.query.filter_by(status="active", is_deleted=False)
    city = clean_str(request.args.get("city"), 100)
    search = clean_str(request.args.get("search"), 150)
    emergency_only = request.args.get("emergency_capable", "").lower() == "true"

    if city:
        query = query.filter(Hospital.city.ilike(f"%{city}%"))
    if emergency_only:
        query = query.filter_by(emergency_capable=True)
    if search:
        like = f"%{search}%"
        query = query.filter(
            db.or_(Hospital.name.ilike(like), Hospital.city.ilike(like), Hospital.state.ilike(like))
        )

    query = query.order_by(Hospital.name.asc())
    result = paginate_query(query, lambda h: h.to_dict(include_stats=True))
    return jsonify({"success": True, **result}), 200


@hospitals_bp.route("/<int:hospital_id>", methods=["GET"])
def public_hospital_detail(hospital_id: int):
    hospital = Hospital.query.filter_by(id=hospital_id, status="active", is_deleted=False).first()
    if not hospital:
        return jsonify({"success": False, "message": "Hospital not found or not active."}), 404
    departments = [
        d.to_dict() for d in Department.query.filter_by(hospital_id=hospital.id, status="active").all()
    ]
    doctors = [
        d.to_dict() for d in Doctor.query.filter_by(hospital_id=hospital.id, status="active").all()
    ]
    return (
        jsonify(
            {
                "success": True,
                "hospital": hospital.to_dict(include_stats=True),
                "departments": departments,
                "doctors": doctors,
            }
        ),
        200,
    )
