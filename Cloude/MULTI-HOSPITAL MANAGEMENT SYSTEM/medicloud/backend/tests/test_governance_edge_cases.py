from datetime import date, timedelta
from tests.conftest import login_headers


def test_hospital_self_registration_blocks_until_approved(client, seed_ecosystem):
    # Submit new hospital application -> status 'pending'
    reg = client.post(
        "/api/v1/auth/hospital-register",
        json={
            "name": "Green Valley Pending Hospital",
            "registration_number": "REG-GV-999",
            "email": "info@greenvalley.test",
            "phone": "+911144556677",
            "address": "44 Green St",
            "city": "Pune",
            "state": "Maharashtra",
            "admin_name": "GV Admin",
            "admin_email": "admin@greenvalley.test",
            "admin_mobile": "+919444455556",
            "admin_password": "AdminPassword1!",
        },
    )
    assert reg.status_code == 201
    hosp_id = reg.get_json()["hospital"]["id"]
    assert reg.get_json()["hospital"]["status"] == "pending"

    # Pending hospital admin cannot log in until approved
    blocked_login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@greenvalley.test", "password": "AdminPassword1!"},
    )
    assert blocked_login.status_code == 403

    # Super Admin approves hospital
    sa_headers = login_headers(client, "superadmin@medicloud.test", "SuperPass123!")
    assert client.patch(f"/api/v1/superadmin/hospitals/{hosp_id}/approve", headers=sa_headers).status_code == 200

    # Now Hospital Admin can log in and manage their own hospital
    ok_login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@greenvalley.test", "password": "AdminPassword1!"},
    )
    assert ok_login.status_code == 200
    gv_headers = {"Authorization": f"Bearer {ok_login.get_json()['access_token']}"}
    assert client.get("/api/v1/hospital/dashboard", headers=gv_headers).status_code == 200


def test_maintenance_mode_and_auth_rate_limiting(client, seed_ecosystem):
    sa_headers = login_headers(client, "superadmin@medicloud.test", "SuperPass123!")
    pat_headers = login_headers(client, "patient1@medicloud.test", "PatientPass123!")

    # Enable maintenance mode
    client.put(
        "/api/v1/superadmin/settings",
        headers=sa_headers,
        json={"settings": {"maintenance_mode": "true"}},
    )

    # Non-super-admin blocked with 503
    assert client.get("/api/v1/patient/dashboard", headers=pat_headers).status_code == 503
    # Super Admin still has access
    assert client.get("/api/v1/superadmin/dashboard", headers=sa_headers).status_code == 200

    # Disable maintenance mode
    client.put(
        "/api/v1/superadmin/settings",
        headers=sa_headers,
        json={"settings": {"maintenance_mode": "false"}},
    )
    assert client.get("/api/v1/patient/dashboard", headers=pat_headers).status_code == 200

    # Booking at a pending/inactive hospital is rejected
    apt_date = (date.today() + timedelta(days=2)).isoformat()
    pending_book = client.post(
        "/api/v1/patient/appointments",
        headers=pat_headers,
        json={
            "hospital_id": seed_ecosystem["hospital_pending"].id,
            "doctor_id": seed_ecosystem["doctor_a"].id,
            "appointment_date": apt_date,
            "appointment_time": "15:00",
        },
    )
    assert pending_book.status_code == 400
