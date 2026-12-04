"""Marketing dashboard endpoints."""

from typing import Any

from fastapi import APIRouter, Depends, Query

from auth_service import require_roles
from routers.common import ApiEnvelope, DateRange, validated_date_range
from services import marketing_service, product_service

router = APIRouter(
    prefix="/api/marketing",
    tags=["Marketing"],
    dependencies=[
        Depends(require_roles("marketing", allow_demo_dashboard_access=True))
    ],
)


@router.get("/overview", response_model=ApiEnvelope)
def overview(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return marketing_service.get_overview(dates)


@router.get("/campaigns", response_model=ApiEnvelope)
def campaigns(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return marketing_service.get_campaigns(dates)


@router.get("/branch-intelligence", response_model=ApiEnvelope)
def branch_intelligence() -> dict[str, Any]:
    return marketing_service.get_branch_intelligence()


@router.get("/campaign-history", response_model=ApiEnvelope)
def campaign_history(
    dates: DateRange = Depends(validated_date_range),
    search: str | None = Query(default=None, max_length=100),
    campaign_type: str | None = Query(default=None, max_length=100),
    channel: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=10, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> dict[str, Any]:
    return marketing_service.get_campaign_history(
        dates,
        search=search,
        campaign_type=campaign_type,
        channel=channel,
        limit=limit,
        offset=offset,
    )


@router.get("/channel-performance", response_model=ApiEnvelope)
def channel_performance(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return marketing_service.get_channel_performance(dates)


@router.get("/digital-interactions", response_model=ApiEnvelope)
def digital_interactions(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return marketing_service.get_digital_interactions(dates)


@router.get("/campaign-trend", response_model=ApiEnvelope)
def campaign_trend(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return marketing_service.get_campaign_trend(dates)


@router.get("/campaign-revenue", response_model=ApiEnvelope)
def campaign_revenue(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return marketing_service.get_campaign_revenue(dates)


@router.get("/audience-segments", response_model=ApiEnvelope)
def audience_segments(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return marketing_service.get_audience_segments(dates)


@router.get("/audience-analytics", response_model=ApiEnvelope)
def audience_analytics(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return marketing_service.get_audience_analytics(dates)


@router.get("/product-affinity", response_model=ApiEnvelope)
def product_affinity(
    dates: DateRange = Depends(validated_date_range),
    limit: int = Query(default=10, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> dict[str, Any]:
    return product_service.get_affinity(dates, limit=limit, offset=offset)
