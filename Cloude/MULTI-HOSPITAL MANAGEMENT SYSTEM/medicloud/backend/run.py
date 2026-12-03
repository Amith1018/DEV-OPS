import os
import click
from app import create_app
from app.extensions import db
from app.models import User
from app.services.email_service import dispatch_email
from app.services.seed_service import bootstrap_super_admin_from_env, ensure_default_platform_settings

app = create_app()


@app.cli.command("init-platform")
def init_platform_command():
    """Initialize default platform settings and optional env-configured Super Admin."""
    with app.app_context():
        db.create_all()
        ensure_default_platform_settings()
        admin = bootstrap_super_admin_from_env()
        if admin:
            print(f"Bootstrapped Super Admin: {admin.email}")
        print("MediCloud platform initialization completed.")


@app.cli.command("create-superadmin")
@click.option("--email", prompt=True, help="Super Admin email address")
@click.option("--name", default="MediCloud Super Admin", prompt="Full name", help="Super Admin full name")
@click.option("--mobile", default="+919000000000", prompt="Mobile number", help="Super Admin mobile")
@click.option("--password", prompt=True, hide_input=True, confirmation_prompt=True, help="Super Admin password")
def create_superadmin_command(email: str, name: str, mobile: str, password: str):
    """Create a Super Admin user safely via CLI without hardcoding credentials."""
    normalized_email = email.strip().lower()
    with app.app_context():
        db.create_all()
        ensure_default_platform_settings()
        if User.query.filter_by(email=normalized_email).first():
            raise click.ClickException(f"User with email {normalized_email} already exists.")
        user = User(
            full_name=name.strip(),
            email=normalized_email,
            mobile=mobile.strip(),
            role="super_admin",
            status="active",
            is_verified=True,
        )
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
        click.echo(f"Created Super Admin account: {user.email}")


@app.cli.command("test-smtp")
@click.option("--to", "recipient", prompt="Recipient email", help="Email address to send test email to")
def test_smtp_command(recipient: str):
    """Verify active email delivery path (Direct Gmail SMTP or AWS Lambda SMTP)."""
    with app.app_context():
        mode = (
            f"AWS Lambda ({app.config.get('LAMBDA_EMAIL_FUNCTION_NAME')})"
            if app.config.get("USE_LAMBDA_EMAIL")
            else f"Direct SMTP ({app.config.get('MAIL_SERVER')}:{app.config.get('MAIL_PORT')})"
        )
        click.echo(f"Testing email delivery via: {mode}")
        ok, msg = dispatch_email(
            email_type="welcome",
            to_email=recipient.strip(),
            data={
                "user_name": "MediCloud Admin",
                "subject": "MediCloud SMTP Connectivity Check",
                "text_body": "MediCloud SMTP test email delivered successfully.",
                "html_body": "<p><strong>MediCloud</strong> SMTP test email delivered successfully.</p>",
            },
            idempotency_key=None,
            max_retries=1,
        )
        if not ok:
            raise click.ClickException(f"Email delivery failed: {msg}")
        click.echo(f"Success: {msg}")


if __name__ == "__main__":
    if app.config.get("APP_ENV") == "development" and str(
        app.config.get("SQLALCHEMY_DATABASE_URI", "")
    ).startswith("sqlite"):
        with app.app_context():
            db.create_all()
            ensure_default_platform_settings()
            bootstrap_super_admin_from_env()

    host = os.getenv("FLASK_HOST", "0.0.0.0")
    port = int(os.getenv("FLASK_PORT", 5000))
    debug = app.config.get("DEBUG", False)
    app.run(host=host, port=port, debug=debug)
