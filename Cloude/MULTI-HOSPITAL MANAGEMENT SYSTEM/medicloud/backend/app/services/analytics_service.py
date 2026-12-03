from collections import OrderedDict
from datetime import date, datetime, timedelta

from sqlalchemy import func

from app.extensions import db
from app.models import (
    Appointment,
    AuditLog,
    BedAvailability,
    BedCategory,
    Department,
    Doctor,
    EmergencyRequest,
    Hospital,
    HospitalAdmin,
    Patient,
)


def _month_buckets(months: int = 6) -> OrderedDict:
    today = datetime.utcnow().date().replace(day=1)
    buckets = []
    cur = today
    for _ in range(months):
        buckets.append(cur.strftime("%Y-%m"))
        cur = (cur - timedelta(days=1)).replace(day=1)
    buckets.reverse()
    return OrderedDict((m, 0) for m in buckets)


def get_superadmin_dashboard_metrics() -> dict:
    hospitals = Hospital.query.filter_by(is_deleted=False).all()
    total_hospitals = len(hospitals)
    active_hospitals = sum(1 for h in hospitals if h.status == "active")
    pending_hospitals = sum(1 for h in hospitals if h.status == "pending")
    rejected_hospitals = sum(1 for h in hospitals if h.status == "rejected")
    suspended_hospitals = sum(1 for h in hospitals if h.status == "suspended")

    total_patients = Patient.query.count()
    total_doctors = Doctor.query.count()
    total_hospital_admins = HospitalAdmin.query.count()

    total_appointments = Appointment.query.count()
    pending_appointments = Appointment.query.filter_by(status="pending").count()
    confirmed_appointments = Appointment.query.filter_by(status="confirmed").count()
    completed_appointments = Appointment.query.filter_by(status="completed").count()
    cancelled_appointments = Appointment.query.filter_by(status="cancelled").count()

    active_emergencies = EmergencyRequest.query.filter(
        EmergencyRequest.status.in_(["pending", "acknowledged", "dispatched"])
    ).count()

    bed_totals = db.session.query(
        func.coalesce(func.sum(BedAvailability.total_beds), 0),
        func.coalesce(func.sum(BedAvailability.occupied_beds), 0),
        func.coalesce(func.sum(BedAvailability.available_beds), 0),
    ).first()
    total_beds = int(bed_totals[0] or 0)
    total_occupied_beds = int(bed_totals[1] or 0)
    total_available_beds = int(bed_totals[2] or 0)

    recent_activities = [
        log.to_dict()
        for log in AuditLog.query.order_by(AuditLog.created_at.desc()).limit(12).all()
    ]

    return {
        "kpis": {
            "total_hospitals": total_hospitals,
            "active_hospitals": active_hospitals,
            "pending_hospitals": pending_hospitals,
            "rejected_hospitals": rejected_hospitals,
            "suspended_hospitals": suspended_hospitals,
            "total_patients": total_patients,
            "total_doctors": total_doctors,
            "total_hospital_admins": total_hospital_admins,
            "total_appointments": total_appointments,
            "pending_appointments": pending_appointments,
            "confirmed_appointments": confirmed_appointments,
            "completed_appointments": completed_appointments,
            "cancelled_appointments": cancelled_appointments,
            "active_emergency_requests": active_emergencies,
            "total_beds": total_beds,
            "total_available_beds": total_available_beds,
            "total_occupied_beds": total_occupied_beds,
        },
        "recent_activities": recent_activities,
    }


