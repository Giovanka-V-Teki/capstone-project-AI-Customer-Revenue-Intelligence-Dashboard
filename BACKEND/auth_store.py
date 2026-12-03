"""Local account storage kept separate from the read-only analytics database."""

from contextlib import contextmanager
from dataclasses import dataclass
from datetime import datetime, timezone
import sqlite3
import uuid
from collections.abc import Iterator

from config import AUTH_DB_PATH

ROLES = frozenset({"marketing", "crm", "sales", "product"})


@dataclass(frozen=True)
class AuthUser:
    user_id: str
    email: str
    role: str
    password_hash: str
    is_active: bool
    token_version: int
    is_demo: bool = False


@contextmanager
def _connection() -> Iterator[sqlite3.Connection]:
    AUTH_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(str(AUTH_DB_PATH), timeout=10)
    connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def initialize_auth_store() -> None:
    with _connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS auth_users (
                user_id TEXT PRIMARY KEY,
                email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                role TEXT NOT NULL CHECK (role IN ('marketing', 'crm', 'sales', 'product')),
                password_hash TEXT NOT NULL,
                is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
                token_version INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS auth_demo_sessions (
                session_id TEXT PRIMARY KEY,
                email TEXT NOT NULL,
                role TEXT NOT NULL CHECK (role IN ('marketing', 'crm', 'sales', 'product')),
                token_version INTEGER NOT NULL DEFAULT 0,
                expires_at TEXT NOT NULL
            )
            """
        )


def _to_user(row: sqlite3.Row | None) -> AuthUser | None:
    if row is None:
        return None
    return AuthUser(
        user_id=row["user_id"],
        email=row["email"],
        role=row["role"],
        password_hash=row["password_hash"],
        is_active=bool(row["is_active"]),
        token_version=row["token_version"],
    )


def get_user_by_email(email: str) -> AuthUser | None:
    initialize_auth_store()
    with _connection() as connection:
        row = connection.execute(
            "SELECT user_id, email, role, password_hash, is_active, token_version "
            "FROM auth_users WHERE email = ?",
            (email.strip().casefold(),),
        ).fetchone()
    return _to_user(row)


def get_user_by_id(user_id: str) -> AuthUser | None:
    initialize_auth_store()
    with _connection() as connection:
        row = connection.execute(
            "SELECT user_id, email, role, password_hash, is_active, token_version "
            "FROM auth_users WHERE user_id = ?",
            (user_id,),
        ).fetchone()
    return _to_user(row)


def create_demo_session(email: str, role: str, expires_at: datetime) -> AuthUser:
    normalized_email = email.strip()
    if role not in ROLES:
        raise ValueError("Role must be marketing, crm, sales, or product.")
    if not normalized_email:
        raise ValueError("Email is required.")

    initialize_auth_store()
    session_id = str(uuid.uuid4())
    expires_at_text = expires_at.astimezone(timezone.utc).isoformat()
    now_text = datetime.now(timezone.utc).isoformat()
    with _connection() as connection:
        connection.execute(
            "DELETE FROM auth_demo_sessions WHERE expires_at <= ?",
            (now_text,),
        )
        connection.execute(
            "INSERT INTO auth_demo_sessions (session_id, email, role, expires_at) "
            "VALUES (?, ?, ?, ?)",
            (session_id, normalized_email, role, expires_at_text),
        )
    return AuthUser(
        user_id=session_id,
        email=normalized_email,
        role=role,
        password_hash="",
        is_active=True,
        token_version=0,
        is_demo=True,
    )


def get_demo_user_by_id(session_id: str) -> AuthUser | None:
    initialize_auth_store()
    with _connection() as connection:
        row = connection.execute(
            "SELECT session_id, email, role, token_version, expires_at "
            "FROM auth_demo_sessions WHERE session_id = ? AND expires_at > ?",
            (session_id, datetime.now(timezone.utc).isoformat()),
        ).fetchone()
    if row is None:
        return None
    return AuthUser(
        user_id=row["session_id"],
        email=row["email"],
        role=row["role"],
        password_hash="",
        is_active=True,
        token_version=row["token_version"],
        is_demo=True,
    )


def update_demo_session_role(session_id: str, role: str) -> AuthUser | None:
    if role not in ROLES:
        raise ValueError("Role must be marketing, crm, sales, or product.")

    initialize_auth_store()
    with _connection() as connection:
        result = connection.execute(
            "UPDATE auth_demo_sessions SET role = ?, token_version = token_version + 1 "
            "WHERE session_id = ? AND expires_at > ?",
            (role, session_id, datetime.now(timezone.utc).isoformat()),
        )
    if result.rowcount != 1:
        return None
    return get_demo_user_by_id(session_id)


def create_user(email: str, role: str, password_hash: str) -> AuthUser:
    normalized_email = email.strip().casefold()
    if role not in ROLES:
        raise ValueError("Role must be marketing, crm, sales, or product.")
    if not normalized_email or not password_hash:
        raise ValueError("Email and password hash are required.")

    initialize_auth_store()
    user_id = str(uuid.uuid4())
    with _connection() as connection:
        connection.execute(
            "INSERT INTO auth_users (user_id, email, role, password_hash) "
            "VALUES (?, ?, ?, ?)",
            (user_id, normalized_email, role, password_hash),
        )
    user = get_user_by_id(user_id)
    if user is None:
        raise RuntimeError("The newly created account could not be loaded.")
    return user


def create_users(accounts: list[tuple[str, str, str]]) -> list[AuthUser]:
    if not accounts:
        return []

    normalized_accounts = []
    for email, role, password_hash in accounts:
        normalized_email = email.strip().casefold()
        if role not in ROLES:
            raise ValueError("Role must be marketing, crm, sales, or product.")
        if not normalized_email or not password_hash:
            raise ValueError("Email and password hash are required.")
        normalized_accounts.append((normalized_email, role, password_hash))

    emails = [email for email, _, _ in normalized_accounts]
    if len(set(emails)) != len(emails):
        raise ValueError("Account emails must be unique.")

    initialize_auth_store()
    user_ids = [str(uuid.uuid4()) for _ in normalized_accounts]
    with _connection() as connection:
        connection.executemany(
            "INSERT INTO auth_users (user_id, email, role, password_hash) "
            "VALUES (?, ?, ?, ?)",
            [
                (user_id, email, role, password_hash)
                for user_id, (email, role, password_hash) in zip(
                    user_ids, normalized_accounts
                )
            ],
        )

    users = [get_user_by_id(user_id) for user_id in user_ids]
    if any(user is None for user in users):
        raise RuntimeError("One or more newly created accounts could not be loaded.")
    return [user for user in users if user is not None]


def increment_token_version(user_id: str) -> bool:
    initialize_auth_store()
    with _connection() as connection:
        result = connection.execute(
            "UPDATE auth_users SET token_version = token_version + 1 "
            "WHERE user_id = ? AND is_active = 1",
            (user_id,),
        )
        if result.rowcount == 1:
            return True
        demo_result = connection.execute(
            "UPDATE auth_demo_sessions SET token_version = token_version + 1 "
            "WHERE session_id = ? AND expires_at > ?",
            (user_id, datetime.now(timezone.utc).isoformat()),
        )
    return demo_result.rowcount == 1


def set_user_role(user_id: str, role: str) -> bool:
    if role not in ROLES:
        raise ValueError("Role must be marketing, crm, sales, or product.")
    initialize_auth_store()
    with _connection() as connection:
        result = connection.execute(
            "UPDATE auth_users SET role = ?, token_version = token_version + 1 "
            "WHERE user_id = ?",
            (role, user_id),
        )
    return result.rowcount == 1


def set_user_active(user_id: str, is_active: bool) -> bool:
    initialize_auth_store()
    with _connection() as connection:
        result = connection.execute(
            "UPDATE auth_users SET is_active = ?, "
            "token_version = token_version + 1 WHERE user_id = ?",
            (int(is_active), user_id),
        )
    return result.rowcount == 1
