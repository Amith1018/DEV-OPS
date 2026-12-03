from flask import jsonify
from sqlalchemy.exc import IntegrityError
from werkzeug.exceptions import HTTPException


def register_error_handlers(app) -> None:
    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({"success": False, "message": str(getattr(error, "description", "Bad request."))}), 400

    @app.errorhandler(401)
    def unauthorized(error):
        return jsonify({"success": False, "message": "Authentication required."}), 401

    @app.errorhandler(403)
    def forbidden(error):
        return jsonify({"success": False, "message": "Permission denied."}), 403

    @app.errorhandler(404)
    def not_found(error):
        return jsonify({"success": False, "message": "Requested resource was not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(error):
        return jsonify({"success": False, "message": "HTTP method not allowed."}), 405

    @app.errorhandler(IntegrityError)
    def handle_integrity_error(error):
        app.logger.warning("Database integrity error encountered.")
        return (
            jsonify(
                {
                    "success": False,
                    "message": "A record with conflicting unique data already exists or violates constraints.",
                }
            ),
            409,
        )

    @app.errorhandler(HTTPException)
    def handle_http_exception(error):
        return jsonify({"success": False, "message": error.description or error.name}), error.code

    @app.errorhandler(Exception)
    def handle_unexpected_error(error):
        app.logger.exception("Unhandled server exception")
        return jsonify({"success": False, "message": "An unexpected internal server error occurred."}), 500
