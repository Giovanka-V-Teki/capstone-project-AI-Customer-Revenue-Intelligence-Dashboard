"""Shared read-only operational monitoring endpoints."""

from typing import Any

from fastapi import APIRouter, Depends

from auth_service import require_roles
from routers.common import ApiEnvelope
from services import operations_service

OPERATIONS_READ_ROLES = ("marketing", "crm", "sales", "product")
OPERATIONS_READ_ACCESS = require_roles(
    *OPERATIONS_READ_ROLES,
    allow_demo_dashboard_access=True,
    demo_allowed_roles=OPERATIONS_READ_ROLES,
)

router = APIRouter(prefix="/api/operations", tags=["Operations"])


@router.get(
    "/overview",
    response_model=ApiEnvelope,
    dependencies=[Depends(OPERATIONS_READ_ACCESS)],
)
def overview() -> dict[str, Any]:
    return operations_service.get_overview()
