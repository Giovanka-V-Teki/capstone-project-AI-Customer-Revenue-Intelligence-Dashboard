"""Isolated test accounts and API credentials; never use developer accounts."""

import os
from pathlib import Path
import secrets
import tempfile
from datetime import timedelta
from typing import Any

_test_storage = tempfile.TemporaryDirectory(prefix="vteki-auth-tests-")
os.environ["VTEKI_AUTH_DB_PATH"] = str(Path(_test_storage.name) / "auth.sqlite3")
os.environ["VTEKI_AUTH_SECRET"] = secrets.token_urlsafe(48)
os.environ["VTEKI_AUTH_COOKIE_SECURE"] = "false"

from auth_service import create_access_token, hash_password
from auth_store import AuthUser, create_user, get_user_by_email, initialize_auth_store
from main import app

TEST_EMAILS = {
    role: f"{role}@example.com"
    for role in ("marketing", "crm", "sales", "product")
}
TEST_PASSWORDS = {
    role: secrets.token_urlsafe(24)
    for role in ("marketing", "crm", "sales", "product")
}


def ensure_test_accounts() -> None:
    initialize_auth_store()
    for role, email in TEST_EMAILS.items():
        if get_user_by_email(email) is None:
            create_user(email, role, hash_password(TEST_PASSWORDS[role]))


def user_for(role: str) -> AuthUser:
    user = get_user_by_email(TEST_EMAILS[role])
    if user is None:
        raise RuntimeError(f"The isolated {role} test account was not created.")
    return user


def token_for(
    role: str,
    *,
    expires_delta: timedelta | None = None,
) -> str:
    token, _ = create_access_token(user_for(role), expires_delta=expires_delta)
    return token


def headers_for(role: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token_for(role)}"}


def login_payload(role: str, *, requested_role: str | None = None) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "email": TEST_EMAILS[role],
        "password": TEST_PASSWORDS[role],
    }
    if requested_role is not None:
        payload["requested_role"] = requested_role
    return payload
