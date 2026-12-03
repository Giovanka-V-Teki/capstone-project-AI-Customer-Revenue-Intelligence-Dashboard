"""Sales dashboard endpoints."""

from typing import Any

from fastapi import APIRouter, Depends, Query

from auth_service import require_roles
from routers.common import ApiEnvelope, DateRange, validated_date_range
from services import sales_service

router = APIRouter(
    prefix="/api/sales",
    tags=["Sales"],
    dependencies=[
        Depends(require_roles("sales", allow_demo_dashboard_access=True))
    ],
)


@router.get("/overview", response_model=ApiEnvelope)
def overview() -> dict[str, Any]:
    return sales_service.get_overview()


@router.get("/revenue-trend", response_model=ApiEnvelope)
def revenue_trend(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return sales_service.get_revenue_trend(dates)


@router.get("/branches", response_model=ApiEnvelope)
def branches(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return sales_service.get_branches(dates)


@router.get("/products", response_model=ApiEnvelope)
def products(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return sales_service.get_products(dates)


@router.get("/transactions", response_model=ApiEnvelope)
def transactions(
    dates: DateRange = Depends(validated_date_range),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> dict[str, Any]:
    return sales_service.get_transactions(dates, limit=limit, offset=offset)
