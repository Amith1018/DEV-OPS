from tests.conftest import login_headers


def test_emergency_network_and_request_workflow(client, seed_ecosystem):
    # Public live hospital availability comparison
    hospitals = client.get("/api/v1/emergency/hospitals")
    assert hospitals.status_code == 200
    items = hospitals.get_json()["items"]
    assert len(items) == 2
    assert all("icu_available" in h and "general_available" in h for h in items)

    # Submit emergency request
    hosp_id = seed_ecosystem["hospital_a"].id
    doc_id = seed_ecosystem["doctor_a"].id
    emg_resp = client.post(
        "/api/v1/emergency/requests",
        json={
            "hospital_id": hosp_id,
            "requester_name": "Synthetic Caller",
            "requester_phone": "+919555544443",
            "patient_name": "Synthetic Emergency Case",
            "patient_age": 54,
            "priority_level": "critical",
            "required_bed_type": "ICU",
            "symptoms_summary": "Acute chest discomfort",
        },
    )
    assert emg_resp.status_code == 201
    emg_id = emg_resp.get_json()["emergency"]["id"]

    # Hospital Admin A acknowledges & assigns Doctor A
    ha_headers = login_headers(client, "admin.apex@medicloud.test", "AdminPass123!")
    ack = client.patch(
        f"/api/v1/emergency/requests/{emg_id}/status",
        headers=ha_headers,
        json={
            "status": "acknowledged",
            "assigned_doctor_id": doc_id,
            "response_notes": "ICU bay 3 prepared.",
        },
    )
    assert ack.status_code == 200
    assert ack.get_json()["emergency"]["status"] == "acknowledged"
    assert ack.get_json()["emergency"]["assigned_doctor_id"] == doc_id
