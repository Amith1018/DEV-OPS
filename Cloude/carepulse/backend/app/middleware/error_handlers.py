import logging
from flask import jsonify
from sqlalchemy.exc import SQLAlchemyError
from werkzeug.exceptions import HTTPException

logger = logging.getLogger(__name__)


def register_error_handlers(app):
    """Register global JSON error handlers that avoid leaking internal details."""

    @app.errorhandler(400)
    def handle_bad_request(err):
        return jsonify({
            "success": False,
            "message": getattr(err, "description", "Bad request.")
        }), 400

    @app.errorhandler(404)
    def handle_not_found(err):
        return jsonify({
            "success": False,
            "message": "Requested resource was not found."
        }), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(err):
        return jsonify({
            "success": False,
            "message": "HTTP method not allowed for this endpoint."
        }), 405

    @app.errorhandler(SQLAlchemyError)
    def handle_database_error(err):
        logger.exception("Database operation failed: %s", err.__class__.__name__)
        return jsonify({
            "success": False,
            "message": "A database error occurred while processing your request."
        }), 500

    @app.errorhandler(HTTPException)
    def handle_http_exception(err):
        return jsonify({
            "success": False,
            "message": err.description or "Request failed."
        }), err.code or 500

    @app.errorhandler(Exception)
    def handle_unexpected_error(err):
        logger.exception("Unhandled application exception: %s", err.__class__.__name__)
        return jsonify({
            "success": False,
            "message": "An unexpected internal server error occurred."
        }), 500
