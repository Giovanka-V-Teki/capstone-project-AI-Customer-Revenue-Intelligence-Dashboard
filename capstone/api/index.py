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

# Large queries spill to disk; DuckDB's default spill dir sits next to the
# read-only database file, so point it at /tmp for every connection.
import duckdb  # noqa: E402

_duckdb_connect = duckdb.connect


def _connect_with_tmp(*args, **kwargs):
    config = {"temp_directory": "/tmp/duckdb_tmp", **(kwargs.pop("config", None) or {})}
    return _duckdb_connect(*args, config=config, **kwargs)


duckdb.connect = _connect_with_tmp

import sqlite3  # noqa: E402
import uuid  # noqa: E402

from auth_store import create_users, get_user_by_email, initialize_auth_store  # noqa: E402

initialize_auth_store()
_seed = json.loads(os.getenv("VTEKI_SEED_USERS", "[]"))
_missing = [u for u in _seed if get_user_by_email(u["email"]) is None]
if _missing:
    create_users([(u["email"], u["role"], u["password_hash"]) for u in _missing])
    # Every instance seeds its own store; pin user_id to the email so a token
    # minted on one instance is accepted by the others.
    with sqlite3.connect(os.environ["VTEKI_AUTH_DB_PATH"]) as _db:
        for u in _missing:
            _db.execute(
                "UPDATE auth_users SET user_id = ? WHERE email = ?",
                (str(uuid.uuid5(uuid.NAMESPACE_URL, u["email"].casefold())), u["email"]),
            )

# Token-version bumps (logout, role change) would only land in this instance's
# /tmp store and make tokens fail on the others, so logout here just clears the
# cookie. Must be patched before routers.auth imports the name.
# ponytail: a logged-out token stays valid until its TTL (15 min); move the
# auth store to a shared DB to restore server-side revocation.
import auth_store  # noqa: E402

auth_store.increment_token_version = (
    lambda user_id: auth_store.get_user_by_id(user_id) is not None
)

from main import app  # noqa: E402,F401
