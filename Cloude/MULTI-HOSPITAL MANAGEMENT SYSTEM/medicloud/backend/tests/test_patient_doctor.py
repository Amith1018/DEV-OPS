from datetime import date, timedelta
from tests.conftest import login_headers


def test_patient_booking_doctor_approval_and_cancellation(client, seed_ecosystem):
    pat_headers = login_headers(client, "patient1@medicloud.test", "PatientPass123!")
    doc_headers = login_headers(client, "dr.asha@medicloud.test", "DoctorPass123!")

    apt_date = (date.today() + timedelta(days=2)).isoformat()
    hosp_id = seed_ecosystem["hospital_a"].id
    doc_id = seed_ecosystem["doctor_a"].id

    # Book appointment
    book = client.post(
        "/api/v1/patient/appointments",
        headers=pat_headers,
        json={
            "hospital_id": hosp_id,
            "doctor_id": doc_id,
            "appointment_date": apt_date,
            "appointment_time": "10:00",
            "reason": "Routine cardiac follow-up",
        },
    )
    assert book.status_code == 201
    apt_id = book.get_json()["appointment"]["id"]

    # Double booking same slot returns 409
    dup = client.post(
        "/api/v1/patient/appointments",
        headers=pat_headers,
        json={
            "hospital_id": hosp_id,
            "doctor_id": doc_id,
            "appointment_date": apt_date,
            "appointment_time": "10:00",
        },
    )
    assert dup.status_code == 409

    # Doctor confirms and completes
    confirm = client.patch(
        f"/api/v1/doctor/appointments/{apt_id}/status",
        headers=doc_headers,
        json={"status": "confirmed", "clinical_notes": "ECG scheduled"},
    )
    assert confirm.status_code == 200
    assert confirm.get_json()["appointment"]["status"] == "confirmed"

    complete = client.patch(
        f"/api/v1/doctor/appointments/{apt_id}/status",
        headers=doc_headers,
        json={"status": "completed", "clinical_notes": "Vitals stable"},
    )
    assert complete.status_code == 200
    assert complete.get_json()["appointment"]["status"] == "completed"

    # Doctor updates availability schedule
    avail = client.put(
        "/api/v1/doctor/availability",
        headers=doc_headers,
        json={
            "availability_status": "available",
            "schedule": [
                {"day_of_week": "Mon", "start_time": "09:00", "end_time": "12:00", "slot_duration_minutes": 30}
            ],
        },
    )
    assert avail.status_code == 200
    assert len(avail.get_json()["schedule"]) == 1

    # Patient books another slot and cancels it
    book2 = client.post(
        "/api/v1/patient/appointments",
        headers=pat_headers,
        json={
            "hospital_id": hosp_id,
            "doctor_id": doc_id,
            "appointment_date": apt_date,
            "appointment_time": "11:00",
        },
    )
    assert book2.status_code == 201
    apt2_id = book2.get_json()["appointment"]["id"]

    cancel = client.patch(
        f"/api/v1/patient/appointments/{apt2_id}/cancel",
        headers=pat_headers,
        json={"reason": "Rescheduling"},
    )
    assert cancel.status_code == 200
    assert cancel.get_json()["appointment"]["status"] == "cancelled"
