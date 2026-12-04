"""Executive dashboard endpoints."""

from typing import Any

from fastapi import APIRouter, Depends

from auth_service import require_roles
from routers.common import ApiEnvelope, DateRange, validated_date_range
from services import executive_service

router = APIRouter(
    prefix="/api/executive",
    tags=["Executive"],
    dependencies=[
        Depends(require_roles("sales", allow_demo_dashboard_access=True))
    ],
)


@router.get("/overview", response_model=ApiEnvelope)
def overview() -> dict[str, Any]:
    return executive_service.get_overview()


@router.get("/revenue-trend", response_model=ApiEnvelope)
def revenue_trend(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return executive_service.get_revenue_trend(dates)


@router.get("/customer-analysis", response_model=ApiEnvelope)
def customer_analysis(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return executive_service.get_customer_analysis(dates)
