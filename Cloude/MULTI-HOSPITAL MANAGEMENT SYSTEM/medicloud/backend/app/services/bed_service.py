from app.extensions import db
from app.models import BedAvailability, BedCategory


DEFAULT_BED_CATEGORIES = [
    ("Intensive Care Unit (ICU)", "ICU", "Critical care monitoring and ventilator-equipped beds.", True),
    ("General Ward", "GEN", "Standard inpatient recovery and observation beds.", False),
    ("Emergency & Trauma", "ER", "Immediate emergency stabilization bays.", False),
]


def create_default_beds_for_hospital(hospital_id: int, default_total: int = 10) -> None:
    for name, code, desc, is_icu in DEFAULT_BED_CATEGORIES:
        existing = BedCategory.query.filter_by(hospital_id=hospital_id, code=code).first()
        if not existing:
            cat = BedCategory(
                hospital_id=hospital_id,
                name=name,
                code=code,
                description=desc,
                is_icu=is_icu,
            )
            db.session.add(cat)
            db.session.flush()
            avail = BedAvailability(
                hospital_id=hospital_id,
                category_id=cat.id,
                total_beds=default_total,
                occupied_beds=0,
                reserved_beds=0,
                available_beds=default_total,
            )
            db.session.add(avail)


def update_bed_counts(
    hospital_id: int,
    category_id: int,
    total_beds: int,
    occupied_beds: int,
    reserved_beds: int = 0,
    updated_by: int | None = None,
) -> BedAvailability:
    category = BedCategory.query.filter_by(id=category_id, hospital_id=hospital_id).first()
    if not category:
        raise LookupError("Bed category not found for this hospital.")

    avail = BedAvailability.query.filter_by(category_id=category.id, hospital_id=hospital_id).first()
    if not avail:
        avail = BedAvailability(hospital_id=hospital_id, category_id=category.id)
        db.session.add(avail)

    avail.total_beds = int(total_beds)
    avail.occupied_beds = int(occupied_beds)
    avail.reserved_beds = int(reserved_beds)
    avail.updated_by = updated_by
    avail.recalculate_available()
    return avail
