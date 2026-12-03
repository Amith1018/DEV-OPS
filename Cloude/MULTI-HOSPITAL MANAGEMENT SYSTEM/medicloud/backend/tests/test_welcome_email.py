import importlib.util
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import MagicMock, patch

from app.extensions import db
from app.models import User
from app.services.email_service import send_welcome_email_if_first_login


def test_welcome_email_sent_only_on_first_login_not_registration(client, app):
    captured_otp = {}
    sent_messages = []

    def fake_send_otp(to_email, full_name, otp_code, expiry_minutes=5):
        captured_otp["otp"] = otp_code
        return True, "Delivered"

    fake_smtp_instance = MagicMock()

    def capture_send_message(msg):
        sent_messages.append(msg)

    fake_smtp_instance.send_message.side_effect = capture_send_message
    fake_smtp_cls = MagicMock()
    fake_smtp_cls.return_value.__enter__.return_value = fake_smtp_instance

    # 1. Register + verify OTP -> must NOT send welcome email
    with patch("app.routes.auth.send_otp_email", side_effect=fake_send_otp):
        r1 = client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Aarav Sharma",
                "email": "aarav@medicloud.test",
                "mobile": "+919876501234",
                "password": "StrongPassword1!",
            },
        )
        assert r1.status_code == 200

        r2 = client.post(
            "/api/v1/auth/verify-otp",
            json={"email": "aarav@medicloud.test", "otp": captured_otp["otp"]},
        )
        assert r2.status_code == 201
        assert r2.get_json()["user"]["welcome_email_sent"] is False
        assert len(sent_messages) == 0

    # 2. First login with live SMTP configured -> sends welcome email and sets flag True
    with app.app_context():
        app.config["TESTING"] = False
        app.config["MAIL_USERNAME"] = "sender@gmail.com"
        app.config["MAIL_PASSWORD"] = "app-password"
        app.config["MAIL_DEFAULT_SENDER"] = "sender@gmail.com"
        app.config["USE_LAMBDA_EMAIL"] = False

    try:
        with patch("app.services.email_service.smtplib.SMTP", fake_smtp_cls):
            login1 = client.post(
                "/api/v1/auth/login",
                json={"email": "aarav@medicloud.test", "password": "StrongPassword1!"},
            )
            assert login1.status_code == 200
            assert "access_token" in login1.get_json()
            assert len(sent_messages) == 1

            msg = sent_messages[0]
            assert msg["Subject"] == "Welcome to MediCloud! 🏥"
            parts = msg.get_payload()
            plain_body = parts[0].get_payload(decode=True).decode("utf-8")
            html_body = parts[1].get_payload(decode=True).decode("utf-8")
            assert "Hi Aarav Sharma! 👋" in plain_body
            assert "Welcome to MediCloud!" in plain_body
            assert "Your account is ready. We're here to make healthcare easier and smarter." in plain_body
            assert "💙 Stay Healthy, Stay Safe!" in plain_body
            assert "Team MediCloud" in plain_body
            assert "Hi Aarav Sharma! 👋" in html_body
            assert "Team MediCloud" in html_body

            with app.app_context():
                user = User.query.filter_by(email="aarav@medicloud.test").first()
                assert user.welcome_email_sent is True

            # 3. Second login -> must NOT send duplicate welcome email
            login2 = client.post(
                "/api/v1/auth/login",
                json={"email": "aarav@medicloud.test", "password": "StrongPassword1!"},
            )
            assert login2.status_code == 200
            assert len(sent_messages) == 1
    finally:
        with app.app_context():
            app.config["TESTING"] = True
            app.config["MAIL_USERNAME"] = ""
            app.config["MAIL_PASSWORD"] = ""


def test_smtp_error_does_not_block_login_and_leaves_flag_false(client, app, seed_ecosystem):
    with app.app_context():
        app.config["TESTING"] = False
        app.config["MAIL_USERNAME"] = "sender@gmail.com"
        app.config["MAIL_PASSWORD"] = "app-password"
        app.config["USE_LAMBDA_EMAIL"] = False

    try:
        with patch("app.services.email_service.smtplib.SMTP", side_effect=OSError("SMTP unreachable")):
            login = client.post(
                "/api/v1/auth/login",
                json={"email": "patient1@medicloud.test", "password": "PatientPass123!"},
            )
            assert login.status_code == 200
            assert "access_token" in login.get_json()

        with app.app_context():
            user = User.query.filter_by(email="patient1@medicloud.test").first()
            assert user.welcome_email_sent is False
    finally:
        with app.app_context():
            app.config["TESTING"] = True
            app.config["MAIL_USERNAME"] = ""
            app.config["MAIL_PASSWORD"] = ""


def test_concurrent_first_login_sends_only_one_welcome_email(app, seed_ecosystem):
    with app.app_context():
        user_id = seed_ecosystem["patient_user_2"].id

    send_calls = []

    def fake_send_welcome(to_email, user_name, idempotency_key=None):
        send_calls.append((to_email, user_name))
        return True, "Sent"

    def worker():
        with app.app_context():
            return send_welcome_email_if_first_login(user_id)

    with patch("app.services.email_service.send_welcome_email", side_effect=fake_send_welcome):
        with ThreadPoolExecutor(max_workers=4) as pool:
            results = list(pool.map(lambda _: worker(), range(4)))

    assert results.count(True) == 1
    assert len(send_calls) == 1


def test_lambda_welcome_email_rendering(monkeypatch):
    handler_path = Path(__file__).resolve().parents[2] / "lambda" / "email_notification" / "handler.py"
    spec = importlib.util.spec_from_file_location("email_lambda_welcome", handler_path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)

    subject, text, html_body = mod._render_email("welcome", {"user_name": "Priya"})
    assert subject == "Welcome to MediCloud! 🏥"
    assert "Hi Priya! 👋" in text
    assert "Stay Healthy, Stay Safe!" in html_body
    assert "Team MediCloud" in html_body
