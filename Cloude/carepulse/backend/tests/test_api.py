"""Automated unit and API tests for CarePulse Flask backend and Lambda handlers."""

import importlib.util
import json
import os
import unittest
from datetime import date, timedelta

import tests.conftest  # noqa: F401
from app import create_app, db
from app.config import ProductionConfig, TestingConfig
from app.models.doctor import Doctor
from app.models.email_otp import EmailOTP
from app.models.user import User


def _load_lambda_module(lambda_subdir: str, module_name: str):
    handler_path = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "..", "lambda", lambda_subdir, "handler.py")
    )
    spec = importlib.util.spec_from_file_location(module_name, handler_path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class CarePulseBackendTestCase(unittest.TestCase):
    def setUp(self):
        self.app = create_app(TestingConfig)
        self.client = self.app.test_client()
        with self.app.app_context():
            db.create_all()
            admin = User(
                full_name="Hospital Admin",
                email="admin@hospital.com",
                mobile="+919999900000",
                role="admin",
            )
            admin.set_password("Admin@123")
            doctor = Doctor(
                doctor_name="Dr. Rajesh Sharma",
                specialization="Cardiology",
                qualification="MBBS, MD, DM",
                experience=14,
                available_days="Mon, Wed, Fri",
                consultation_fee=800.0,
                status="active",
            )
            db.session.add_all([admin, doctor])
            db.session.commit()
            self.doctor_id = doctor.id

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def test_health_endpoints(self):
        for endpoint in ("/health", "/api/health"):
            res = self.client.get(endpoint)
            self.assertEqual(res.status_code, 200)
            payload = res.get_json()
            self.assertEqual(payload["status"], "healthy")
            self.assertEqual(payload["database"], "connected")

    def test_production_config_rejects_default_secrets(self):
        original_secret = ProductionConfig.SECRET_KEY
        try:
            ProductionConfig.SECRET_KEY = "dev-secret-key-change-in-production"
            with self.assertRaises(RuntimeError):
                ProductionConfig.validate_production_settings()
        finally:
            ProductionConfig.SECRET_KEY = original_secret

    def test_doctors_directory_and_cors(self):
        res = self.client.get("/api/doctors", headers={"Origin": "http://localhost:3000"})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.headers.get("Access-Control-Allow-Origin"), "http://localhost:3000")
        data = res.get_json()
        self.assertEqual(data["count"], 1)

        res_bad_origin = self.client.get("/api/doctors", headers={"Origin": "https://untrusted.example.com"})
        self.assertIsNone(res_bad_origin.headers.get("Access-Control-Allow-Origin"))

    def test_full_auth_booking_and_admin_workflow(self):
        # 1. Register Step 1
        reg_res = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Jane Patient",
                "email": "jane@example.com",
                "mobile": "+919876543211",
                "password": "Password@123",
                "confirm_password": "Password@123",
                "gender": "Female",
                "age": 30,
                "address": "Bangalore",
            },
        )
        self.assertEqual(reg_res.status_code, 200)
        reg_json = reg_res.get_json()
        self.assertTrue(reg_json["requires_otp"])
        otp_code = reg_json["dev_otp"]
        self.assertIsNotNone(otp_code)

        # 2. Bad OTP rejected
        bad_verify = self.client.post(
            "/api/auth/verify-email",
            json={"email": "jane@example.com", "otp": "000000"},
        )
        self.assertEqual(bad_verify.status_code, 400)

        # 3. Valid OTP creates user
        ok_verify = self.client.post(
            "/api/auth/verify-email",
            json={"email": "jane@example.com", "otp": otp_code},
        )
        self.assertEqual(ok_verify.status_code, 201)

        # 4. Login & JWT protection
        unauth = self.client.get("/api/auth/profile")
        self.assertEqual(unauth.status_code, 401)

        login_res = self.client.post(
            "/api/auth/login",
            json={"identifier": "jane@example.com", "password": "Password@123"},
        )
        self.assertEqual(login_res.status_code, 200)
        user_token = login_res.get_json()["token"]
        user_headers = {"Authorization": f"Bearer {user_token}"}

        # 5. Book appointment & verify conflict protection
        apt_date = (date.today() + timedelta(days=2)).strftime("%Y-%m-%d")
        book_payload = {
            "doctor_id": self.doctor_id,
            "appointment_date": apt_date,
            "appointment_time": "10:00 AM",
            "reason": "Chest checkup",
        }
        book_res = self.client.post("/api/appointments", headers=user_headers, json=book_payload)
        self.assertEqual(book_res.status_code, 201)
        apt_id = book_res.get_json()["appointment"]["id"]

        conflict_res = self.client.post("/api/appointments", headers=user_headers, json=book_payload)
        self.assertEqual(conflict_res.status_code, 409)

        # 6. Normal user blocked from admin route
        forbidden_res = self.client.get("/api/admin/dashboard", headers=user_headers)
        self.assertEqual(forbidden_res.status_code, 403)

        # 7. Admin login & confirm appointment
        admin_login = self.client.post(
            "/api/auth/login",
            json={"identifier": "admin@hospital.com", "password": "Admin@123"},
        )
        self.assertEqual(admin_login.status_code, 200)
        admin_headers = {"Authorization": f"Bearer {admin_login.get_json()['token']}"}

        confirm_res = self.client.put(
            f"/api/admin/appointments/{apt_id}/status",
            headers=admin_headers,
            json={"status": "confirmed"},
        )
        self.assertEqual(confirm_res.status_code, 200)
        self.assertEqual(confirm_res.get_json()["appointment"]["status"], "confirmed")

        # 8. Patient cancels appointment
        cancel_res = self.client.put(f"/api/appointments/{apt_id}/cancel", headers=user_headers)
        self.assertEqual(cancel_res.status_code, 200)
        self.assertEqual(cancel_res.get_json()["appointment"]["status"], "cancelled")

    def test_contact_and_newsletter_validation(self):
        bad_contact = self.client.post("/api/contact", json={"full_name": "", "email": "bad"})
        self.assertEqual(bad_contact.status_code, 400)

        ok_contact = self.client.post(
            "/api/contact",
            json={"full_name": "Alex", "email": "alex@example.com", "message": "Need help"},
        )
        self.assertEqual(ok_contact.status_code, 200)

        ok_news = self.client.post("/api/newsletter", json={"email": "alex@example.com"})
        self.assertEqual(ok_news.status_code, 200)

    def test_otp_lambda_stateless_generate_and_verify(self):
        otp_mod = _load_lambda_module("otp", "otp_lambda_handler")
        gen = otp_mod.lambda_handler({"action": "generate", "email": "user@example.com"}, None)
        self.assertEqual(gen["statusCode"], 200)
        self.assertEqual(len(gen["otp"]), 6)

        verify_ok = otp_mod.lambda_handler(
            {
                "action": "verify",
                "email": "user@example.com",
                "otp": gen["otp"],
                "otp_hash": gen["otp_hash"],
                "salt": gen["salt"],
                "expires_at": gen["expires_at"],
            },
            None,
        )
        self.assertEqual(verify_ok["statusCode"], 200)

        verify_bad = otp_mod.lambda_handler(
            {
                "action": "verify",
                "email": "user@example.com",
                "otp": "000000",
                "otp_hash": gen["otp_hash"],
                "salt": gen["salt"],
                "expires_at": gen["expires_at"],
            },
            None,
        )
        self.assertEqual(verify_bad["statusCode"], 400)

    def test_event_notification_lambda_sqs_batch_and_eventbridge(self):
        event_mod = _load_lambda_module("event_notification", "event_lambda_handler")
        eb_res = event_mod.lambda_handler(
            {
                "detail-type": "appointment.booked",
                "detail": {"appointment_code": "APT-20261201-1234", "appointment_id": 1},
            },
            None,
        )
        self.assertEqual(eb_res["statusCode"], 200)
        self.assertTrue(eb_res["processed"])

        sqs_res = event_mod.lambda_handler(
            {
                "Records": [
                    {
                        "messageId": "msg-1",
                        "body": json.dumps({
                            "event_type": "appointment.confirmed",
                            "detail": {"appointment_code": "APT-20261201-1234", "appointment_id": 1},
                        }),
                    },
                    {
                        "messageId": "msg-2",
                        "body": "{invalid-json",
                    },
                ]
            },
            None,
        )
        self.assertEqual(sqs_res["processed"], 1)
        self.assertEqual(sqs_res["batchItemFailures"], [{"itemIdentifier": "msg-2"}])

    def test_otp_lambda_http_never_exposes_raw_otp(self):
        otp_mod = _load_lambda_module("otp", "otp_lambda_http_handler")
        res = otp_mod.lambda_handler(
            {
                "requestContext": {"http": {"method": "POST"}},
                "body": json.dumps({"action": "generate", "email": "patient@example.com"}),
            },
            None,
        )
        self.assertEqual(res["statusCode"], 200)
        parsed = json.loads(res["body"])
        self.assertTrue(parsed["success"])
        self.assertNotIn("otp", parsed)

    def test_email_lambda_smtp_secrets_manager_and_escaping(self):
        from unittest.mock import MagicMock, patch

        email_mod = _load_lambda_module("email_notification", "email_lambda_handler")
        email_mod._cached_secrets.clear()

        mock_sm = MagicMock()
        mock_sm.get_secret_value.return_value = {
            "SecretString": json.dumps({
                "MAIL_USERNAME": "hospital-sender@gmail.com",
                "MAIL_PASSWORD": "test-app-password",
                "MAIL_DEFAULT_SENDER": "hospital-sender@gmail.com",
                "MAIL_SERVER": "smtp.gmail.com",
                "MAIL_PORT": "587",
            })
        }
        mock_smtp = MagicMock()

        env_vars = {
            "EMAIL_PROVIDER": "smtp",
            "MAIL_SECRET_ARN": "arn:aws:secretsmanager:ap-south-1:123456789012:secret:carepulse/smtp",
            "MAIL_USE_TLS": "True",
        }
        with patch.dict(os.environ, env_vars, clear=False), \
             patch.object(email_mod.boto3, "client", return_value=mock_sm), \
             patch.object(email_mod.smtplib, "SMTP", return_value=mock_smtp) as smtp_cls:
            res = email_mod.lambda_handler(
                {
                    "email_type": "otp",
                    "to_email": "patient@example.com",
                    "otp": "654321",
                    "full_name": "<script>alert(1)</script> Alice",
                },
                None,
            )

        self.assertTrue(res["success"])
        self.assertEqual(res["provider"], "smtp")
        smtp_cls.assert_called_once_with("smtp.gmail.com", 587, timeout=15)
        mock_smtp.starttls.assert_called_once()
        mock_smtp.login.assert_called_once_with("hospital-sender@gmail.com", "test-app-password")
        import email as py_email

        send_args = mock_smtp.sendmail.call_args[0]
        self.assertEqual(send_args[0], "hospital-sender@gmail.com")
        self.assertEqual(send_args[1], ["patient@example.com"])
        parsed_msg = py_email.message_from_string(send_args[2])
        html_parts = [
            part.get_payload(decode=True).decode("utf-8")
            for part in parsed_msg.walk()
            if part.get_content_type() == "text/html"
        ]
        self.assertEqual(len(html_parts), 1)
        self.assertIn("&lt;script&gt;alert(1)&lt;/script&gt; Alice", html_parts[0])
        self.assertNotIn("<script>alert(1)</script>", html_parts[0])

        # Reject SES provider
        with patch.dict(os.environ, {"EMAIL_PROVIDER": "ses"}, clear=False):
            with self.assertRaises(ValueError):
                email_mod.lambda_handler(
                    {"email_type": "otp", "to_email": "patient@example.com", "otp": "123456"},
                    None,
                )

        # Reject invalid recipient email
        with patch.dict(os.environ, {"EMAIL_PROVIDER": "smtp"}, clear=False):
            with self.assertRaises(ValueError):
                email_mod.lambda_handler(
                    {"email_type": "otp", "to_email": "bad-email", "otp": "123456"},
                    None,
                )

    def test_email_lambda_all_templates_and_sender_display_name(self):
        from unittest.mock import MagicMock, patch
        import email as py_email

        email_mod = _load_lambda_module("email_notification", "email_lambda_templates")
        email_mod._cached_secrets.clear()

        mock_smtp = MagicMock()
        env_vars = {
            "EMAIL_PROVIDER": "smtp",
            "MAIL_SECRET_ARN": "",
            "MAIL_SERVER": "smtp.gmail.com",
            "MAIL_PORT": "587",
            "MAIL_USE_TLS": "True",
            "MAIL_USERNAME": "hospital-sender@gmail.com",
            "MAIL_PASSWORD": "test-app-password",
            "MAIL_DEFAULT_SENDER": "CarePulse Alerts <hospital-sender@gmail.com>",
        }

        events = [
            {
                "email_type": "appointment_confirmation",
                "to_email": "patient@example.com",
                "patient_name": "<b>Bob</b>",
                "appointment_code": "APT-20261202-0001",
                "doctor_name": "Dr. Priya",
                "department": "Cardiology",
                "appointment_date": "05-Dec-2026",
                "appointment_time": "09:30 AM",
                "status": "pending",
            },
            {
                "email_type": "appointment_status",
                "to_email": "patient@example.com",
                "patient_name": "Bob",
                "appointment_code": "APT-20261202-0001",
                "doctor_name": "Dr. Priya",
                "department": "Cardiology",
                "appointment_date": "05-Dec-2026",
                "appointment_time": "09:30 AM",
                "status": "confirmed",
            },
            {
                "email_type": "password_reset",
                "to_email": "patient@example.com",
                "full_name": "Bob",
                "reset_link": "https://carepulse.example.com/reset-password?token=abc&email=patient%40example.com",
            },
        ]

        with patch.dict(os.environ, env_vars, clear=False), \
             patch.object(email_mod.smtplib, "SMTP", return_value=mock_smtp):
            for evt in events:
                res = email_mod.lambda_handler(evt, None)
                self.assertTrue(res["success"])
                self.assertEqual(res["status"], "sent")

                send_args = mock_smtp.sendmail.call_args[0]
                self.assertEqual(send_args[0], "hospital-sender@gmail.com")
                self.assertEqual(send_args[1], ["patient@example.com"])
                parsed = py_email.message_from_string(send_args[2])
                self.assertEqual(parsed["From"], "CarePulse Alerts <hospital-sender@gmail.com>")

                if evt["email_type"] == "appointment_confirmation":
                    html_body = [
                        p.get_payload(decode=True).decode("utf-8")
                        for p in parsed.walk()
                        if p.get_content_type() == "text/html"
                    ][0]
                    self.assertIn("&lt;b&gt;Bob&lt;/b&gt;", html_body)
                    self.assertIn("APT-20261202-0001", html_body)

    def test_resend_otp_failure_returns_502_and_allows_immediate_retry(self):
        import io
        from unittest.mock import MagicMock, patch

        self.app.config["USE_LAMBDA_EMAIL"] = True

        def _make_payload(data):
            return io.BytesIO(json.dumps(data).encode("utf-8"))

        mock_lambda = MagicMock()
        mock_lambda.invoke.return_value = {
            "StatusCode": 200,
            "Payload": _make_payload({"success": True, "status": "sent", "provider": "smtp"}),
        }

        with patch("app.services.lambda_service._get_boto_client", return_value=mock_lambda):
            reg_res = self.client.post(
                "/api/auth/register",
                json={
                    "full_name": "Retry Patient",
                    "email": "retry.patient@example.com",
                    "mobile": "+919876500009",
                    "password": "Password@123",
                    "confirm_password": "Password@123",
                },
            )
            self.assertEqual(reg_res.status_code, 200)

            with self.app.app_context():
                otp_rec = EmailOTP.query.filter_by(email="retry.patient@example.com").first()
                otp_rec.resend_available_at = otp_rec.created_at - timedelta(seconds=1)
                db.session.commit()

            mock_lambda.invoke.return_value = {
                "StatusCode": 200,
                "FunctionError": "Unhandled",
                "Payload": _make_payload({"errorType": "RuntimeError"}),
            }
            fail_resend = self.client.post("/api/auth/resend-otp", json={"email": "retry.patient@example.com"})
            self.assertEqual(fail_resend.status_code, 502)
            self.assertFalse(fail_resend.get_json()["success"])

            with self.app.app_context():
                otp_rec = EmailOTP.query.filter_by(email="retry.patient@example.com").first()
                self.assertIsNotNone(otp_rec)
                self.assertTrue(otp_rec.can_resend())

    def test_lambda_email_integration_flows_and_error_handling(self):
        import io
        from unittest.mock import MagicMock, patch
        from botocore.exceptions import ClientError

        self.app.config["USE_LAMBDA_EMAIL"] = True

        invocations = []

        def _make_payload(data):
            return io.BytesIO(json.dumps(data).encode("utf-8"))

        def fake_invoke(**kwargs):
            invocations.append(kwargs)
            inv_type = kwargs["InvocationType"]
            if inv_type == "RequestResponse":
                return {"StatusCode": 200, "Payload": _make_payload({"success": True, "status": "sent", "provider": "smtp"})}
            return {"StatusCode": 202}

        mock_lambda = MagicMock()
        mock_lambda.invoke.side_effect = fake_invoke

        with patch("app.services.lambda_service._get_boto_client", return_value=mock_lambda):
            # 1. Register -> synchronous OTP Lambda invoke, no dev_otp exposed
            reg_res = self.client.post(
                "/api/auth/register",
                json={
                    "full_name": "Lambda Patient",
                    "email": "lambda.patient@example.com",
                    "mobile": "+919876500001",
                    "password": "Password@123",
                    "confirm_password": "Password@123",
                },
            )
            self.assertEqual(reg_res.status_code, 200)
            reg_json = reg_res.get_json()
            self.assertIsNone(reg_json["dev_otp"])
            self.assertEqual(reg_json["email_status"], "sent")
            self.assertEqual(invocations[-1]["InvocationType"], "RequestResponse")
            reg_payload = json.loads(invocations[-1]["Payload"].decode("utf-8"))
            self.assertEqual(reg_payload["email_type"], "otp")
            self.assertEqual(reg_payload["to_email"], "lambda.patient@example.com")

            # Verify OTP via MySQL EmailOTP
            with self.app.app_context():
                otp_rec = EmailOTP.query.filter_by(email="lambda.patient@example.com").first()
                self.assertIsNotNone(otp_rec)
                otp_rec.set_otp("112233")
                otp_rec.resend_available_at = otp_rec.created_at - timedelta(seconds=1)
                db.session.commit()

            # 2. Resend OTP -> synchronous invoke with new OTP
            resend_res = self.client.post("/api/auth/resend-otp", json={"email": "lambda.patient@example.com"})
            self.assertEqual(resend_res.status_code, 200)
            self.assertEqual(invocations[-1]["InvocationType"], "RequestResponse")

            # Force known OTP & verify account
            with self.app.app_context():
                otp_rec = EmailOTP.query.filter_by(email="lambda.patient@example.com").first()
                otp_rec.set_otp("445566")
                db.session.commit()

            verify_res = self.client.post(
                "/api/auth/verify-email",
                json={"email": "lambda.patient@example.com", "otp": "445566"},
            )
            self.assertEqual(verify_res.status_code, 201)

            # Login patient & admin
            login_res = self.client.post(
                "/api/auth/login",
                json={"identifier": "lambda.patient@example.com", "password": "Password@123"},
            )
            user_headers = {"Authorization": f"Bearer {login_res.get_json()['token']}"}

            admin_login = self.client.post(
                "/api/auth/login",
                json={"identifier": "admin@hospital.com", "password": "Admin@123"},
            )
            admin_headers = {"Authorization": f"Bearer {admin_login.get_json()['token']}"}

            # 3. Book appointment -> async Event invoke returns queued (not delivered)
            apt_date = (date.today() + timedelta(days=3)).strftime("%Y-%m-%d")
            book_res = self.client.post(
                "/api/appointments",
                headers=user_headers,
                json={
                    "doctor_id": self.doctor_id,
                    "appointment_date": apt_date,
                    "appointment_time": "02:00 PM",
                    "reason": "Routine checkup",
                },
            )
            self.assertEqual(book_res.status_code, 201)
            self.assertEqual(book_res.get_json()["email_status"], "queued")
            self.assertEqual(invocations[-1]["InvocationType"], "Event")
            apt_id = book_res.get_json()["appointment"]["id"]

            # 4. Admin updates status to completed -> triggers appointment_status email
            comp_res = self.client.put(
                f"/api/admin/appointments/{apt_id}/status",
                headers=admin_headers,
                json={"status": "completed"},
            )
            self.assertEqual(comp_res.status_code, 200)
            self.assertEqual(comp_res.get_json()["email_status"], "queued")
            status_payload = json.loads(invocations[-1]["Payload"].decode("utf-8"))
            self.assertEqual(status_payload["email_type"], "appointment_status")
            self.assertEqual(status_payload["status"], "completed")

            # 5. Forgot password -> async password_reset email
            forgot_res = self.client.post(
                "/api/auth/forgot-password",
                json={"email": "lambda.patient@example.com"},
            )
            self.assertEqual(forgot_res.status_code, 200)
            reset_payload = json.loads(invocations[-1]["Payload"].decode("utf-8"))
            self.assertEqual(reset_payload["email_type"], "password_reset")
            self.assertEqual(reset_payload["to_email"], "lambda.patient@example.com")
            self.assertIn("reset-password?token=", reset_payload["reset_link"])

            # 6. Retry on transient ClientError reuses same idempotency_key
            retry_keys = []
            call_counter = {"n": 0}

            def flaky_invoke(**kwargs):
                call_counter["n"] += 1
                retry_keys.append(json.loads(kwargs["Payload"].decode("utf-8"))["idempotency_key"])
                if call_counter["n"] == 1:
                    raise ClientError(
                        {"Error": {"Code": "TooManyRequestsException", "Message": "Rate exceeded"}},
                        "Invoke",
                    )
                return {"StatusCode": 202}

            mock_lambda.invoke.side_effect = flaky_invoke
            cancel_res = self.client.put(f"/api/appointments/{apt_id}/cancel", headers=user_headers)
            self.assertEqual(cancel_res.status_code, 200)
            self.assertEqual(cancel_res.get_json()["email_status"], "queued")
            self.assertEqual(len(retry_keys), 2)
            self.assertEqual(retry_keys[0], retry_keys[1])

            # 7. Sync OTP failure returns 502, preserves EmailOTP record, no simulated fallback
            mock_lambda.invoke.side_effect = None
            mock_lambda.invoke.return_value = {
                "StatusCode": 200,
                "FunctionError": "Unhandled",
                "Payload": _make_payload({"errorType": "RuntimeError", "errorMessage": "SMTP down"}),
            }
            fail_reg = self.client.post(
                "/api/auth/register",
                json={
                    "full_name": "Fail Patient",
                    "email": "fail.patient@example.com",
                    "mobile": "+919876500002",
                    "password": "Password@123",
                    "confirm_password": "Password@123",
                },
            )
            self.assertEqual(fail_reg.status_code, 502)
            fail_json = fail_reg.get_json()
            self.assertFalse(fail_json["success"])
            self.assertEqual(fail_json["email_status"], "failed")
            self.assertNotIn("dev_otp", fail_json)
            with self.app.app_context():
                preserved = EmailOTP.query.filter_by(email="fail.patient@example.com").first()
                self.assertIsNotNone(preserved)

            # 8. Forgot password preserves enumeration protection even when Lambda fails
            mock_lambda.invoke.side_effect = ClientError(
                {"Error": {"Code": "AccessDeniedException", "Message": "Denied"}},
                "Invoke",
            )
            fp_existing = self.client.post("/api/auth/forgot-password", json={"email": "lambda.patient@example.com"})
            fp_missing = self.client.post("/api/auth/forgot-password", json={"email": "nobody@example.com"})
            self.assertEqual(fp_existing.status_code, 200)
            self.assertEqual(fp_missing.status_code, 200)
            self.assertEqual(fp_existing.get_json(), fp_missing.get_json())

    def test_production_refuses_simulated_email_fallback(self):
        from app.services.lambda_service import dispatch_email

        with self.app.app_context():
            self.app.config["USE_LAMBDA_EMAIL"] = False
            self.app.config["APP_ENV"] = "production"
            self.app.config["TESTING"] = False
            res = dispatch_email(
                "otp",
                {"to_email": "user@example.com", "otp": "123456"},
                local_sender=lambda: {"success": True, "status": "simulated"},
                async_invoke=False,
            )
            self.assertFalse(res["success"])
            self.assertEqual(res["status"], "failed")

    def test_admin_delete_patient_users_preserves_admin(self):
        with self.app.app_context():
            p1 = User(full_name="Patient One", email="p1@example.com", mobile="+919800000001", role="user")
            p1.set_password("Password@123")
            p2 = User(full_name="Patient Two", email="p2@example.com", mobile="+919800000002", role="user")
            p2.set_password("Password@123")
            db.session.add_all([p1, p2])
            db.session.commit()
            p1_id, p2_id = p1.id, p2.id
            admin_id = User.query.filter_by(role="admin").first().id

        # Patient cannot delete users
        login_p1 = self.client.post("/api/auth/login", json={"identifier": "p1@example.com", "password": "Password@123"})
        p1_headers = {"Authorization": f"Bearer {login_p1.get_json()['token']}"}
        self.assertEqual(self.client.delete(f"/api/admin/users/{p2_id}", headers=p1_headers).status_code, 403)
        self.assertEqual(self.client.delete("/api/admin/users", headers=p1_headers).status_code, 403)

        # Admin login
        admin_login = self.client.post("/api/auth/login", json={"identifier": "admin@hospital.com", "password": "Admin@123"})
        admin_headers = {"Authorization": f"Bearer {admin_login.get_json()['token']}"}

        # Admin cannot delete admin account
        del_admin = self.client.delete(f"/api/admin/users/{admin_id}", headers=admin_headers)
        self.assertEqual(del_admin.status_code, 403)

        # Delete single patient
        del_one = self.client.delete(f"/api/admin/users/{p1_id}", headers=admin_headers)
        self.assertEqual(del_one.status_code, 200)
        self.assertEqual(del_one.get_json()["deleted_user_id"], p1_id)

        # Delete remaining patient(s) in bulk while preserving admin
        del_all = self.client.delete("/api/admin/users", headers=admin_headers)
        self.assertEqual(del_all.status_code, 200)
        self.assertEqual(del_all.get_json()["deleted_count"], 1)

        with self.app.app_context():
            self.assertEqual(User.query.filter_by(role="user").count(), 0)
            self.assertEqual(User.query.filter_by(role="admin").count(), 1)



if __name__ == "__main__":
    unittest.main()
