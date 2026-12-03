from tests.conftest import login_headers


def test_superadmin_dashboard_analytics_and_hospital_lifecycle(client, seed_ecosystem):
    sa_headers = login_headers(client, "superadmin@medicloud.test", "SuperPass123!")

    dash = client.get("/api/v1/superadmin/dashboard", headers=sa_headers)
    assert dash.status_code == 200
    kpis = dash.get_json()["kpis"]
    assert kpis["total_hospitals"] == 3
    assert kpis["active_hospitals"] == 2
    assert kpis["pending_hospitals"] == 1

    analytics = client.get("/api/v1/superadmin/analytics", headers=sa_headers)
    assert analytics.status_code == 200
    assert "monthly_trends" in analytics.get_json()
    assert "hospital_performance" in analytics.get_json()

    pending_id = seed_ecosystem["hospital_pending"].id

    # Approve pending hospital
    app_resp = client.patch(f"/api/v1/superadmin/hospitals/{pending_id}/approve", headers=sa_headers)
    assert app_resp.status_code == 200
    assert app_resp.get_json()["hospital"]["status"] == "active"

    # Suspend and reactivate
    susp = client.patch(
        f"/api/v1/superadmin/hospitals/{pending_id}/suspend",
        headers=sa_headers,
        json={"reason": "Audit review"},
    )
    assert susp.status_code == 200
    assert susp.get_json()["hospital"]["status"] == "suspended"

    act = client.patch(f"/api/v1/superadmin/hospitals/{pending_id}/activate", headers=sa_headers)
    assert act.status_code == 200
    assert act.get_json()["hospital"]["status"] == "active"

    # Protected archival
    arch = client.delete(f"/api/v1/superadmin/hospitals/{pending_id}", headers=sa_headers)
    assert arch.status_code == 200


def test_superadmin_admin_creation_and_privacy_isolation(client, seed_ecosystem):
    sa_headers = login_headers(client, "superadmin@medicloud.test", "SuperPass123!")
    hosp_id = seed_ecosystem["hospital_a"].id

    create_admin = client.post(
        "/api/v1/superadmin/admins",
        headers=sa_headers,
        json={
            "hospital_id": hosp_id,
            "full_name": "Second Apex Admin",
            "email": "admin2.apex@medicloud.test",
            "mobile": "+919111122223",
            "password": "AdminPass123!",
            "designation": "Operations Director",
        },
    )
    assert create_admin.status_code == 201

    # Super Admin global patients view must NOT expose sensitive clinical medical notes
    patients_resp = client.get("/api/v1/superadmin/patients", headers=sa_headers)
    assert patients_resp.status_code == 200
    for pat in patients_resp.get_json()["items"]:
        assert "medical_notes_summary" not in pat
        assert "blood_group" not in pat

    # Audit logs recorded
    logs = client.get("/api/v1/superadmin/audit-logs", headers=sa_headers)
    assert logs.status_code == 200
    actions = [entry["action"] for entry in logs.get_json()["items"]]
    assert "hospital_admin.created" in actions

    # Platform settings update
    settings = client.put(
        "/api/v1/superadmin/settings",
        headers=sa_headers,
        json={"settings": {"platform_announcement": "Updated MediCloud Network Notice"}},
    )
    assert settings.status_code == 200
