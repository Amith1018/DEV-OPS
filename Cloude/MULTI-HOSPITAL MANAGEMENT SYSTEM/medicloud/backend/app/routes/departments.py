from flask import Blueprint, jsonify, request

from app.models import Department, Hospital

departments_bp = Blueprint("departments", __name__)


@departments_bp.route("", methods=["GET"])
def list_public_departments():
    query = (
        Department.query.join(Hospital, Department.hospital_id == Hospital.id)
        .filter(Hospital.status == "active", Hospital.is_deleted.is_(False), Department.status == "active")
    )
    hospital_id = request.args.get("hospital_id")
    if hospital_id:
        query = query.filter(Department.hospital_id == int(hospital_id))
    items = [d.to_dict() for d in query.order_by(Department.name.asc()).all()]
    return jsonify({"success": True, "items": items}), 200
