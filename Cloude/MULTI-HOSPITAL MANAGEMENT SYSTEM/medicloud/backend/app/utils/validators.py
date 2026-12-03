import re
from datetime import date, datetime

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")
PHONE_REGEX = re.compile(r"^\+?[0-9\-\s]{7,20}$")
TIME_24H_REGEX = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


def is_valid_email(value: str) -> bool:
    if not value or "\r" in value or "\n" in value:
        return False
    return bool(EMAIL_REGEX.match(value.strip()))


def is_valid_mobile(value: str) -> bool:
    if not value:
        return False
    digits = re.sub(r"\D", "", value)
    return 7 <= len(digits) <= 15 and bool(PHONE_REGEX.match(value.strip()))


def normalize_mobile(value: str) -> str:
    return re.sub(r"\s+", "", (value or "").strip())


def validate_password_strength(password: str) -> tuple[bool, str | None]:
    if not password or len(password) < 8:
        return False, "Password must be at least 8 characters long."
    if not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        return False, "Password must include at least one letter and one number."
    return True, None


def parse_iso_date(value: str) -> date | None:
    if not value:
        return None
    try:
        return datetime.strptime(str(value).strip(), "%Y-%m-%d").date()
    except ValueError:
        return None


def is_valid_time_24h(value: str) -> bool:
    return bool(value and TIME_24H_REGEX.match(str(value).strip()))


def clean_str(value, max_len: int | None = None) -> str:
    text = str(value or "").strip()
    if max_len is not None and len(text) > max_len:
        return text[:max_len]
    return text
