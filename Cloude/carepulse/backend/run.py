import os

os.environ["DISABLE_SQLALCHEMY_CEXT"] = "1"

from app import create_app, db
from app.models.doctor import Doctor
from app.models.user import User

app = create_app()


def seed_initial_data():
    """Seed initial admin and doctors if not already present."""
    with app.app_context():
        db.create_all()

        # Seed Admin user if not exists
        admin = User.query.filter_by(email="admin@hospital.com").first()
        if not admin:
            admin = User(
                full_name="Hospital Administrator",
                email="admin@hospital.com",
                mobile="+919999900000",
                role="admin",
                gender="Other",
                age=40,
                address="Apollo Health City, Sector 4, Bangalore",
            )
            admin.set_password(os.getenv("INITIAL_ADMIN_PASSWORD", "Admin@123"))
            db.session.add(admin)
            app.logger.info("Seeded default admin account.")

        # Seed Doctors if table is empty
        if Doctor.query.count() == 0:
            initial_doctors = [
                Doctor(
                    doctor_name="Dr. Rajesh Sharma",
                    specialization="Cardiology",
                    qualification="MBBS, MD, DM (Cardiology)",
                    experience=14,
                    available_days="Mon, Wed, Fri",
                    consultation_fee=800.0,
                    status="active",
                ),
                Doctor(
                    doctor_name="Dr. Priya Nair",
                    specialization="Neurology",
                    qualification="MBBS, MD, DM (Neurology)",
                    experience=11,
                    available_days="Tue, Thu, Sat",
                    consultation_fee=1000.0,
                    status="active",
                ),
                Doctor(
                    doctor_name="Dr. Arvind Kumar",
                    specialization="Orthopedics",
                    qualification="MBBS, MS (Orthopedics), M.Ch",
                    experience=16,
                    available_days="Mon, Tue, Thu",
                    consultation_fee=750.0,
                    status="active",
                ),
                Doctor(
                    doctor_name="Dr. Ananya Sen",
                    specialization="Pediatrics",
                    qualification="MBBS, DCH, MD (Pediatrics)",
                    experience=9,
                    available_days="Mon, Wed, Sat",
                    consultation_fee=600.0,
                    status="active",
                ),
                Doctor(
                    doctor_name="Dr. Vikram Mehra",
                    specialization="Dermatology",
                    qualification="MBBS, MD (Dermatology & Venereology)",
                    experience=12,
                    available_days="Tue, Fri, Sat",
                    consultation_fee=700.0,
                    status="active",
                ),
                Doctor(
                    doctor_name="Dr. Sunita Patel",
                    specialization="General Medicine",
                    qualification="MBBS, MD (Internal Medicine)",
                    experience=15,
                    available_days="Mon, Tue, Wed, Thu, Fri",
                    consultation_fee=500.0,
                    status="active",
                ),
            ]
            db.session.bulk_save_objects(initial_doctors)
            app.logger.info("Seeded %d specialized doctors.", len(initial_doctors))

        db.session.commit()


@app.cli.command("seed-db")
def seed_db_command():
    """CLI command: flask --app run.py seed-db"""
    seed_initial_data()
    print("Database seeding completed.")


if __name__ == "__main__":
    seed_initial_data()
    port = int(os.getenv("PORT", 5000))
    debug_mode = os.getenv("FLASK_ENV", "development").lower() != "production"
    app.run(host="127.0.0.1", port=port, debug=debug_mode)
