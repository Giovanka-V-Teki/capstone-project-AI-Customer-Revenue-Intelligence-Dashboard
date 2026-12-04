"""Authentication and account-role endpoints."""

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response, status

from auth_service import (
    authenticate,
    create_access_token,
    create_demo_access_token,
    get_current_user,
    require_trusted_origin,
)
from auth_store import (
    AuthUser,
    increment_token_version,
    update_demo_session_role,
)
from config import (
    AUTH_COOKIE_NAME,
    AUTH_COOKIE_SAMESITE,
    AUTH_COOKIE_SECURE,
    AUTH_TOKEN_TTL_SECONDS,
    DEMO_LOGIN_ENABLED,
)
from routers.common import ApiEnvelope
from schemas.auth import LoginRequest, RoleSwitchRequest

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _user_payload(user: AuthUser) -> dict[str, Any]:
    dashboard_roles = (
        ["marketing", "crm", "sales", "product"]
        if user.is_demo and DEMO_LOGIN_ENABLED
        else [user.role]
    )
    return {
        "email": user.email,
        "role": user.role,
        "dashboard_roles": dashboard_roles,
        "is_demo": user.is_demo,
    }


def _set_auth_cookie(
    response: Response,
    access_token: str,
    expires_at: datetime,
) -> int:
    expires_in = min(
        AUTH_TOKEN_TTL_SECONDS,
        max(0, int((expires_at - datetime.now(timezone.utc)).total_seconds())),
    )
    response.set_cookie(
        key=AUTH_COOKIE_NAME,
        value=access_token,
        max_age=expires_in,
        httponly=True,
        secure=AUTH_COOKIE_SECURE,
        samesite=AUTH_COOKIE_SAMESITE,
        path="/api",
    )
    return expires_in


@router.post(
    "/login",
    response_model=ApiEnvelope,
    dependencies=[Depends(require_trusted_origin)],
)
def login(request: LoginRequest, response: Response) -> dict[str, Any]:
    user = authenticate(request.email, request.password.get_secret_value())
    if request.requested_role is not None and request.requested_role != user.role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The selected department is not authorized for this account.",
        )
    access_token, expires_at = create_access_token(user)
    expires_in = _set_auth_cookie(response, access_token, expires_at)
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"
    return {
        "success": True,
        "data": {
            "token_type": "bearer",
            "expires_in": expires_in,
            "user": _user_payload(user),
        },
        "message": "Authentication successful.",
        "status": "OK",
    }


@router.post(
    "/demo-login",
    response_model=ApiEnvelope,
    dependencies=[Depends(require_trusted_origin)],
)
def demo_login(request: RoleSwitchRequest, response: Response) -> dict[str, Any]:
    if not DEMO_LOGIN_ENABLED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo login is available only in local development.",
        )
    user, access_token, expires_at = create_demo_access_token(
        f"local-demo-{request.role}@vteki.local",
        request.role,
    )
    expires_in = _set_auth_cookie(response, access_token, expires_at)
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"
    return {
        "success": True,
        "data": {
            "token_type": "bearer",
            "expires_in": expires_in,
            "user": _user_payload(user),
        },
        "message": "Demo authentication successful.",
        "status": "OK",
    }


@router.get("/me", response_model=ApiEnvelope)
def me(
    response: Response,
    user: AuthUser = Depends(get_current_user),
) -> dict[str, Any]:
    response.headers["Cache-Control"] = "no-store"
    return {
        "success": True,
        "data": {"user": _user_payload(user)},
        "message": "Authenticated account.",
        "status": "OK",
    }


@router.post(
    "/logout",
    response_model=ApiEnvelope,
    dependencies=[Depends(require_trusted_origin)],
)
def logout(
    response: Response,
    user: AuthUser = Depends(get_current_user),
) -> dict[str, Any]:
    if not increment_token_version(user.user_id):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="The session is no longer valid.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    response.delete_cookie(
        key=AUTH_COOKIE_NAME,
        httponly=True,
        secure=AUTH_COOKIE_SECURE,
        samesite=AUTH_COOKIE_SAMESITE,
        path="/api",
    )
    response.headers["Cache-Control"] = "no-store"
    return {
        "success": True,
        "data": None,
        "message": "Session invalidated.",
        "status": "OK",
    }


@router.post(
    "/switch-role",
    response_model=ApiEnvelope,
    dependencies=[Depends(require_trusted_origin)],
)
def switch_role(
    request: RoleSwitchRequest,
    response: Response,
    user: AuthUser = Depends(get_current_user),
) -> dict[str, Any]:
    if user.is_demo:
        updated_user = update_demo_session_role(user.user_id, request.role)
        if updated_user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="The demo session is no longer valid.",
                headers={"WWW-Authenticate": "Bearer"},
            )
        access_token, expires_at = create_access_token(updated_user)
        expires_in = _set_auth_cookie(response, access_token, expires_at)
        response.headers["Cache-Control"] = "no-store"
        response.headers["Pragma"] = "no-cache"
        return {
            "success": True,
            "data": {
                "user": _user_payload(updated_user),
                "expires_in": expires_in,
            },
            "message": "Demo dashboard role changed.",
            "status": "OK",
        }

    if request.role != user.role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role changes require an operator to update the registered account.",
        )
    response.headers["Cache-Control"] = "no-store"
    return {
        "success": True,
        "data": {"user": _user_payload(user)},
        "message": "The account role is unchanged.",
        "status": "OK",
    }
