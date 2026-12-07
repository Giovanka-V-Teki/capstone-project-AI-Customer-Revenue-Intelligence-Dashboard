"""Vercel entrypoint: serves the group's FastAPI app (BACKEND/main.py) unchanged."""

import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "BACKEND"))

# Vercel's filesystem is read-only except /tmp, so the account store lives there
# and is seeded on cold start from VTEKI_SEED_USERS (JSON list of
# {"email", "role", "password_hash"}), kept as a sensitive Vercel env var.
# ponytail: per-instance store; logout/role changes don't sync across instances
# and reset on cold start. Use a hosted DB (Postgres/Turso) if that matters.
os.environ.setdefault("DATABASE_PATH", str(ROOT / "hasil.duckdb"))
os.environ.setdefault("VTEKI_AUTH_DB_PATH", "/tmp/auth_users.sqlite3")

from auth_store import create_users, get_user_by_email, initialize_auth_store  # noqa: E402

initialize_auth_store()
_seed = json.loads(os.getenv("VTEKI_SEED_USERS", "[]"))
_missing = [u for u in _seed if get_user_by_email(u["email"]) is None]
if _missing:
    create_users([(u["email"], u["role"], u["password_hash"]) for u in _missing])

from main import app  # noqa: E402,F401
