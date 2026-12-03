"""Marketing dashboard endpoints."""

from typing import Any

from fastapi import APIRouter, Depends

from auth_service import require_roles
from routers.common import ApiEnvelope, DateRange, validated_date_range
from services import marketing_service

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


@router.get("/channel-performance", response_model=ApiEnvelope)
def channel_performance(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return marketing_service.get_channel_performance(dates)


@router.get("/campaign-trend", response_model=ApiEnvelope)
def campaign_trend(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return marketing_service.get_campaign_trend(dates)
