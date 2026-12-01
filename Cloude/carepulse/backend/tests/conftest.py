"""Shared test configuration for pytest and unittest suites."""

import os
import sys

os.environ["DISABLE_SQLALCHEMY_CEXT"] = "1"
os.environ["FLASK_ENV"] = "testing"
# Ensure unit tests never use real SMTP or AWS credentials from a local .env
os.environ["MAIL_USERNAME"] = ""
os.environ["MAIL_PASSWORD"] = ""
os.environ["AWS_ACCESS_KEY_ID"] = ""
os.environ["AWS_SECRET_ACCESS_KEY"] = ""
os.environ["AWS_SNS_ENABLED"] = "false"

BACKEND_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)
