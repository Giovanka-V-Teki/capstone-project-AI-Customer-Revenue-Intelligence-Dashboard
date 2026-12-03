"""Validated sales analytics."""

from typing import Any

from database import (
    add_date_filter,
    append_pagination,
    load_query_section,
    query_rows,
)
from services.common import DateRange, run_section, response


def get_overview() -> dict[str, Any]:
    rows = run_section(
        "sales.sql",
        "Total revenue, transaction count and average transaction value",
    )
    return response(rows[0], "Revenue uses final_amount for completed transactions.")


def get_revenue_trend(date_range: DateRange) -> dict[str, Any]:
    rows = run_section(
        "sales.sql",
        "Monthly revenue trend",
        date_column="transaction_date",
        date_anchor="WHERE status = 'Completed'",
        date_range=date_range,
    )
    return response(rows, "Completed transaction revenue grouped by transaction month.")


def get_branches(date_range: DateRange) -> dict[str, Any]:
    rows = run_section(
        "sales.sql",
        "Revenue and transaction count by branch",
        date_column="transactions.transaction_date",
        date_anchor="WHERE transactions.status = 'Completed'",
        date_range=date_range,
    )
    return response(rows, "Revenue and distinct completed transactions grouped by branch.")


def get_products(date_range: DateRange) -> dict[str, Any]:
    query = load_query_section("product.sql", "KPI: Product performance ranking")
    query, parameters = add_date_filter(
        query,
        column="transactions.transaction_date",
        anchor="AND transactions.status = 'Completed'",
        start_date=date_range.start_date,
        end_date=date_range.end_date,
    )
    rows = query_rows(query, parameters)
    return response(
        rows,
        "Catalog product ranking by completed product-line subtotal; zero-sale products remain.",
    )


def get_transactions(
    date_range: DateRange,
    *,
    limit: int,
    offset: int,
) -> dict[str, Any]:
    query = load_query_section(
        "sales.sql",
        "API Query: Transaction activity aggregation",
    )
    query, parameters = add_date_filter(
        query,
        column="transactions.transaction_date",
        anchor="WHERE transactions.status = 'Completed'",
        start_date=date_range.start_date,
        end_date=date_range.end_date,
    )
    query, pagination = append_pagination(query, limit=limit, offset=offset)
    rows = query_rows(query, [*parameters, *pagination])
    return response(
        {
            "items": rows,
            "limit": limit,
            "offset": offset,
            "grain": "transaction date, branch, channel, and payment method",
        },
        "Aggregated transaction activity; customer and transaction identifiers are excluded.",
    )
