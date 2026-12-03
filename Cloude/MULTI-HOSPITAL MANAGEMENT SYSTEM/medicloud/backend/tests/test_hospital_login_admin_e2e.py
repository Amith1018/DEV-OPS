from tests.conftest import login_headers


def test_full_superadmin_and_hospital_admin_login_lifecycle(client, seed_ecosystem):
    # 1. Public hospital onboarding starts in 'pending' status
    reg_resp = client.post(
        "/api/v1/auth/hospital-register",
        json={
            "name": "KIMS Test Hospital",
            "registration_number": "REG-KIMS-TEST-01",
            "email": "contact@kimstest.org",
            "phone": "+918012345678",
            "address": "101 Medical Park",
            "city": "Hyderabad",
            "state": "Telangana",
            "admin_name": "KIMS Admin",
            "admin_email": "kims.admin@medicloud.test",
            "admin_mobile": "+919876500111",
            "admin_password": "AdminPassword1!",
        },
    )
    assert reg_resp.status_code == 201
    hospital = reg_resp.get_json()["hospital"]
    hospital_id = hospital["id"]
    assert hospital["status"] == "pending"

    # 2. Pending hospital admin login is blocked with clear 403 status message
    blocked = client.post(
        "/api/v1/auth/login",
        json={"email": "kims.admin@medicloud.test", "password": "AdminPassword1!"},
    )
    assert blocked.status_code == 403
    assert "pending" in blocked.get_json()["message"].lower()

    # 3. Super Admin logs in, sees pending hospital, and approves it
    sa_headers = login_headers(client, "superadmin@medicloud.test", "SuperPass123!")
    sa_me = client.get("/api/v1/auth/me", headers=sa_headers)
    assert sa_me.status_code == 200
    assert sa_me.get_json()["user"]["role"] == "super_admin"

    pending_list = client.get("/api/v1/superadmin/hospitals?status=pending", headers=sa_headers)
    assert pending_list.status_code == 200
    assert any(h["id"] == hospital_id for h in pending_list.get_json()["items"])

    approve = client.patch(f"/api/v1/superadmin/hospitals/{hospital_id}/approve", headers=sa_headers)
    assert approve.status_code == 200
    assert approve.get_json()["hospital"]["status"] == "active"

    # 4. Hospital Admin can now log in, inspect /me, and access Hospital Admin dashboard
    ha_login = client.post(
        "/api/v1/auth/login",
        json={"email": "kims.admin@medicloud.test", "password": "AdminPassword1!"},
    )
    assert ha_login.status_code == 200
    ha_data = ha_login.get_json()
    assert ha_data["user"]["role"] == "hospital_admin"
    assert ha_data["user"]["hospital_id"] == hospital_id
    ha_headers = {"Authorization": f"Bearer {ha_data['access_token']}"}

    ha_me = client.get("/api/v1/auth/me", headers=ha_headers)
    assert ha_me.status_code == 200
    assert ha_me.get_json()["profile"]["hospital_name"] == "KIMS Test Hospital"

    dash = client.get("/api/v1/hospital/dashboard", headers=ha_headers)
    assert dash.status_code == 200
    assert dash.get_json()["hospital"]["id"] == hospital_id

    # 5. Hospital Admin creates Department and Doctor, and Doctor logs in
    dept = client.post(
        "/api/v1/hospital/departments",
        headers=ha_headers,
        json={"name": "General Medicine", "code": "MED"},
    )
    assert dept.status_code == 201
    dept_id = dept.get_json()["department"]["id"]

    doc = client.post(
        "/api/v1/hospital/doctors",
        headers=ha_headers,
        json={
            "doctor_name": "Dr. Kavita Iyer",
            "email": "dr.kavita@medicloud.test",
            "mobile": "+919876500222",
            "password": "DoctorPassword1!",
            "specialization": "Internal Medicine",
            "qualification": "MBBS, MD",
            "department_id": dept_id,
        },
    )
    assert doc.status_code == 201

    doc_headers = login_headers(client, "dr.kavita@medicloud.test", "DoctorPassword1!")
    doc_dash = client.get("/api/v1/doctor/dashboard", headers=doc_headers)
    assert doc_dash.status_code == 200

    # 6. Suspending hospital blocks both Hospital Admin and Doctor immediately
    susp = client.patch(
        f"/api/v1/superadmin/hospitals/{hospital_id}/suspend",
        headers=sa_headers,
        json={"reason": "Routine inspection"},
    )
    assert susp.status_code == 200
    assert client.get("/api/v1/hospital/dashboard", headers=ha_headers).status_code == 403
    assert client.get("/api/v1/doctor/dashboard", headers=doc_headers).status_code == 403
