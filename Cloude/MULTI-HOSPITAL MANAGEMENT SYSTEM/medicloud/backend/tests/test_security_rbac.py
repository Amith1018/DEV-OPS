from datetime import date, timedelta
from tests.conftest import login_headers


def test_cross_hospital_and_role_escalation_blocked(client, seed_ecosystem):
    ha_a = login_headers(client, "admin.apex@medicloud.test", "AdminPass123!")
    ha_b = login_headers(client, "admin.metro@medicloud.test", "AdminPass123!")
    pat_1 = login_headers(client, "patient1@medicloud.test", "PatientPass123!")
    pat_2 = login_headers(client, "patient2@medicloud.test", "PatientPass123!")
    doc_a = login_headers(client, "dr.asha@medicloud.test", "DoctorPass123!")
    doc_b = login_headers(client, "dr.vikram@medicloud.test", "DoctorPass123!")

    # Hospital Admin A cannot access Super Admin endpoints
    assert client.get("/api/v1/superadmin/dashboard", headers=ha_a).status_code == 403
    # Patient cannot access Hospital Admin endpoints
    assert client.get("/api/v1/hospital/dashboard", headers=pat_1).status_code == 403
    # Hospital Admin A cannot modify Hospital B department/profile
    hosp_b_id = seed_ecosystem["hospital_b"].id
    assert (
        client.put("/api/v1/hospital/profile", headers=ha_a, json={"hospital_id": hosp_b_id}).status_code == 403
    )

    # Book appointment at Hospital A
    apt_date = (date.today() + timedelta(days=3)).isoformat()
    book = client.post(
        "/api/v1/patient/appointments",
        headers=pat_1,
        json={
            "hospital_id": seed_ecosystem["hospital_a"].id,
            "doctor_id": seed_ecosystem["doctor_a"].id,
            "appointment_date": apt_date,
            "appointment_time": "14:00",
        },
    )
    assert book.status_code == 201
    apt_id = book.get_json()["appointment"]["id"]

    # Hospital Admin B cannot view or update Hospital A appointment
    assert client.get(f"/api/v1/appointments/{apt_id}", headers=ha_b).status_code == 403
    assert (
        client.patch(
            f"/api/v1/hospital/appointments/{apt_id}/status",
            headers=ha_b,
            json={"status": "confirmed"},
        ).status_code
        == 403
    )

    # Doctor B cannot update Doctor A's appointment
    assert (
        client.patch(
            f"/api/v1/doctor/appointments/{apt_id}/status",
            headers=doc_b,
            json={"status": "confirmed"},
        ).status_code
        == 403
    )

    # Patient 2 cannot cancel Patient 1's appointment
    assert client.patch(f"/api/v1/patient/appointments/{apt_id}/cancel", headers=pat_2).status_code == 403

    # Invalid JWT rejected
    assert client.get("/api/v1/patient/dashboard", headers={"Authorization": "Bearer invalid.jwt.token"}).status_code == 401
