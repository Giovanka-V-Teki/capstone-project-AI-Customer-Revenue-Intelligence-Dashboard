"""CRM dashboard endpoints."""

from typing import Any

from fastapi import APIRouter, Depends, Query

from auth_service import require_roles
from routers.common import ApiEnvelope, DateRange, validated_date_range
from services import crm_service, customer_360_service

router = APIRouter(prefix="/api/crm", tags=["CRM"])
CUSTOMER_READ_ROLES = ("marketing", "crm", "sales", "product")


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
    dependencies=[
        Depends(
            require_roles(
                "crm",
                "marketing",
                allow_demo_dashboard_access=True,
            )
        )
    ],
)
def churn() -> dict[str, Any]:
    return crm_service.get_churn()


@router.get(
    "/clv",
    response_model=ApiEnvelope,
    dependencies=[
        Depends(require_roles("crm", allow_demo_dashboard_access=True))
    ],
)
def clv() -> dict[str, Any]:
    return crm_service.get_clv()


@router.get(
    "/customer-analysis",
    response_model=ApiEnvelope,
    dependencies=[
        Depends(
            require_roles(
                "crm",
                "marketing",
                allow_demo_dashboard_access=True,
            )
        )
    ],
)
def customer_analysis(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return crm_service.get_customer_analysis(dates)


@router.get(
    "/customers/overview",
    response_model=ApiEnvelope,
    dependencies=[
        Depends(
            require_roles(
                *CUSTOMER_READ_ROLES,
                allow_demo_dashboard_access=True,
            )
        )
    ],
)
def customers_overview(
    dates: DateRange = Depends(validated_date_range),
) -> dict[str, Any]:
    return customer_360_service.get_overview(dates)


@router.get(
    "/customers",
    response_model=ApiEnvelope,
    dependencies=[Depends(require_roles(*CUSTOMER_READ_ROLES))],
)
def customers(
    search: str | None = Query(default=None, max_length=100),
    membership_tier: str | None = Query(default=None, max_length=100),
    membership_status: str | None = Query(default=None, max_length=100),
    branch_id: str | None = Query(default=None, max_length=100),
    churn_pred: int | None = Query(default=None, ge=0, le=1),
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
        sort_by=sort_by,
        sort_order=sort_order,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/customers/{customer_id}",
    response_model=ApiEnvelope,
    dependencies=[Depends(require_roles(*CUSTOMER_READ_ROLES))],
)
def customer_detail(customer_id: str) -> dict[str, Any]:
    return customer_360_service.get_customer_detail(customer_id)


@router.get(
    "/customers/{customer_id}/transactions",
    response_model=ApiEnvelope,
    dependencies=[Depends(require_roles(*CUSTOMER_READ_ROLES))],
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
    dependencies=[Depends(require_roles(*CUSTOMER_READ_ROLES))],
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
    dependencies=[Depends(require_roles(*CUSTOMER_READ_ROLES))],
)
def customer_membership_history(customer_id: str) -> dict[str, Any]:
    return customer_360_service.get_customer_membership_history(customer_id)


@router.get(
    "/customers/{customer_id}/products",
    response_model=ApiEnvelope,
    dependencies=[Depends(require_roles(*CUSTOMER_READ_ROLES))],
)
def customer_products(customer_id: str) -> dict[str, Any]:
    return customer_360_service.get_customer_products(customer_id)


@router.get(
    "/customers/{customer_id}/interactions",
    response_model=ApiEnvelope,
    dependencies=[Depends(require_roles(*CUSTOMER_READ_ROLES))],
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
