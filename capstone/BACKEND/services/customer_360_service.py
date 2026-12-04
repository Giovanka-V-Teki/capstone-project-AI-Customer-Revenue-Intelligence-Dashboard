"""Read-only customer directory and Customer 360 queries."""

from typing import Any

from fastapi import HTTPException

from database import (
    add_date_filter,
    append_pagination,
    load_query_section,
    query_rows,
)
from services.common import DateRange, response, unavailable_metric


_DIRECTORY_FILTERS = {
    "membership_tier": "membership_tier",
    "membership_status": "membership_status",
    "branch_id": "last_transaction_branch_id",
    "churn_pred": "churn_pred",
    "rfm_score": "descriptive_rfm_score",
}
_DIRECTORY_SORTS = {
    "customer_name": "customer_name",
    "customer_since": "customer_since",
    "historical_spending": "historical_spending",
    "last_transaction_date": "last_transaction_date",
    "stored_clv": "stored_clv",
    "churn_prob": "churn_prob",
    "membership_tier": "membership_tier",
}


def _section(name: str) -> str:
    return load_query_section("customer_360.sql", f"KPI: {name}")


def _ensure_customer(customer_id: str) -> None:
    rows = query_rows(
        "SELECT customer_id FROM crm_customers WHERE customer_id = ?",
        [customer_id],
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Customer not found.")


def _require_customer(customer_id: str) -> dict[str, Any]:
    _ensure_customer(customer_id)
    return query_rows(_section("Customer profile summary"), [customer_id])[0]


def get_overview(date_range: DateRange) -> dict[str, Any]:
    summary = query_rows(_section("Customer overview summary"))[0]
    registration_query = _section("Customer new registration count")
    registration_query, parameters = add_date_filter(
        registration_query,
        column="crm_customers.registration_date",
        anchor="WHERE TRUE",
        start_date=date_range.start_date,
        end_date=date_range.end_date,
    )
    registrations = query_rows(registration_query, parameters)[0]
    membership = query_rows(_section("Customer membership distribution"))
    churn = query_rows(_section("Customer churn class distribution"))
    return response(
        {
            "summary": summary,
            "new_customers_in_period": registrations["new_customers_in_period"],
            "membership_distribution": membership,
            "stored_churn_class_distribution": churn,
            "rfm_segments": unavailable_metric(
                "RFM Segments",
                "A descriptive RFM score is available, but validated business segment labels and cutoffs are not.",
            ),
            "customer_lifecycle": unavailable_metric(
                "Customer Lifecycle",
                "Lifecycle definitions, precedence, and time thresholds are unapproved.",
            ),
            "renewal_decisions": unavailable_metric(
                "Renewal Decisions",
                "No validated Renewal Engine rules or decision output exists.",
            ),
        },
        "Customer totals, stored model outputs, membership attributes, and registration counts are sourced from DuckDB.",
        status="PARTIAL",
    )


def get_directory(
    *,
    search: str | None,
    membership_tier: str | None,
    membership_status: str | None,
    branch_id: str | None,
    churn_pred: int | None,
    rfm_score: int | None,
    sort_by: str,
    sort_order: str,
    limit: int,
    offset: int,
) -> dict[str, Any]:
    base_query = _section("Customer directory").rstrip().rstrip(";")
    filters: list[str] = []
    parameters: list[Any] = []
    if search:
        filters.append(
            "(lower(customer_id) LIKE ? OR lower(customer_name) LIKE ?)"
        )
        search_pattern = f"%{search.casefold()}%"
        parameters.extend([search_pattern, search_pattern])
    for key, column in _DIRECTORY_FILTERS.items():
        value = {
            "membership_tier": membership_tier,
            "membership_status": membership_status,
            "branch_id": branch_id,
            "churn_pred": churn_pred,
            "rfm_score": rfm_score,
        }[key]
        if value is not None:
            filters.append(f"{column} = ?")
            parameters.append(value)
    where_sql = f" WHERE {' AND '.join(filters)}" if filters else ""
    filtered_query = f"SELECT * FROM ({base_query}) AS directory{where_sql}"
    total = query_rows(
        f"SELECT count(*) AS total FROM ({base_query}) AS directory{where_sql}",
        parameters,
    )[0]["total"]
    column = _DIRECTORY_SORTS[sort_by]
    direction = "ASC" if sort_order == "asc" else "DESC"
    page_query, page_parameters = append_pagination(
        f"{filtered_query} ORDER BY {column} {direction} NULLS LAST, customer_id",
        limit=limit,
        offset=offset,
    )
    items = query_rows(page_query, [*parameters, *page_parameters])
    filter_options = {
        "membership_tiers": [
            row["membership_tier"]
            for row in query_rows(
                "SELECT DISTINCT membership_tier FROM crm_customers "
                "WHERE membership_tier IS NOT NULL ORDER BY membership_tier"
            )
        ],
        "membership_statuses": [
            row["membership_status"]
            for row in query_rows(
                "SELECT DISTINCT membership_status FROM crm_customers "
                "WHERE membership_status IS NOT NULL ORDER BY membership_status"
            )
        ],
        "branches": query_rows(
            "SELECT branch_id, branch_name FROM branches ORDER BY branch_name, branch_id"
        ),
        "churn_classes": [
            row["churn_pred"]
            for row in query_rows(
                "SELECT DISTINCT churn_pred FROM dataset_churn_predicted "
                "ORDER BY churn_pred"
            )
        ],
        "descriptive_rfm_scores": [
            row["descriptive_rfm_score"]
            for row in query_rows(
                f"SELECT DISTINCT descriptive_rfm_score FROM ({base_query}) "
                "AS directory WHERE descriptive_rfm_score IS NOT NULL "
                "ORDER BY descriptive_rfm_score"
            )
        ],
    }
    return response(
        {
            "items": items,
            "total": total,
            "limit": limit,
            "offset": offset,
            "filter_options": filter_options,
            "unavailable_filters": {
                "lifecycle_stage": "No approved lifecycle mapping exists.",
                "rfm_segment": "Only a descriptive RFM score exists; validated business segment labels and thresholds are unavailable.",
            },
        },
        "Customer identities and non-contact summaries are paginated and filterable; unsupported business segments are not inferred.",
        status="PARTIAL",
    )


def get_customer_detail(customer_id: str) -> dict[str, Any]:
    customer = _require_customer(customer_id)
    return response(
        {
            "profile": customer,
            "intelligence": {
                "rfm_segments": unavailable_metric(
                    "RFM Segments",
                    "A descriptive RFM score is available, but validated business segment labels and cutoffs are not.",
                ),
                "customer_lifecycle": unavailable_metric(
                    "Customer Lifecycle",
                    "Lifecycle definitions, precedence, and time thresholds are unapproved.",
                ),
                "renewal_eligibility": unavailable_metric(
                    "Renewal Eligibility",
                    "No validated Renewal Engine rules or decision output exists.",
                ),
                "product_eligibility": unavailable_metric(
                    "Product Eligibility",
                    "No validated customer-product eligibility rules or output table exists.",
                ),
                "recommended_action": unavailable_metric(
                    "Recommended Action",
                    "No approved customer action engine or recommendation output exists.",
                ),
            },
        },
        "Non-contact customer profile and stored analytical outputs.",
        status="PARTIAL",
    )


def get_customer_transactions(
    customer_id: str,
    *,
    limit: int,
    offset: int,
) -> dict[str, Any]:
    _ensure_customer(customer_id)
    query = _section("Customer transactions").rstrip().rstrip(";")
    count = query_rows(
        f"SELECT count(*) AS total FROM ({query}) AS customer_transactions",
        [customer_id],
    )[0]["total"]
    query, pagination = append_pagination(
        query,
        limit=limit,
        offset=offset,
    )
    return response(
        {
            "items": query_rows(query, [customer_id, *pagination]),
            "total": count,
            "limit": limit,
            "offset": offset,
        },
        "Transaction headers and item counts for this customer.",
    )


def get_customer_transaction_items(
    customer_id: str,
    transaction_id: str,
) -> dict[str, Any]:
    _ensure_customer(customer_id)
    transaction = query_rows(
        "SELECT 1 AS found FROM transactions "
        "WHERE customer_id = ? AND transaction_id = ?",
        [customer_id, transaction_id],
    )
    if not transaction:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found for this customer.",
        )
    items = query_rows(
        _section("Customer transaction items"),
        [customer_id, transaction_id],
    )
    return response(items, "Observed transaction line items with product/service mappings.")


