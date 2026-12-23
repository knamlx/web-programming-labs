import os
import secrets
from dotenv import load_dotenv
from werkzeug.security import generate_password_hash
from app.db import ROOT, connect, local_cluster


def initialize():
    with connect() as db:
        db.execute((ROOT / "sql/schema.sql").read_text(encoding="utf-8"))
        if os.getenv("DEMO_MODE") == "1":
            added = db.execute(
                """INSERT INTO users(full_name,email,password_hash)
                   VALUES ('Анна Смирнова','demo@example.test',%s)
                   ON CONFLICT (email) DO NOTHING RETURNING id""",
                (generate_password_hash(secrets.token_urlsafe()),)).fetchone()
            if added:
                db.execute((ROOT / "sql/seed.sql").read_text(encoding="utf-8"))


if __name__ == "__main__":
    load_dotenv(ROOT / ".env")
    local_cluster()
    initialize()
    print("Таблицы PostgreSQL готовы.")
