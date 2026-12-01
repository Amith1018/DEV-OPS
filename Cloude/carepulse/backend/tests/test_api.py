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


if __name__ == "__main__":
    unittest.main()
