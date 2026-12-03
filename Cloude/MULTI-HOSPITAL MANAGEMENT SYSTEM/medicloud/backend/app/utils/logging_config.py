import logging
import sys


class SensitiveDataFilter(logging.Filter):
    """Ensure passwords, OTPs, and reset tokens never appear in logs."""

    SENSITIVE_KEYS = ("password", "otp", "reset_token", "mail_password", "secret_key")

    def filter(self, record: logging.LogRecord) -> bool:
        msg = str(record.getMessage()).lower()
        for key in self.SENSITIVE_KEYS:
            if f"{key}=" in msg or f'"{key}":' in msg:
                record.msg = "[REDACTED_SENSITIVE_LOG_MESSAGE]"
                record.args = ()
                break
        return True


def configure_logging(app) -> None:
    log_level_name = app.config.get("LOG_LEVEL", "INFO")
    level = getattr(logging, log_level_name, logging.INFO)

    handler = logging.StreamHandler(sys.stdout)
    handler.setLevel(level)
    handler.setFormatter(
        logging.Formatter("[%(asctime)s] %(levelname)s in %(module)s: %(message)s")
    )
    handler.addFilter(SensitiveDataFilter())

    app.logger.handlers.clear()
    app.logger.addHandler(handler)
    app.logger.setLevel(level)
