"""Validated marketing dashboard analytics."""

from typing import Any

from services.common import DateRange, run_section, response


def get_overview(date_range: DateRange) -> dict[str, Any]:
    rows = run_section(
        "marketing.sql",
        "Campaign summary",
        date_column="exposure_date",
        date_anchor="FROM campaign_history",
        has_where=False,
        date_range=date_range,
    )
    return response(rows[0], "Campaign counts and rates use exposure rows as denominator.")


def get_campaigns(date_range: DateRange) -> dict[str, Any]:
    rows = run_section(
        "marketing.sql",
        "Campaign performance by type",
        date_column="exposure_date",
        date_anchor="FROM campaign_history",
        has_where=False,
        date_range=date_range,
    )
    return response(
        rows,
        "Campaign performance grouped by campaign type; rates use type exposure rows.",
    )


def get_channel_performance(date_range: DateRange) -> dict[str, Any]:
    rows = run_section(
        "marketing.sql",
        "Campaign performance by channel",
        date_column="exposure_date",
        date_anchor="FROM campaign_history",
        has_where=False,
        date_range=date_range,
    )
    return response(
        rows,
        "Campaign performance grouped by channel; rates use channel exposure rows.",
    )


def get_campaign_trend(date_range: DateRange) -> dict[str, Any]:
    rows = run_section(
        "marketing.sql",
        "Campaign exposure-month trend",
        date_column="exposure_date",
        date_anchor="FROM campaign_history",
        has_where=False,
        date_range=date_range,
    )
    return response(
        rows,
        "Campaign activity is attributed to exposure month, not response month.",
    )
