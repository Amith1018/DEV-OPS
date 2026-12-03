import os
from datetime import timedelta
from urllib.parse import quote_plus
from dotenv import load_dotenv

load_dotenv()


def _parse_bool(value, default: bool = False) -> bool:
    if value is None:
        return default
    return str(value).strip().lower() in ("true", "1", "t", "yes", "on")


def _parse_origins(raw_origins: str, frontend_url: str) -> list[str]:
    origins = [o.strip().rstrip("/") for o in (raw_origins or "").split(",") if o.strip()]
    if frontend_url:
        normalized = frontend_url.strip().rstrip("/")
        if normalized and normalized not in origins:
            origins.append(normalized)
    return origins


def _build_mysql_uri() -> str:
    explicit_url = os.getenv("DATABASE_URL", "").strip()
    if explicit_url:
        return explicit_url

    db_user = quote_plus(os.getenv("DB_USER", "root"))
    db_password = quote_plus(os.getenv("DB_PASSWORD", ""))
    db_host = os.getenv("DB_HOST", "localhost").strip()
    db_port = os.getenv("DB_PORT", "3306").strip()
    db_name = os.getenv("DB_NAME", "hospital_db").strip()
    return f"mysql+pymysql://{db_user}:{db_password}@{db_host}:{db_port}/{db_name}?charset=utf8mb4"


def _build_engine_options() -> dict:
    uri = _build_mysql_uri()
    if uri.startswith("sqlite"):
        return {}
    options = {
        "pool_pre_ping": True,
        "pool_recycle": int(os.getenv("DB_POOL_RECYCLE", 280)),
        "pool_size": int(os.getenv("DB_POOL_SIZE", 10)),
        "max_overflow": int(os.getenv("DB_MAX_OVERFLOW", 20)),
        "pool_timeout": int(os.getenv("DB_POOL_TIMEOUT", 30)),
    }
    connect_args = {
        "connect_timeout": int(os.getenv("DB_CONNECT_TIMEOUT", 10)),
    }
    ssl_ca = os.getenv("DB_SSL_CA", "").strip()
    if ssl_ca:
        connect_args["ssl"] = {"ca": ssl_ca}
    options["connect_args"] = connect_args
    return options


