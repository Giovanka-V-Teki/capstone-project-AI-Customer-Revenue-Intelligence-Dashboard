"""Validated product analytics."""

from typing import Any

from database import (
    add_date_filter,
    append_pagination,
    load_query_section,
    query_rows,
)
from services.common import DateRange, response, unavailable_metric


def _date_filtered_section(
    marker: str,
    date_range: DateRange,
) -> tuple[str, list[Any]]:
    query = load_query_section("product.sql", marker)
    return add_date_filter(
        query,
        column="transactions.transaction_date",
        anchor="AND transactions.status = 'Completed'",
        start_date=date_range.start_date,
        end_date=date_range.end_date,
    )


def get_overview(date_range: DateRange) -> dict[str, Any]:
    catalog = query_rows(
        load_query_section("product.sql", "KPI: Product and service catalog summary")
    )
    sales_query, sales_parameters = _date_filtered_section(
        "KPI: Product sales summary",
        date_range,
    )
    sales = query_rows(sales_query, sales_parameters)
    return response(
        {
            "catalog_summary": catalog[0],
            "sales_summary": sales[0],
            "product_eligibility": unavailable_metric(
                "Product Eligibility",
                "No validated customer-product eligibility rules or output table exists.",
            ),
        },
        "Catalog counts and completed product-line sales are based on DuckDB data.",
        status="PARTIAL",
    )


def get_performance(date_range: DateRange) -> dict[str, Any]:
    query, parameters = _date_filtered_section(
        "KPI: Product revenue (item subtotal) and sales volume",
        date_range,
    )
    return response(
        query_rows(query, parameters),
        "Product revenue is the validated item-subtotal measure, not transaction final_amount.",
    )


def get_categories(date_range: DateRange) -> dict[str, Any]:
    query, parameters = _date_filtered_section(
        "KPI: Product category performance",
        date_range,
    )
    return response(
        query_rows(query, parameters),
        "Completed product-line subtotal, units, transactions, and customers by category.",
    )


def get_catalog(
    date_range: DateRange,
    *,
    search: str | None,
    category: str | None,
    item_type: str | None,
    active: bool | None,
    sort_by: str,
    sort_order: str,
    limit: int,
    offset: int,
) -> dict[str, Any]:
    query, parameters = _date_filtered_section(
        "KPI: Product catalogue with sales",
        date_range,
    )
    filters: list[str] = []
    filter_parameters: list[Any] = []
    if search:
        filters.append("(lower(item_name) LIKE ? OR lower(item_id) LIKE ?)")
        search_pattern = f"%{search.casefold()}%"
        filter_parameters.extend([search_pattern, search_pattern])
    if category:
        filters.append("category = ?")
        filter_parameters.append(category)
    if item_type:
        filters.append("item_type = ?")
        filter_parameters.append(item_type.upper())
    if active is not None:
        filters.append("is_active = ?")
        filter_parameters.append(active)

    filter_sql = f" WHERE {' AND '.join(filters)}" if filters else ""
    sort_columns = {
        "item_name": "item_name",
        "category": "category",
        "price": "price",
        "units_sold": "units_sold",
        "item_revenue": "item_revenue",
        "transaction_count": "transaction_count",
        "item_type": "item_type",
    }
    sort_column = sort_columns[sort_by]
    sort_direction = "ASC" if sort_order == "asc" else "DESC"
    catalog_query = f"SELECT * FROM ({query.rstrip().rstrip(';')}) AS catalog{filter_sql}"
    count_rows = query_rows(
        f"SELECT count(*) AS total FROM ({query.rstrip().rstrip(';')}) AS catalog{filter_sql}",
        [*parameters, *filter_parameters],
    )
    paginated_query, page_parameters = append_pagination(
        f"{catalog_query} ORDER BY {sort_column} {sort_direction}, item_id",
        limit=limit,
        offset=offset,
    )
    return response(
        {
            "items": query_rows(
                paginated_query,
                [*parameters, *filter_parameters, *page_parameters],
            ),
            "total": count_rows[0]["total"],
            "limit": limit,
            "offset": offset,
            "filter_options": {
                "categories": [
                    row["category"]
                    for row in query_rows(
                        "SELECT category FROM ("
                        "SELECT category FROM products "
                        "UNION SELECT category FROM services"
                        ") categories WHERE category IS NOT NULL "
                        "ORDER BY category"
                    )
                ]
            },
        },
        "Read-only product and service catalogue with observed completed sales.",
    )


def get_trend(date_range: DateRange) -> dict[str, Any]:
    query, parameters = _date_filtered_section(
        "KPI: Product sales trend",
        date_range,
    )
    return response(
        query_rows(query, parameters),
        "Monthly completed product-line revenue, units, and transaction counts.",
    )


def get_branch_performance(date_range: DateRange) -> dict[str, Any]:
    query, parameters = _date_filtered_section(
        "KPI: Product performance by branch",
        date_range,
    )
    return response(
        query_rows(query, parameters),
        "Product item subtotals and units grouped by the transaction's recorded branch.",
    )


def get_affinity(
    date_range: DateRange,
    *,
    limit: int,
    offset: int,
) -> dict[str, Any]:
    query, parameters = _date_filtered_section(
        "KPI: Product affinity",
        date_range,
    )
    query, pagination = append_pagination(query, limit=limit, offset=offset)
    return response(
        {
            "items": query_rows(query, [*parameters, *pagination]),
            "limit": limit,
            "offset": offset,
        },
        "Support, directional confidence, lift, and co-purchase counts describe observed association, not causality or a recommendation rule.",
    )


def get_insights(date_range: DateRange) -> dict[str, Any]:
    product_query, product_parameters = _date_filtered_section(
        "KPI: Product insights support data",
        date_range,
    )
    branch_query, branch_parameters = _date_filtered_section(
        "KPI: Product performance by branch",
        date_range,
    )
    affinity_query, affinity_parameters = _date_filtered_section(
        "KPI: Product affinity",
        date_range,
    )
    top_products = query_rows(product_query, product_parameters)[:5]
    branch_performance = query_rows(branch_query, branch_parameters)[:10]
    product_associations = query_rows(affinity_query, affinity_parameters)[:10]
    return response(
        {
            "top_products_by_item_revenue": top_products,
            "observed_branch_performance": branch_performance,
            "observed_product_associations": product_associations,
            "product_growth_opportunities": unavailable_metric(
                "Product Growth Opportunities",
                "A comparison-period and growth interpretation have not been approved.",
            ),
            "customer_product_preferences": unavailable_metric(
                "Customer Product Preferences",
                "Purchase history is available, but no validated preference definition or scoring rule exists.",
            ),
            "product_eligibility": unavailable_metric(
                "Product Eligibility",
                "No validated customer-product eligibility rules or output table exists.",
            ),
            "recommendations": unavailable_metric(
                "Product Recommendations",
                "Observed purchases and associations do not provide an approved recommendation rule.",
            ),
        },
        "Insights include factual sales and association measures; undecided recommendations remain unavailable.",
        status="PARTIAL",
    )
