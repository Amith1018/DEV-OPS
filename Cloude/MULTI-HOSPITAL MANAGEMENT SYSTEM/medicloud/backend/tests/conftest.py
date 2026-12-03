import sys
from pathlib import Path
import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app
from app.config import TestingConfig
from app.extensions import db
from app.middleware.rate_limiter import clear_rate_limits
from app.models import Department, Doctor, Hospital, HospitalAdmin, Patient, User
from app.services.bed_service import create_default_beds_for_hospital
from app.services.seed_service import ensure_default_platform_settings


@pytest.fixture
def app():
    test_app = create_app(TestingConfig)
    with test_app.app_context():
        db.create_all()
        ensure_default_platform_settings()
        clear_rate_limits()
        yield test_app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def seed_ecosystem(app):
    """Create a synthetic multi-hospital test ecosystem (no real patient data)."""
    sa = User(
        full_name="Test Super Admin",
        email="superadmin@medicloud.test",
        mobile="+919000000001",
        role="super_admin",
        status="active",
        is_verified=True,
    )
    sa.set_password("SuperPass123!")
    db.session.add(sa)

    hosp_a = Hospital(
        name="Apex Test Medical Center",
        code="APEX01",
        registration_number="REG-APEX-001",
        email="contact@apextest.org",
        phone="+911122334455",
        address="100 Health Ave",
        city="Bengaluru",
        state="Karnataka",
        status="active",
        emergency_capable=True,
    )
    hosp_b = Hospital(
        name="Metro Test Heart Institute",
        code="METRO02",
        registration_number="REG-METRO-002",
        email="contact@metrotest.org",
        phone="+911122334466",
        address="200 Care Blvd",
        city="Mumbai",
        state="Maharashtra",
        status="active",
        emergency_capable=True,
    )
    hosp_pending = Hospital(
        name="Sunrise Pending Clinic",
        code="SUN03",
        registration_number="REG-SUN-003",
        email="contact@sunrisetest.org",
        phone="+911122334477",
        address="300 Wellness Rd",
        city="Delhi",
        state="Delhi",
        status="pending",
        emergency_capable=True,
    )
    db.session.add_all([hosp_a, hosp_b, hosp_pending])
    db.session.flush()

    create_default_beds_for_hospital(hosp_a.id, default_total=20)
    create_default_beds_for_hospital(hosp_b.id, default_total=15)

    ha_user_a = User(
        full_name="Admin Apex",
        email="admin.apex@medicloud.test",
        mobile="+919000000002",
        role="hospital_admin",
        status="active",
        is_verified=True,
    )
    ha_user_a.set_password("AdminPass123!")
    ha_user_b = User(
        full_name="Admin Metro",
        email="admin.metro@medicloud.test",
        mobile="+919000000003",
        role="hospital_admin",
        status="active",
        is_verified=True,
    )
    ha_user_b.set_password("AdminPass123!")
    db.session.add_all([ha_user_a, ha_user_b])
    db.session.flush()

    ha_a = HospitalAdmin(user_id=ha_user_a.id, hospital_id=hosp_a.id, is_primary=True)
    ha_b = HospitalAdmin(user_id=ha_user_b.id, hospital_id=hosp_b.id, is_primary=True)
    db.session.add_all([ha_a, ha_b])

    dept_a = Department(hospital_id=hosp_a.id, name="Cardiology", code="CARD")
    dept_b = Department(hospital_id=hosp_b.id, name="Neurology", code="NEUR")
    db.session.add_all([dept_a, dept_b])
    db.session.flush()

    doc_user_a = User(
        full_name="Dr. Asha Verma",
        email="dr.asha@medicloud.test",
        mobile="+919000000004",
        role="doctor",
        status="active",
        is_verified=True,
    )
    doc_user_a.set_password("DoctorPass123!")
    doc_user_b = User(
        full_name="Dr. Vikram Rao",
        email="dr.vikram@medicloud.test",
        mobile="+919000000005",
        role="doctor",
        status="active",
        is_verified=True,
    )
    doc_user_b.set_password("DoctorPass123!")
    db.session.add_all([doc_user_a, doc_user_b])
    db.session.flush()

    doc_a = Doctor(
        user_id=doc_user_a.id,
        hospital_id=hosp_a.id,
        department_id=dept_a.id,
        doctor_name="Dr. Asha Verma",
        specialization="Cardiology",
        qualification="MBBS, DM",
        experience_years=10,
        consultation_fee=800.0,
    )
    doc_b = Doctor(
        user_id=doc_user_b.id,
        hospital_id=hosp_b.id,
        department_id=dept_b.id,
        doctor_name="Dr. Vikram Rao",
        specialization="Neurology",
        qualification="MBBS, MCh",
        experience_years=12,
        consultation_fee=900.0,
    )
    db.session.add_all([doc_a, doc_b])

    pat_user_1 = User(
        full_name="Test Patient One",
        email="patient1@medicloud.test",
        mobile="+919000000006",
        role="patient",
        status="active",
        is_verified=True,
    )
    pat_user_1.set_password("PatientPass123!")
    pat_user_2 = User(
        full_name="Test Patient Two",
        email="patient2@medicloud.test",
        mobile="+919000000007",
        role="patient",
        status="active",
        is_verified=True,
    )
    pat_user_2.set_password("PatientPass123!")
    db.session.add_all([pat_user_1, pat_user_2])
    db.session.flush()

    pat_1 = Patient(
        user_id=pat_user_1.id,
        primary_hospital_id=hosp_a.id,
        gender="Female",
        age=29,
        blood_group="O+",
        medical_notes_summary="Synthetic allergy note for testing isolation",
    )
    pat_2 = Patient(
        user_id=pat_user_2.id,
        primary_hospital_id=hosp_b.id,
        gender="Male",
        age=35,
        blood_group="A+",
    )
    db.session.add_all([pat_1, pat_2])
    db.session.commit()

    return {
        "super_admin": sa,
        "hospital_a": hosp_a,
        "hospital_b": hosp_b,
        "hospital_pending": hosp_pending,
        "hospital_admin_a": ha_user_a,
        "hospital_admin_b": ha_user_b,
        "dept_a": dept_a,
        "dept_b": dept_b,
        "doctor_a": doc_a,
        "doctor_b": doc_b,
        "doctor_user_a": doc_user_a,
        "doctor_user_b": doc_user_b,
        "patient_1": pat_1,
        "patient_2": pat_2,
        "patient_user_1": pat_user_1,
        "patient_user_2": pat_user_2,
    }


def login_headers(client, email: str, password: str) -> dict:
    resp = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.get_json()
    token = resp.get_json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
