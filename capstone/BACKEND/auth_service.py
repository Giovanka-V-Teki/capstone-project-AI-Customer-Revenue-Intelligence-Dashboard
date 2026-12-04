"""Password verification, short-lived JWTs, and role authorization."""

from datetime import datetime, timedelta, timezone
import secrets
from typing import Any, Callable

from argon2 import PasswordHasher, exceptions as argon2_exceptions
import jwt
from fastapi import Cookie, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from auth_store import (
    ROLES,
    AuthUser,
    create_demo_session,
    get_demo_user_by_id,
    get_user_by_email,
    get_user_by_id,
)
from config import (
    AUTH_COOKIE_NAME,
    AUTH_TOKEN_AUDIENCE,
    AUTH_TOKEN_ISSUER,
    AUTH_TOKEN_TTL_SECONDS,
    CORS_ORIGINS,
    DEMO_LOGIN_ENABLED,
    get_auth_secret,
)

DEMO_DASHBOARD_ROLES = frozenset({"marketing", "crm", "sales", "product"})
_password_hasher = PasswordHasher()
_dummy_password_hash = _password_hasher.hash(secrets.token_urlsafe(32))
_bearer_scheme = HTTPBearer(auto_error=False)


def require_trusted_origin(request: Request) -> None:
    origin = request.headers.get("origin", "").rstrip("/")
    if not origin or origin not in CORS_ORIGINS:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This request origin is not allowed.",
        )


def hash_password(password: str) -> str:
    return _password_hasher.hash(password)


def authenticate(email: str, password: str) -> AuthUser:
    user = get_user_by_email(email)
    password_hash = user.password_hash if user else _dummy_password_hash
    try:
        password_matches = _password_hasher.verify(password_hash, password)
    except (
        argon2_exceptions.InvalidHashError,
        argon2_exceptions.VerifyMismatchError,
        argon2_exceptions.VerificationError,
    ):
        password_matches = False

    if user is None or not user.is_active or not password_matches:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def create_access_token(
    user: AuthUser,
    *,
    expires_delta: timedelta | None = None,
) -> tuple[str, datetime]:
    now = datetime.now(timezone.utc)
    expires_at = now + (
        expires_delta
        if expires_delta is not None
        else timedelta(seconds=AUTH_TOKEN_TTL_SECONDS)
    )
    claims = {
        "sub": user.user_id,
        "jti": secrets.token_urlsafe(16),
        "iat": now,
        "exp": expires_at,
        "iss": AUTH_TOKEN_ISSUER,
        "aud": AUTH_TOKEN_AUDIENCE,
        "ver": user.token_version,
        "demo": user.is_demo,
    }
    token = jwt.encode(claims, get_auth_secret(), algorithm="HS256")
    return token, expires_at


def create_demo_access_token(email: str, role: str) -> tuple[AuthUser, str, datetime]:
    if not DEMO_LOGIN_ENABLED:
        raise RuntimeError("Demo login is disabled.")
    if role not in ROLES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="The selected department is invalid.",
        )
    expires_delta = timedelta(seconds=AUTH_TOKEN_TTL_SECONDS)
    expires_at = datetime.now(timezone.utc) + expires_delta
    user = create_demo_session(email, role, expires_at)
    token, token_expires_at = create_access_token(user, expires_delta=expires_delta)
    return user, token, token_expires_at


def _unauthorized() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication is required or the session is no longer valid.",
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    token_cookie: str | None = Cookie(default=None, alias=AUTH_COOKIE_NAME),
) -> AuthUser:
    if credentials is not None and credentials.scheme.casefold() != "bearer":
        raise _unauthorized()
    if (
        credentials is not None
        and token_cookie is not None
        and credentials.credentials != token_cookie
    ):
        raise _unauthorized()
    token = credentials.credentials if credentials is not None else token_cookie
    if token is None:
        raise _unauthorized()

    try:
        claims: dict[str, Any] = jwt.decode(
            token,
            get_auth_secret(),
            algorithms=["HS256"],
            issuer=AUTH_TOKEN_ISSUER,
            audience=AUTH_TOKEN_AUDIENCE,
            options={
                "require": ["aud", "exp", "iat", "iss", "jti", "sub", "ver"]
            },
        )
    except jwt.InvalidTokenError:
        raise _unauthorized() from None

    user_id = claims.get("sub")
    token_version = claims.get("ver")
    is_demo = claims.get("demo", False)
    if (
        not isinstance(user_id, str)
        or not isinstance(token_version, int)
        or not isinstance(is_demo, bool)
    ):
        raise _unauthorized()

    if is_demo:
        if not DEMO_LOGIN_ENABLED:
            raise _unauthorized()
        user = get_demo_user_by_id(user_id)
    else:
        user = get_user_by_id(user_id)
    if (
        user is None
        or not user.is_active
        or user.is_demo != is_demo
        or user.token_version != token_version
    ):
        raise _unauthorized()
    return user


def require_roles(
    *allowed_roles: str,
    allow_demo_dashboard_access: bool = False,
    demo_allowed_roles: tuple[str, ...] | None = None,
) -> Callable[..., AuthUser]:
    allowed = frozenset(allowed_roles)
    demo_allowed = (
        allowed
        if demo_allowed_roles is None
        else frozenset(demo_allowed_roles)
    )
    if not demo_allowed.issubset(allowed):
        raise ValueError("Demo roles must be included in the allowed roles.")

    def authorize(user: AuthUser = Depends(get_current_user)) -> AuthUser:
        if user.is_demo:
            demo_dashboard_access = (
                allow_demo_dashboard_access
                and DEMO_LOGIN_ENABLED
                and demo_allowed.issubset(DEMO_DASHBOARD_ROLES)
                and user.role in demo_allowed
            )
            if not demo_dashboard_access:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="This demo session does not have permission to access this resource.",
                )
            return user

        if user.role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This account does not have permission to access this resource.",
            )
        return user

    return authorize
