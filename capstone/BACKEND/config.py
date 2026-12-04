"""Runtime configuration for the V-TEKI API."""

import ipaddress
import os
from pathlib import Path
from urllib.parse import urlsplit

PROJECT_ROOT = Path(__file__).resolve().parent.parent
BACKEND_ROOT = PROJECT_ROOT / "BACKEND"
QUERIES_DIR = BACKEND_ROOT / "queries"
DATABASE_PATH = Path(
    os.getenv("DATABASE_PATH", str(PROJECT_ROOT / "hasil.duckdb"))
).expanduser()


def validate_database_path(database_path: Path = DATABASE_PATH) -> Path:
    """Return the configured DuckDB file path or fail without creating it."""
    resolved_path = database_path.resolve()
    if not resolved_path.is_file():
        raise FileNotFoundError(
            "DuckDB database file was not found. Place the original "
            "'hasil.duckdb' file in the project root beside START_VTEKI.bat, "
            f"or configure DATABASE_PATH explicitly. Checked: {resolved_path}"
        )
    return resolved_path

_cors_origins = os.getenv(
    "VTEKI_CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,"
    "http://localhost:5174,http://127.0.0.1:5174",
)
CORS_ORIGINS = tuple(
    origin.strip().rstrip("/")
    for origin in _cors_origins.split(",")
    if origin.strip()
)
if not CORS_ORIGINS or "*" in CORS_ORIGINS:
    raise ValueError("VTEKI_CORS_ORIGINS must contain explicit frontend origins.")

VTEKI_ENVIRONMENT = os.getenv("VTEKI_ENVIRONMENT", "production").strip().casefold()
DEMO_LOGIN_REQUESTED = os.getenv("VTEKI_DEMO_LOGIN", "false").casefold() == "true"


def _is_local_http_origin(origin: str) -> bool:
    parsed = urlsplit(origin)
    if parsed.scheme != "http" or not parsed.hostname:
        return False
    if parsed.hostname == "localhost":
        return True
    try:
        return ipaddress.ip_address(parsed.hostname).is_loopback
    except ValueError:
        return False


DEMO_LOGIN_ENABLED = (
    DEMO_LOGIN_REQUESTED
    and VTEKI_ENVIRONMENT in {"development", "demo"}
    and all(_is_local_http_origin(origin) for origin in CORS_ORIGINS)
)

_local_app_data = os.getenv("LOCALAPPDATA")
_default_auth_dir = (
    Path(_local_app_data) / "VTEKI"
    if _local_app_data
    else Path.home() / ".vteki"
)
AUTH_DB_PATH = Path(
    os.getenv("VTEKI_AUTH_DB_PATH", str(_default_auth_dir / "auth_users.sqlite3"))
).expanduser().resolve()
AUTH_TOKEN_TTL_SECONDS = int(os.getenv("VTEKI_AUTH_TOKEN_TTL_SECONDS", "900"))
AUTH_TOKEN_ISSUER = "vteki-api"
AUTH_TOKEN_AUDIENCE = "vteki-frontend"
AUTH_COOKIE_NAME = "vteki_access_token"
_default_cookie_secure = (
    VTEKI_ENVIRONMENT not in {"development", "demo"}
    or not all(_is_local_http_origin(origin) for origin in CORS_ORIGINS)
)
AUTH_COOKIE_SECURE = (
    os.getenv("VTEKI_AUTH_COOKIE_SECURE", str(_default_cookie_secure)).casefold()
    == "true"
)
AUTH_COOKIE_SAMESITE = os.getenv("VTEKI_AUTH_COOKIE_SAMESITE", "lax").casefold()


def get_auth_secret() -> str:
    secret = os.getenv("VTEKI_AUTH_SECRET", "")
    if len(secret.encode("utf-8")) < 32:
        raise RuntimeError(
            "VTEKI_AUTH_SECRET must be configured with at least 32 bytes."
        )
    return secret


def validate_auth_configuration() -> None:
    if DEMO_LOGIN_REQUESTED and not DEMO_LOGIN_ENABLED:
        raise RuntimeError(
            "VTEKI_DEMO_LOGIN=true requires VTEKI_ENVIRONMENT=development or "
            "demo and localhost-only HTTP CORS origins."
        )
    get_auth_secret()
    if not 60 <= AUTH_TOKEN_TTL_SECONDS <= 3600:
        raise RuntimeError(
            "VTEKI_AUTH_TOKEN_TTL_SECONDS must be between 60 and 3600."
        )
    if AUTH_COOKIE_SAMESITE not in {"lax", "strict", "none"}:
        raise RuntimeError(
            "VTEKI_AUTH_COOKIE_SAMESITE must be lax, strict, or none."
        )
    if AUTH_COOKIE_SAMESITE == "none" and not AUTH_COOKIE_SECURE:
        raise RuntimeError("SameSite=None cookies require Secure=true.")
