"""Shared helpers for SQL-backed API services."""

from datetime import date
from typing import Any, NamedTuple

from fastapi import HTTPException, Query

from database import add_date_filter, load_query_section, query_rows


class DateRange(NamedTuple):
    start_date: date | None
    end_date: date | None


def validated_date_range(
    start_date: date | None = Query(
        default=None,
        description="Inclusive start date; applies only to date-aware analytics.",
    ),
    end_date: date | None = Query(
        default=None,
        description="Inclusive end date; applies only to date-aware analytics.",
    ),
) -> DateRange:
    if start_date is not None and end_date is not None and start_date > end_date:
        raise HTTPException(
            status_code=422,
            detail="start_date must be on or before end_date.",
        )
    return DateRange(start_date, end_date)


def run_section(
    filename: str,
    title: str,
    *,
    date_column: str | None = None,
    date_anchor: str | None = None,
    has_where: bool = True,
    date_range: DateRange | None = None,
) -> list[dict[str, Any]]:
    query = load_query_section(filename, f"KPI: {title}")
    parameters: list[Any] = []
    if date_column is not None and date_anchor is not None and date_range is not None:
        query, parameters = add_date_filter(
            query,
            column=date_column,
            anchor=date_anchor,
            start_date=date_range.start_date,
            end_date=date_range.end_date,
            has_where=has_where,
        )
    return query_rows(query, parameters)


def run_full_query(filename: str) -> list[dict[str, Any]]:
    from database import load_query_file

    return query_rows(load_query_file(filename))


def filter_date_output(
    rows: list[dict[str, Any]],
    *,
    column: str,
    start_date: date | None,
    end_date: date | None,
) -> list[dict[str, Any]]:
    if start_date is not None:
        rows = [row for row in rows if row[column] >= start_date]
    if end_date is not None:
        rows = [row for row in rows if row[column] <= end_date]
    return rows


def unavailable_metric(name: str, reason: str) -> dict[str, Any]:
    return {
        "name": name,
        "available": False,
        "status": "UNAVAILABLE",
        "business_decision_required": True,
        "reason": reason,
    }


def response(
    data: Any,
    message: str,
    *,
    status: str = "OK",
) -> dict[str, Any]:
    return {
        "success": True,
        "data": data,
        "message": message,
        "status": status,
    }
