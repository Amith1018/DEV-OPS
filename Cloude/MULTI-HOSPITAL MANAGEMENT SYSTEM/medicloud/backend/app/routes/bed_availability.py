from flask import Blueprint, jsonify, request

from app.models import BedAvailability, Hospital

bed_availability_bp = Blueprint("bed_availability", __name__)


@bed_availability_bp.route("", methods=["GET"])
def public_bed_availability():
    query = (
        BedAvailability.query.join(Hospital, BedAvailability.hospital_id == Hospital.id)
        .filter(Hospital.status == "active", Hospital.is_deleted.is_(False))
    )
    hospital_id = request.args.get("hospital_id")
    if hospital_id:
        query = query.filter(BedAvailability.hospital_id == int(hospital_id))
    items = [b.to_dict() for b in query.all()]
    return jsonify({"success": True, "items": items}), 200
