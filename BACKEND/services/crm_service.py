"""Validated CRM analytics and explicit unavailable KPI markers."""

from typing import Any

from services.common import (
    DateRange,
    filter_date_output,
    run_section,
    response,
    unavailable_metric,
)


def get_overview() -> dict[str, Any]:
    rows = run_section(
        "crm.sql",
        "Total customers and observed membership attributes",
    )
    return response(
        {
            "customer_summary": rows[0],
            "revenue_at_risk": unavailable_metric(
                "Revenue at Risk",
                "No approved revenue basis, risk cohort, or forecast horizon exists.",
            ),
            "renewal_opportunity": unavailable_metric(
                "Renewal Opportunity",
                "No validated Renewal Engine rules or decision output exists.",
            ),
        },
        "CRM summary is available; risk and renewal metrics require business approval.",
        status="PARTIAL",
    )


def get_churn() -> dict[str, Any]:
    distribution = run_section(
        "crm.sql",
        "Churn prediction class distribution",
    )
    probability = run_section(
        "crm.sql",
        "Average churn probability",
    )
    return response(
        {"class_distribution": distribution, "overall_probability": probability[0]},
        "Stored churn classes and probabilities are returned without model changes.",
    )


def get_clv() -> dict[str, Any]:
    rows = run_section("crm.sql", "Existing CLV results")
    return response(
        {
            "stored_clv": rows[0],
            "clv_segments": unavailable_metric(
                "CLV Segments",
                "Stored CLV values exist, but approved segment thresholds do not.",
            ),
        },
        "Stored CLV values are summarized without recalculation; segments are unavailable.",
        status="PARTIAL",
    )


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
            "rfm_segments": unavailable_metric(
                "RFM Segments",
                "No validated RFM scores, cutoffs, or segment mapping were recovered.",
            ),
            "customer_lifecycle": unavailable_metric(
                "Customer Lifecycle",
                "Lifecycle definitions, precedence, and time thresholds are unapproved.",
            ),
        },
        "Customer analysis includes descriptive membership and validated retention only.",
        status="PARTIAL",
    )
