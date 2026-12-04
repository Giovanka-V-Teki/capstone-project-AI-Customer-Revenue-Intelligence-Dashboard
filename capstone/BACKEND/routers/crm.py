"""CRM dashboard endpoints."""

from typing import Any

from fastapi import APIRouter, Depends, Query

from auth_service import require_roles
from routers.common import ApiEnvelope, DateRange, validated_date_range
from services import crm_service, customer_360_service

router = APIRouter(prefix="/api/crm", tags=["CRM"])
CUSTOMER_READ_ROLES = ("marketing", "crm", "sales", "product")
CUSTOMER_READ_ACCESS = require_roles(
    *CUSTOMER_READ_ROLES,
    allow_demo_dashboard_access=True,
    demo_allowed_roles=CUSTOMER_READ_ROLES,
)


@router.get(
    "/overview",
    response_model=ApiEnvelope,
    dependencies=[
        Depends(require_roles("crm", allow_demo_dashboard_access=True))
    ],
)
def overview() -> dict[str, Any]:
    return crm_service.get_overview()


@router.get(
    "/churn",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def churn() -> dict[str, Any]:
    return crm_service.get_churn()


@router.get(
    "/clv",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def clv() -> dict[str, Any]:
    return crm_service.get_clv()


@router.get(
    "/customer-analysis",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def customer_analysis(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return crm_service.get_customer_analysis(dates)


@router.get(
    "/customer-lifecycle",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def customer_lifecycle() -> dict[str, Any]:
    return crm_service.get_customer_lifecycle()


@router.get(
    "/customer-segmentation",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def customer_segmentation() -> dict[str, Any]:
    return crm_service.get_customer_segmentation()


@router.get(
    "/branch-intelligence",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def branch_intelligence() -> dict[str, Any]:
    return crm_service.get_branch_intelligence()


@router.get(
    "/action-review-queue",
    response_model=ApiEnvelope,
    dependencies=[
        Depends(require_roles("crm", allow_demo_dashboard_access=True))
    ],
)
def action_review_queue(
    search: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=25, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> dict[str, Any]:
    return crm_service.get_action_review_queue(
        search=search,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/customers/overview",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def customers_overview(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return customer_360_service.get_overview(dates)


@router.get(
    "/customers",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def customers(
    search: str | None = Query(default=None, max_length=100),
    membership_tier: str | None = Query(default=None, max_length=100),
    membership_status: str | None = Query(default=None, max_length=100),
    branch_id: str | None = Query(default=None, max_length=100),
    churn_pred: int | None = Query(default=None, ge=0, le=1),
    rfm_score: int | None = Query(default=None, ge=3, le=15),
    sort_by: str = Query(
        default="customer_name",
        pattern="^(customer_name|customer_since|historical_spending|last_transaction_date|stored_clv|churn_prob|membership_tier)$",
    ),
    sort_order: str = Query(default="asc", pattern="^(asc|desc)$"),
    limit: int = Query(default=50, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> dict[str, Any]:
    return customer_360_service.get_directory(
        search=search,
        membership_tier=membership_tier,
        membership_status=membership_status,
        branch_id=branch_id,
        churn_pred=churn_pred,
        rfm_score=rfm_score,
        sort_by=sort_by,
        sort_order=sort_order,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/customers/{customer_id}",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def customer_detail(customer_id: str) -> dict[str, Any]:
    return customer_360_service.get_customer_detail(customer_id)


@router.get(
    "/customers/{customer_id}/transactions",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def customer_transactions(
    customer_id: str,
    limit: int = Query(default=20, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> dict[str, Any]:
    return customer_360_service.get_customer_transactions(
        customer_id,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/customers/{customer_id}/transactions/{transaction_id}/items",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def customer_transaction_items(
    customer_id: str,
    transaction_id: str,
) -> dict[str, Any]:
    return customer_360_service.get_customer_transaction_items(
        customer_id,
        transaction_id,
    )


@router.get(
    "/customers/{customer_id}/membership-history",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def customer_membership_history(customer_id: str) -> dict[str, Any]:
    return customer_360_service.get_customer_membership_history(customer_id)


@router.get(
    "/customers/{customer_id}/products",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def customer_products(customer_id: str) -> dict[str, Any]:
    return customer_360_service.get_customer_products(customer_id)


@router.get(
    "/customers/{customer_id}/interactions",
    response_model=ApiEnvelope,
    dependencies=[Depends(CUSTOMER_READ_ACCESS)],
)
def customer_interactions(
    customer_id: str,
    limit: int = Query(default=50, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> dict[str, Any]:
    return customer_360_service.get_customer_interactions(
        customer_id,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/customers/{customer_id}/private",
    response_model=ApiEnvelope,
    dependencies=[Depends(require_roles("crm"))],
)
def customer_private_data(customer_id: str) -> dict[str, Any]:
    return customer_360_service.get_customer_private_data(customer_id)