class BaseConfig:
    """Shared base configuration for MediCloud Multi-Hospital Platform."""

    APP_ENV = os.getenv("FLASK_ENV", os.getenv("APP_ENV", "development")).strip().lower()
    DEBUG = False
    TESTING = False

    SECRET_KEY = os.getenv("SECRET_KEY", "dev-medicloud-secret-change-in-production")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-medicloud-jwt-secret-change-in-production")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(
        minutes=int(os.getenv("JWT_ACCESS_TOKEN_MINUTES", 60))
    )
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(
        days=int(os.getenv("JWT_REFRESH_TOKEN_DAYS", 7))
    )
    JWT_TOKEN_LOCATION = ["headers"]

    SQLALCHEMY_DATABASE_URI = _build_mysql_uri()
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = _build_engine_options()

    # Frontend & CORS
    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173").strip().rstrip("/")
    CORS_ORIGINS = _parse_origins(
        os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"),
        FRONTEND_URL,
    )

    # AWS Configuration (EC2 IAM instance profile used in production)
    AWS_ACCESS_KEY_ID = os.getenv("AWS_ACCESS_KEY_ID", "").strip()
    AWS_SECRET_ACCESS_KEY = os.getenv("AWS_SECRET_ACCESS_KEY", "").strip()
    AWS_REGION = os.getenv("AWS_REGION", "ap-south-1").strip() or "ap-south-1"
    S3_UPLOAD_BUCKET = os.getenv("S3_UPLOAD_BUCKET", "").strip()

    # AWS Lambda Integrations
    USE_LAMBDA_OTP = _parse_bool(os.getenv("USE_LAMBDA_OTP"), False)
    USE_LAMBDA_EMAIL = _parse_bool(os.getenv("USE_LAMBDA_EMAIL"), False)
    USE_LAMBDA_EVENTS = _parse_bool(os.getenv("USE_LAMBDA_EVENTS"), False)
    LAMBDA_OTP_FUNCTION_NAME = os.getenv("LAMBDA_OTP_FUNCTION_NAME", "carepulse-otp").strip()
    LAMBDA_EMAIL_FUNCTION_NAME = os.getenv("LAMBDA_EMAIL_FUNCTION_NAME", "carepulse-email-notification").strip()
    LAMBDA_EVENT_FUNCTION_NAME = os.getenv("LAMBDA_EVENT_FUNCTION_NAME", "carepulse-event-notification").strip()
    EVENTBRIDGE_BUS_NAME = os.getenv("EVENTBRIDGE_BUS_NAME", "default").strip()
    SNS_EMERGENCY_TOPIC_ARN = os.getenv("SNS_EMERGENCY_TOPIC_ARN", "").strip()

    # SMTP Fallback Config (never hardcode production credentials; supports both MAIL_* and EMAIL_HOST_* env vars)
    MAIL_SERVER = (os.getenv("MAIL_SERVER") or os.getenv("EMAIL_HOST") or "smtp.gmail.com").strip()
    MAIL_PORT = int((os.getenv("MAIL_PORT") or os.getenv("EMAIL_PORT") or "587").strip())
    MAIL_USE_TLS = _parse_bool(os.getenv("MAIL_USE_TLS") or os.getenv("EMAIL_USE_TLS"), True)
    MAIL_USERNAME = (os.getenv("MAIL_USERNAME") or os.getenv("EMAIL_HOST_USER") or "").strip()
    MAIL_PASSWORD = (os.getenv("MAIL_PASSWORD") or os.getenv("EMAIL_HOST_PASSWORD") or "").strip()
    MAIL_DEFAULT_SENDER = (
        (os.getenv("MAIL_DEFAULT_SENDER") or os.getenv("DEFAULT_FROM_EMAIL") or "").strip()
        or MAIL_USERNAME
        or "no-reply@medicloud.health"
    )

    # Security & Rate Limiting
    RATELIMIT_ENABLED = _parse_bool(os.getenv("RATELIMIT_ENABLED"), True)
    OTP_EXPIRY_MINUTES = 5
    OTP_RESEND_COOLDOWN_SECONDS = 60
    OTP_MAX_ATTEMPTS = 5
    PASSWORD_RESET_EXPIRY_MINUTES = 15

    # Logging
    LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").strip().upper()
    LOG_FILE = os.getenv("LOG_FILE", "").strip()


class DevelopmentConfig(BaseConfig):
    DEBUG = True


class TestingConfig(BaseConfig):
    TESTING = True
    DEBUG = False
    SQLALCHEMY_DATABASE_URI = os.getenv("TEST_DATABASE_URL", "sqlite:///:memory:")
    SQLALCHEMY_ENGINE_OPTIONS = {}
    CORS_ORIGINS = ["http://localhost:5173"]
    USE_LAMBDA_OTP = False
    USE_LAMBDA_EMAIL = False
    USE_LAMBDA_EVENTS = False
    RATELIMIT_ENABLED = True


class ProductionConfig(BaseConfig):
    DEBUG = False
    TESTING = False
    CORS_ORIGINS = _parse_origins(
        os.getenv("CORS_ORIGINS", ""),
        os.getenv("FRONTEND_URL", ""),
    )

    @classmethod
    def validate_production_settings(cls):
        weak_defaults = {
            "dev-medicloud-secret-change-in-production",
            "change-this-to-a-strong-random-secret",
            "",
        }
        weak_jwt = {
            "dev-medicloud-jwt-secret-change-in-production",
            "change-this-to-a-strong-jwt-secret",
            "",
        }
        if cls.SECRET_KEY in weak_defaults:
            raise RuntimeError("SECRET_KEY must be set to a strong secret in production.")
        if cls.JWT_SECRET_KEY in weak_jwt:
            raise RuntimeError("JWT_SECRET_KEY must be set to a strong secret in production.")
        if not os.getenv("DATABASE_URL") and not os.getenv("DB_HOST"):
            raise RuntimeError("DB_HOST or DATABASE_URL must be configured in production.")


Config = BaseConfig

CONFIG_MAP = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
}


def get_config(env_name: str | None = None):
    env = (env_name or os.getenv("FLASK_ENV", os.getenv("APP_ENV", "development"))).strip().lower()
    return CONFIG_MAP.get(env, DevelopmentConfig)
