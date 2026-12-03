"""Add welcome_email_sent flag to users table

Revision ID: 0002_user_welcome_email_sent
Revises: 0001_initial_schema
Create Date: 2026-12-03
"""
from alembic import op
import sqlalchemy as sa

revision = "0002_user_welcome_email_sent"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "users",
        sa.Column(
            "welcome_email_sent",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("0"),
        ),
    )


def downgrade():
    op.drop_column("users", "welcome_email_sent")
