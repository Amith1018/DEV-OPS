from tests.conftest import login_headers


def test_hospital_admin_operations_and_bed_validation(client, seed_ecosystem):
    ha_headers = login_headers(client, "admin.apex@medicloud.test", "AdminPass123!")

    dash = client.get("/api/v1/hospital/dashboard", headers=ha_headers)
    assert dash.status_code == 200
    assert dash.get_json()["kpis"]["total_doctors"] == 1

    # Create department
    dept = client.post(
        "/api/v1/hospital/departments",
        headers=ha_headers,
        json={"name": "Orthopedics", "code": "ORTH", "floor_or_wing": "East Wing 2F"},
    )
    assert dept.status_code == 201
    dept_id = dept.get_json()["department"]["id"]

    # Create doctor
    doc = client.post(
        "/api/v1/hospital/doctors",
        headers=ha_headers,
        json={
            "doctor_name": "Dr. Meera Nair",
            "email": "dr.meera@medicloud.test",
            "mobile": "+919222233334",
            "password": "DoctorPass123!",
            "specialization": "Orthopedics",
            "qualification": "MBBS, MS Ortho",
            "department_id": dept_id,
            "consultation_fee": 750,
        },
    )
    assert doc.status_code == 201

    # Bed management & capacity validation
    beds = client.get("/api/v1/hospital/beds", headers=ha_headers)
    assert beds.status_code == 200
    icu_cat = next(c for c in beds.get_json()["categories"] if c["code"] == "ICU")

    # Exceeding total capacity must fail with 400
    bad_bed = client.put(
        "/api/v1/hospital/beds",
        headers=ha_headers,
        json={"category_id": icu_cat["id"], "total_beds": 10, "occupied_beds": 8, "reserved_beds": 5},
    )
    assert bad_bed.status_code == 400

    # Valid bed update succeeds
    good_bed = client.put(
        "/api/v1/hospital/beds",
        headers=ha_headers,
        json={"category_id": icu_cat["id"], "total_beds": 10, "occupied_beds": 6, "reserved_beds": 2},
    )
    assert good_bed.status_code == 200
    assert good_bed.get_json()["bed_availability"]["available_beds"] == 2

    # Delete newly created doctor without appointments succeeds; cross-hospital delete is 403
    doc_id = doc.get_json()["doctor"]["id"]
    other_ha = login_headers(client, "admin.metro@medicloud.test", "AdminPass123!")
    assert client.delete(f"/api/v1/hospital/doctors/{doc_id}", headers=other_ha).status_code == 403
    del_doc = client.delete(f"/api/v1/hospital/doctors/{doc_id}", headers=ha_headers)
    assert del_doc.status_code == 200
