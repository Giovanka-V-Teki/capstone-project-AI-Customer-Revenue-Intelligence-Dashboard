"""Validated executive dashboard analytics."""

from typing import Any

from services.common import (
    DateRange,
    filter_date_output,
    run_full_query,
    run_section,
    response,
    unavailable_metric,
)


def get_overview() -> dict[str, Any]:
    rows = run_full_query("executive.sql")
    return response(rows[0], "Executive overview from the validated SQL summary.")


def get_revenue_trend(date_range: DateRange) -> dict[str, Any]:
    rows = run_section(
        "sales.sql",
        "Monthly revenue trend",
        date_column="transaction_date",
        date_anchor="WHERE status = 'Completed'",
        date_range=date_range,
    )
    return response(rows, "Completed transaction revenue grouped by transaction month.")


def get_customer_analysis(date_range: DateRange) -> dict[str, Any]:
    membership = run_section(
        "crm.sql",
        "Membership state distribution (supporting descriptive attribute only)",
    )
    retention = run_section(
        "crm.sql",
        "Historical month-over-month repeat-customer retention",
    )
    retention = filter_date_output(
        retention,
        column="cohort_month",
        start_date=date_range.start_date,
        end_date=date_range.end_date,
    )
    return response(
        {
            "membership_distribution": membership,
            "monthly_retention": retention,
            "customer_lifecycle": unavailable_metric(
                "Customer Lifecycle",
                "Lifecycle stage rules and time thresholds have not been approved.",
            ),
        },
        "Customer analysis uses membership attributes and validated observed retention.",
        status="PARTIAL",
    )
