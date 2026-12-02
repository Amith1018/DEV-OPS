import logging
import os
import re
from logging.handlers import RotatingFileHandler


class SensitiveDataFilter(logging.Filter):
    """Redact potential secrets, passwords, JWTs, and OTP codes from log records."""

    _patterns = [
        (re.compile(r'(password|passwd|secret|token|authorization|otp|mail_password|reset_link)["\']?\s*[:=]\s*["\']?([^\s"\',}]+)', re.IGNORECASE), r"\1=***REDACTED***"),
        (re.compile(r"([?&]token=)[^&\s\"']+", re.IGNORECASE), r"\1***REDACTED***"),
        (re.compile(r"Bearer\s+[A-Za-z0-9\-_\.]+", re.IGNORECASE), "Bearer ***REDACTED***"),
    ]

    def filter(self, record: logging.LogRecord) -> bool:
        try:
            message = record.getMessage()
            for pattern, replacement in self._patterns:
                message = pattern.sub(replacement, message)
            record.msg = message
            record.args = ()
        except Exception:
            pass
        return True


def configure_logging(app) -> None:
    """Configure stream and optional rotating file logging for CarePulse API."""
    level_name = app.config.get("LOG_LEVEL", "INFO")
    log_level = getattr(logging, level_name, logging.INFO)

    formatter = logging.Formatter(
        "%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )
    redactor = SensitiveDataFilter()

    root_logger = logging.getLogger()
    root_logger.setLevel(log_level)

    if not root_logger.handlers:
        stream_handler = logging.StreamHandler()
        stream_handler.setLevel(log_level)
        stream_handler.setFormatter(formatter)
        stream_handler.addFilter(redactor)
        root_logger.addHandler(stream_handler)
    else:
        for handler in root_logger.handlers:
            handler.setLevel(log_level)
            handler.addFilter(redactor)

    log_file = app.config.get("LOG_FILE", "")
    if log_file:
        log_dir = os.path.dirname(log_file)
        if log_dir:
            os.makedirs(log_dir, exist_ok=True)
        existing_paths = {getattr(h, "baseFilename", None) for h in root_logger.handlers}
        if os.path.abspath(log_file) not in existing_paths:
            file_handler = RotatingFileHandler(
                log_file, maxBytes=10 * 1024 * 1024, backupCount=5
            )
            file_handler.setLevel(log_level)
            file_handler.setFormatter(formatter)
            file_handler.addFilter(redactor)
            root_logger.addHandler(file_handler)

    app.logger.setLevel(log_level)
