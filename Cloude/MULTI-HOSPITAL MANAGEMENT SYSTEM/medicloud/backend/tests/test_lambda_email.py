import importlib.util
import json
from pathlib import Path
from unittest.mock import MagicMock, patch

from app.services.lambda_service import invoke_email_lambda

LAMBDA_HANDLER_PATH = (
    Path(__file__).resolve().parents[2] / "lambda" / "email_notification" / "handler.py"
)


def _load_email_lambda():
    spec = importlib.util.spec_from_file_location("email_lambda_handler", LAMBDA_HANDLER_PATH)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_email_lambda_smtp_with_secrets_manager(monkeypatch):
    mod = _load_email_lambda()
    mod._cached_secrets.clear()
    mod._sent_idempotency_keys.clear()

    monkeypatch.setenv("EMAIL_PROVIDER", "smtp")
    monkeypatch.setenv("MAIL_SECRET_ARN", "arn:aws:secretsmanager:ap-south-1:123456789012:secret:medicloud-smtp")

    fake_sm = MagicMock()
    fake_sm.get_secret_value.return_value = {
        "SecretString": json.dumps(
            {
                "MAIL_USERNAME": "noreply@medicloud.test",
                "MAIL_PASSWORD": "synthetic-app-password",
                "MAIL_DEFAULT_SENDER": "noreply@medicloud.test",
                "MAIL_SERVER": "smtp.gmail.com",
                "MAIL_PORT": "587",
            }
        )
    }
    fake_smtp_instance = MagicMock()
    fake_smtp_cls = MagicMock()
    fake_smtp_cls.return_value.__enter__.return_value = fake_smtp_instance

    with patch.object(mod.boto3, "client", return_value=fake_sm), patch.object(
        mod.smtplib, "SMTP", fake_smtp_cls
    ):
        res = mod.lambda_handler(
            {
                "email_type": "otp",
                "to_email": "patient@medicloud.test",
                "data": {"full_name": "Test Patient", "otp": "654321", "expiry_minutes": 5},
            },
            None,
        )
        assert res["statusCode"] == 200
        assert res["body"]["delivered"] is True
        fake_smtp_instance.starttls.assert_called_once()
        fake_smtp_instance.login.assert_called_once()
        fake_smtp_instance.send_message.assert_called_once()

        # Idempotency check for appointment confirmation
        r1 = mod.lambda_handler(
            {
                "email_type": "appointment_confirmation",
                "to_email": "patient@medicloud.test",
                "idempotency_key": "apt-confirm-99",
                "data": {"patient_name": "Test Patient", "appointment_code": "MC-001"},
            },
            None,
        )
        r2 = mod.lambda_handler(
            {
                "email_type": "appointment_confirmation",
                "to_email": "patient@medicloud.test",
                "idempotency_key": "apt-confirm-99",
                "data": {"patient_name": "Test Patient", "appointment_code": "MC-001"},
            },
            None,
        )
        assert r1["statusCode"] == 200
        assert r2["body"].get("deduplicated") is True


def test_backend_rejects_202_as_delivery_proof(app):
    fake_payload = MagicMock()
    fake_payload.read.return_value = json.dumps({"statusCode": 202, "body": {"delivered": False}}).encode()
    fake_lambda = MagicMock()
    fake_lambda.invoke.return_value = {"StatusCode": 202, "Payload": fake_payload}

    with app.app_context(), patch("app.services.lambda_service._get_boto_client", return_value=fake_lambda):
        ok, msg, _ = invoke_email_lambda({"email_type": "otp", "to_email": "a@b.com", "data": {}})
        assert ok is False


def test_development_mode_never_fakes_otp_delivery_without_smtp_or_lambda(app):
    from app.services.email_service import send_otp_email

    with app.app_context():
        prev_testing = app.config["TESTING"]
        prev_env = app.config["APP_ENV"]
        try:
            app.config["TESTING"] = False
            app.config["APP_ENV"] = "development"
            app.config["USE_LAMBDA_EMAIL"] = False
            app.config["MAIL_USERNAME"] = ""
            app.config["MAIL_PASSWORD"] = ""
            ok, msg = send_otp_email("patient@medicloud.test", "Test", "123456")
            assert ok is False
            assert "not configured" in msg.lower()
        finally:
            app.config["TESTING"] = prev_testing
            app.config["APP_ENV"] = prev_env
