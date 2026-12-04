"""Sales dashboard endpoints."""

from typing import Any

from fastapi import APIRouter, Depends, Query

from auth_service import require_roles
from routers.common import ApiEnvelope, DateRange, validated_date_range
from services import product_service, sales_service

router = APIRouter(
    prefix="/api/sales",
    tags=["Sales"],
    dependencies=[
        Depends(require_roles("sales", allow_demo_dashboard_access=True))
    ],
)


@router.get("/overview", response_model=ApiEnvelope)
def overview(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return sales_service.get_overview(dates)


@router.get("/summary", response_model=ApiEnvelope)
def summary(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return sales_service.get_summary(dates)


@router.get("/opportunities", response_model=ApiEnvelope)
def opportunities(
    membership_tier: str | None = Query(default=None, max_length=100),
    branch_id: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> dict[str, Any]:
    return sales_service.get_opportunities(
        membership_tier=membership_tier,
        branch_id=branch_id,
        limit=limit,
        offset=offset,
    )


@router.get("/next-best-offer", response_model=ApiEnvelope)
def next_best_offer(
    customer_id: str | None = Query(default=None, max_length=100),
) -> dict[str, Any]:
    return sales_service.get_next_best_offer(customer_id)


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


@router.get("/customer-distribution-by-branch", response_model=ApiEnvelope)
def customer_distribution_by_branch(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return sales_service.get_customer_distribution_by_branch(dates)


@router.get("/products", response_model=ApiEnvelope)
def products(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return sales_service.get_products(dates)


@router.get("/product-branches", response_model=ApiEnvelope)
def product_branches(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return product_service.get_branch_performance(dates)


@router.get("/product-affinity", response_model=ApiEnvelope)
def product_affinity(
    dates: DateRange = Depends(validated_date_range),
    branch_id: str | None = Query(default=None, max_length=100),
    product_id: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> dict[str, Any]:
    return product_service.get_affinity(
        dates,
        branch_id=branch_id,
        product_id=product_id,
        limit=limit,
        offset=offset,
    )


@router.get("/transactions", response_model=ApiEnvelope)
def transactions(
    dates: DateRange = Depends(validated_date_range),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> dict[str, Any]:
    return sales_service.get_transactions(dates, limit=limit, offset=offset)