def get_superadmin_analytics() -> dict:
    hospital_monthly = _month_buckets(6)
    patient_monthly = _month_buckets(6)
    appointment_monthly = _month_buckets(6)
    emergency_monthly = _month_buckets(6)

    for h in Hospital.query.filter_by(is_deleted=False).all():
        key = h.created_at.strftime("%Y-%m")
        if key in hospital_monthly:
            hospital_monthly[key] += 1

    for p in Patient.query.all():
        key = p.created_at.strftime("%Y-%m")
        if key in patient_monthly:
            patient_monthly[key] += 1

    for a in Appointment.query.all():
        key = a.created_at.strftime("%Y-%m")
        if key in appointment_monthly:
            appointment_monthly[key] += 1

    for e in EmergencyRequest.query.all():
        key = e.created_at.strftime("%Y-%m")
        if key in emergency_monthly:
            emergency_monthly[key] += 1

    monthly_trends = [
        {
            "month": month,
            "hospitals": hospital_monthly[month],
            "patients": patient_monthly[month],
            "appointments": appointment_monthly[month],
            "emergencies": emergency_monthly[month],
        }
        for month in hospital_monthly.keys()
    ]

    appointment_status_breakdown = [
        {
            "status": status,
            "count": Appointment.query.filter_by(status=status).count(),
        }
        for status in ["pending", "confirmed", "completed", "cancelled", "rejected"]
    ]

    emergency_priority_breakdown = [
        {
            "priority": prio,
            "count": EmergencyRequest.query.filter_by(priority_level=prio).count(),
        }
        for prio in ["critical", "high", "moderate", "low"]
    ]

    hospital_performance = []
    for h in Hospital.query.filter_by(is_deleted=False, status="active").limit(10).all():
        appts = Appointment.query.filter_by(hospital_id=h.id).count()
        completed = Appointment.query.filter_by(hospital_id=h.id, status="completed").count()
        beds = BedAvailability.query.filter_by(hospital_id=h.id).all()
        avail = sum(b.available_beds for b in beds)
        occ = sum(b.occupied_beds for b in beds)
        emergencies = EmergencyRequest.query.filter_by(hospital_id=h.id).count()
        hospital_performance.append(
            {
                "hospital_id": h.id,
                "hospital_name": h.name,
                "appointments": appts,
                "completed": completed,
                "available_beds": avail,
                "occupied_beds": occ,
                "emergencies": emergencies,
            }
        )

    return {
        "monthly_trends": monthly_trends,
        "appointment_status_breakdown": appointment_status_breakdown,
        "emergency_priority_breakdown": emergency_priority_breakdown,
        "hospital_performance": hospital_performance,
    }


def get_hospital_dashboard_metrics(hospital_id: int) -> dict:
    total_doctors = Doctor.query.filter_by(hospital_id=hospital_id).count()
    total_departments = Department.query.filter_by(hospital_id=hospital_id).count()
    total_patients = (
        db.session.query(func.count(func.distinct(Appointment.patient_id)))
        .filter(Appointment.hospital_id == hospital_id)
        .scalar()
        or 0
    )
    primary_patients = Patient.query.filter_by(primary_hospital_id=hospital_id).count()

    total_appointments = Appointment.query.filter_by(hospital_id=hospital_id).count()
    pending_appointments = Appointment.query.filter_by(hospital_id=hospital_id, status="pending").count()
    confirmed_appointments = Appointment.query.filter_by(hospital_id=hospital_id, status="confirmed").count()
    completed_appointments = Appointment.query.filter_by(hospital_id=hospital_id, status="completed").count()
    cancelled_appointments = Appointment.query.filter_by(hospital_id=hospital_id, status="cancelled").count()

    beds = BedAvailability.query.filter_by(hospital_id=hospital_id).all()
    available_beds = sum(b.available_beds for b in beds)
    occupied_beds = sum(b.occupied_beds for b in beds)
    total_beds = sum(b.total_beds for b in beds)

    active_emergencies = EmergencyRequest.query.filter(
        EmergencyRequest.hospital_id == hospital_id,
        EmergencyRequest.status.in_(["pending", "acknowledged", "dispatched"]),
    ).count()

    return {
        "kpis": {
            "total_doctors": total_doctors,
            "total_departments": total_departments,
            "total_patients": max(int(total_patients), int(primary_patients)),
            "total_appointments": total_appointments,
            "pending_appointments": pending_appointments,
            "confirmed_appointments": confirmed_appointments,
            "completed_appointments": completed_appointments,
            "cancelled_appointments": cancelled_appointments,
            "total_beds": total_beds,
            "available_beds": available_beds,
            "occupied_beds": occupied_beds,
            "active_emergency_requests": active_emergencies,
        }
    }


def get_doctor_dashboard_metrics(doctor_id: int) -> dict:
    today = date.today()
    todays_appointments = Appointment.query.filter(
        Appointment.doctor_id == doctor_id,
        Appointment.appointment_date == today,
        Appointment.status != "cancelled",
    ).count()
    pending_appointments = Appointment.query.filter_by(doctor_id=doctor_id, status="pending").count()
    upcoming_appointments = Appointment.query.filter(
        Appointment.doctor_id == doctor_id,
        Appointment.appointment_date >= today,
        Appointment.status.in_(["pending", "confirmed"]),
    ).count()
    completed_appointments = Appointment.query.filter_by(doctor_id=doctor_id, status="completed").count()
    unique_patients = (
        db.session.query(func.count(func.distinct(Appointment.patient_id)))
        .filter(Appointment.doctor_id == doctor_id)
        .scalar()
        or 0
    )

    return {
        "kpis": {
            "todays_appointments": todays_appointments,
            "pending_appointments": pending_appointments,
            "upcoming_appointments": upcoming_appointments,
            "completed_appointments": completed_appointments,
            "total_patients": int(unique_patients),
        }
    }
