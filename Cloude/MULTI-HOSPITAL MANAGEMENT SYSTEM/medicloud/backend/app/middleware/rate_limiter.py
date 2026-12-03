import threading
import time
from collections import defaultdict, deque
from functools import wraps

from flask import current_app, jsonify, request

_rate_lock = threading.Lock()
_request_buckets: dict[str, deque] = defaultdict(deque)


def clear_rate_limits() -> None:
    """Clear in-memory rate-limit buckets (used in test fixtures)."""
    with _rate_lock:
        _request_buckets.clear()


def rate_limit(max_requests: int = 10, window_seconds: int = 60, key_prefix: str = "auth"):
    """Sliding-window rate limiter keyed by client IP and endpoint prefix."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            if not current_app.config.get("RATELIMIT_ENABLED", True):
                return fn(*args, **kwargs)

            client_ip = request.headers.get("X-Forwarded-For", request.remote_addr or "unknown")
            client_ip = client_ip.split(",")[0].strip()
            bucket_key = f"{key_prefix}:{client_ip}"
            now = time.monotonic()
            cutoff = now - window_seconds

            with _rate_lock:
                bucket = _request_buckets[bucket_key]
                while bucket and bucket[0] < cutoff:
                    bucket.popleft()
                if len(bucket) >= max_requests:
                    return jsonify(
                        {
                            "success": False,
                            "message": "Too many requests. Please wait a moment and try again.",
                        }
                    ), 429
                bucket.append(now)

            return fn(*args, **kwargs)

        return wrapper

    return decorator