def get_customer_membership_history(customer_id: str) -> dict[str, Any]:
    _ensure_customer(customer_id)
    return response(
        query_rows(_section("Customer membership history"), [customer_id]),
        "Recorded membership history; it is not interpreted as customer lifecycle history.",
    )


def get_customer_products(customer_id: str) -> dict[str, Any]:
    _ensure_customer(customer_id)
    return response(
        query_rows(_section("Customer purchased products"), [customer_id]),
        "Completed product purchases; historical purchases are not recommendations or eligibility.",
    )


def get_customer_interactions(
    customer_id: str,
    *,
    limit: int,
    offset: int,
) -> dict[str, Any]:
    _ensure_customer(customer_id)
    query = _section("Customer interactions").rstrip().rstrip(";")
    parameters = [customer_id, customer_id]
    total = query_rows(
        f"SELECT count(*) AS total FROM ({query}) AS customer_interactions",
        parameters,
    )[0]["total"]
    query, pagination = append_pagination(query, limit=limit, offset=offset)
    return response(
        {
            "items": query_rows(query, [*parameters, *pagination]),
            "total": total,
            "limit": limit,
            "offset": offset,
        },
        "Recorded campaign exposures and digital interactions; no preference is inferred.",
    )


def get_customer_private_data(customer_id: str) -> dict[str, Any]:
    _ensure_customer(customer_id)
    return response(
        {
            "profile": query_rows(
                _section("CRM customer private profile"),
                [customer_id],
            ),
            "consents": query_rows(
                _section("CRM customer consent"),
                [customer_id],
            ),
            "complaints": query_rows(
                _section("CRM customer complaints"),
                [customer_id],
            ),
            "source_identities": query_rows(
                _section("CRM customer source identities"),
                [customer_id],
            ),
        },
        "Contact, consent, complaint, and source-identity records are restricted to CRM.",
    )
