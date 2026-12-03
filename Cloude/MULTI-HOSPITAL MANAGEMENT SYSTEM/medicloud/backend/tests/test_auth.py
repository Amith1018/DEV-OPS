from datetime import datetime, timedelta
from unittest.mock import patch

from app.extensions import db
from app.models import EmailOTP, PasswordResetToken, User


def test_patient_registration_otp_and_security(client, app):
    captured = {}

    def fake_send_otp(to_email, full_name, otp_code, expiry_minutes=5):
        captured["otp"] = otp_code
        return True, "Delivered"

    with patch("app.routes.auth.send_otp_email", side_effect=fake_send_otp):
        resp = client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Synthetic User",
                "email": "newpatient@medicloud.test",
                "mobile": "+919888877776",
                "password": "StrongPassword1!",
                "role": "super_admin",  # Attempted escalation must be ignored
            },
        )
    assert resp.status_code == 200
    body = resp.get_json()
    assert "otp" not in body
    assert captured["otp"]

    # Immediate resend must be blocked by 60s cooldown
    resend_early = client.post("/api/v1/auth/resend-otp", json={"email": "newpatient@medicloud.test"})
    assert resend_early.status_code == 429

    # Wrong OTP increments attempts
    wrong = client.post(
        "/api/v1/auth/verify-otp",
        json={"email": "newpatient@medicloud.test", "otp": "000000"},
    )
    assert wrong.status_code == 400

    # Valid OTP activates patient with role='patient'
    ok = client.post(
        "/api/v1/auth/verify-otp",
        json={"email": "newpatient@medicloud.test", "otp": captured["otp"]},
    )
    assert ok.status_code == 201
    user_data = ok.get_json()["user"]
    assert user_data["role"] == "patient"


def test_otp_delivery_failure_does_not_claim_success(client):
    with patch("app.routes.auth.send_otp_email", return_value=(False, "SMTP timeout")):
        resp = client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Failed Delivery User",
                "email": "failmail@medicloud.test",
                "mobile": "+919777766665",
                "password": "StrongPassword1!",
            },
        )
    assert resp.status_code == 502
    assert resp.get_json()["success"] is False


def test_otp_expiry_and_attempt_limit(client, app):
    with patch("app.routes.auth.send_otp_email", return_value=(True, "ok")):
        client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Attempt User",
                "email": "attempt@medicloud.test",
                "mobile": "+919666655554",
                "password": "StrongPassword1!",
            },
        )

    for _ in range(5):
        r = client.post("/api/v1/auth/verify-otp", json={"email": "attempt@medicloud.test", "otp": "111111"})
        assert r.status_code == 400

    locked = client.post("/api/v1/auth/verify-otp", json={"email": "attempt@medicloud.test", "otp": "111111"})
    assert locked.status_code == 429

    with app.app_context():
        otp = EmailOTP.query.filter_by(email="attempt@medicloud.test").first()
        otp.attempts = 0
        otp.expires_at = datetime.utcnow() - timedelta(minutes=1)
        db.session.commit()

    expired = client.post("/api/v1/auth/verify-otp", json={"email": "attempt@medicloud.test", "otp": "111111"})
    assert expired.status_code == 400
    assert "expired" in expired.get_json()["message"].lower()


def test_logout_revokes_token_and_refresh_works(client, seed_ecosystem):
    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "patient1@medicloud.test", "password": "PatientPass123!"},
    )
    tokens = login_resp.get_json()
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}
    refresh_headers = {"Authorization": f"Bearer {tokens['refresh_token']}"}

    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200

    ref = client.post("/api/v1/auth/refresh", headers=refresh_headers)
    assert ref.status_code == 200
    assert "access_token" in ref.get_json()

    logout = client.post("/api/v1/auth/logout", headers=headers)
    assert logout.status_code == 200

    # Revoked token is rejected
    after = client.get("/api/v1/auth/me", headers=headers)
    assert after.status_code == 401


def test_forgot_and_reset_password_flow(client, app, seed_ecosystem):
    captured = {}

    def fake_reset_email(to_email, full_name, reset_url, expiry_minutes=15, idempotency_key=None):
        captured["reset_url"] = reset_url
        return True, "Sent"

    with patch("app.routes.auth.send_password_reset_email", side_effect=fake_reset_email):
        r1 = client.post("/api/v1/auth/forgot-password", json={"email": "patient1@medicloud.test"})
        r2 = client.post("/api/v1/auth/forgot-password", json={"email": "nonexistent@medicloud.test"})

    assert r1.status_code == 200
    assert r2.status_code == 200
    assert r1.get_json()["message"] == r2.get_json()["message"]

    raw_token = captured["reset_url"].split("token=")[1].split("&")[0]
    res = client.post(
        "/api/v1/auth/reset-password",
        json={
            "email": "patient1@medicloud.test",
            "token": raw_token,
            "new_password": "NewStrongPassword9!",
        },
    )
    assert res.status_code == 200

    # Single-use: reusing fails
    reuse = client.post(
        "/api/v1/auth/reset-password",
        json={
            "email": "patient1@medicloud.test",
            "token": raw_token,
            "new_password": "AnotherPassword9!",
        },
    )
    assert reuse.status_code == 400

    # Login with new password succeeds
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "patient1@medicloud.test", "password": "NewStrongPassword9!"},
    )
    assert login.status_code == 200
