"""Validated product analytics."""

from datetime import timedelta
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


def _apply_product_filters(
    query: str,
    parameters: list[Any],
    *,
    search: str | None,
    active: bool | None,
) -> tuple[str, list[Any]]:
    product_conditions: list[str] = []
    filter_parameters: list[Any] = []
    if search:
        product_conditions.append("lower(products.product_name) LIKE ?")
        filter_parameters.append(f"%{search.casefold()}%")
    if active is not None:
        product_conditions.append("products.is_active = ?")
        filter_parameters.append(active)
    if not product_conditions:
        return query, parameters

    group_by_index = query.casefold().rfind("group by")
    if group_by_index < 0:
        raise RuntimeError("The product analytics query no longer has a grouping clause.")
    filter_clause = (
        "transaction_items.item_code IN ("
        "SELECT products.product_id FROM products WHERE "
        + " AND ".join(product_conditions)
        + ")"
    )
    filtered_query = (
        query[:group_by_index].rstrip()
        + "\n  AND "
        + filter_clause
        + "\n"
        + query[group_by_index:]
    )
    return filtered_query, [*parameters, *filter_parameters]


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


def get_eligibility_mapping_preview() -> dict[str, Any]:
    products = query_rows(
        load_query_section("product.sql", "API query: Product eligibility mapping preview")
    )
    schema_rows = query_rows(
        """
        SELECT table_name, column_name, data_type
        FROM information_schema.columns
        WHERE table_schema = 'main'
          AND table_name IN (
              'products',
              'crm_customers',
              'customer_consents',
              'transactions',
              'transaction_items',
              'membership_history',
              'hasil_clv_per_pelanggan',
              'dataset_churn_features',
              'dataset_churn_predicted',
              'customer_product_eligibility',
              'customer_rfm',
              'customer_lifecycle'
          )
        ORDER BY table_name, ordinal_position
        """
    )
    fields_by_table: dict[str, list[str]] = {}
    types_by_table: dict[str, dict[str, str]] = {}
    for row in schema_rows:
        table_name = row["table_name"]
        fields_by_table.setdefault(table_name, []).append(row["column_name"])
        types_by_table.setdefault(table_name, {})[row["column_name"]] = row["data_type"]

    suitability_terms = (
        "suitab",
        "eligib",
        "allerg",
        "contraind",
        "restriction",
        "sensitivity",
        "skin_type",
    )
    suitability_fields = [
        f"{table_name}.{column_name}"
        for table_name in ("products", "crm_customers")
        for column_name in fields_by_table.get(table_name, [])
        if any(term in column_name.casefold() for term in suitability_terms)
    ]
    candidate_relationships = [
        {
            "source": "transactions.customer_id",
            "target": "crm_customers.customer_id",
            "condition": "Candidate join by matching customer_id; no declared foreign key.",
        },
        {
            "source": "transaction_items.transaction_id",
            "target": "transactions.transaction_id",
            "condition": "Candidate join by matching transaction_id; no declared foreign key.",
        },
        {
            "source": "transaction_items.item_code",
            "target": "products.product_id",
            "condition": "Candidate join for rows where upper(item_type) = 'PRODUCT'; no declared foreign key.",
        },
        {
            "source": "membership_history.customer_id",
            "target": "crm_customers.customer_id",
            "condition": "Candidate join by matching customer_id; no declared foreign key and not an approved eligibility signal.",
        },
    ]
    for table_name in (
        "customer_consents",
        "hasil_clv_per_pelanggan",
        "dataset_churn_features",
        "dataset_churn_predicted",
    ):
        if "customer_id" in fields_by_table.get(table_name, []):
            candidate_relationships.append(
                {
                    "source": f"{table_name}.customer_id",
                    "target": "crm_customers.customer_id",
                    "condition": "Candidate join by matching customer_id; no declared foreign key and not an approved eligibility signal.",
                }
            )
    candidate_relationships = [
        relation
        for relation in candidate_relationships
        if relation["source"].split(".", 1)[0] in fields_by_table
        and relation["source"].split(".", 1)[1]
        in fields_by_table[relation["source"].split(".", 1)[0]]
        and relation["target"].split(".", 1)[0] in fields_by_table
        and relation["target"].split(".", 1)[1]
        in fields_by_table[relation["target"].split(".", 1)[0]]
    ]
    foreign_keys = query_rows(
        """
        SELECT table_name, constraint_text
        FROM duckdb_constraints()
        WHERE schema_name = 'main' AND constraint_type = 'FOREIGN KEY'
        ORDER BY table_name, constraint_text
        """
    )
    pending_items = [
        {
            **product,
            "subcategory": "NOT_IN_SCHEMA",
            "eligibility_condition": "PENDING_APPROVAL",
            "customer_fields": "PENDING_APPROVAL",
            "operator_threshold": "PENDING_APPROVAL",
            "exceptions": "PENDING_APPROVAL",
            "rejection_reason": "PENDING_APPROVAL",
            "default_for_unmapped": "PENDING_APPROVAL",
            "mapping_status": "PENDING_APPROVAL",
        }
        for product in products
    ]
    return response(
        {
            "items": pending_items,
            "total": len(pending_items),
            "product_fields": fields_by_table.get("products", []),
            "customer_fields": fields_by_table.get("crm_customers", []),
            "customer_consent_fields": fields_by_table.get("customer_consents", []),
            "field_types": types_by_table,
            "intelligence_fields": {
                table_name: fields_by_table.get(table_name, [])
                for table_name in (
                    "membership_history",
                    "hasil_clv_per_pelanggan",
                    "dataset_churn_features",
                    "dataset_churn_predicted",
                )
            },
            "relationships": candidate_relationships,
            "subcategory_field_available": any(
                "subcategory" in column_name.casefold()
                or "sub_category" in column_name.casefold()
                for column_name in fields_by_table.get("products", [])
            ),
            "suitability_fields": suitability_fields,
            "eligibility_output_table_available": (
                "customer_product_eligibility" in fields_by_table
            ),
            "declared_foreign_keys": foreign_keys,
            "unapproved_signals": [
                "membership_history",
                "CLV",
                "product_active_status",
                "transaction_history",
                "churn_probability",
                "customer_consent",
            ],
            "status_semantics": {
                "eligible": "All applicable approved rules pass.",
                "not_eligible": "At least one explicit approved rule fails.",
                "unavailable": "An approved rule or required input is missing.",
            },
            "missing_input_status": "Unavailable",
            "output_storage": "Additive derived table in the same DuckDB; source tables remain unchanged.",
        },
        "Actual product catalog and source schema. Every product rule remains pending approval.",
        status="PENDING_APPROVAL",
    )


def get_performance(
    date_range: DateRange,
    *,
    search: str | None = None,
    active: bool | None = None,
) -> dict[str, Any]:
    query, parameters = _date_filtered_section(
        "KPI: Product revenue (item subtotal) and sales volume",
        date_range,
    )
    query, parameters = _apply_product_filters(
        query,
        parameters,
        search=search,
        active=active,
    )
    return response(
        query_rows(query, parameters),
        "Product revenue is the validated item-subtotal measure, not transaction final_amount.",
    )


def get_categories(
    date_range: DateRange,
    *,
    search: str | None = None,
    active: bool | None = None,
) -> dict[str, Any]:
    query, parameters = _date_filtered_section(
        "KPI: Product category performance",
        date_range,
    )
    query, parameters = _apply_product_filters(
        query,
        parameters,
        search=search,
        active=active,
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


def get_trend(
    date_range: DateRange,
    *,
    search: str | None = None,
    active: bool | None = None,
) -> dict[str, Any]:
    query, parameters = _date_filtered_section(
        "KPI: Product sales trend",
        date_range,
    )
    query, parameters = _apply_product_filters(
        query,
        parameters,
        search=search,
        active=active,
    )
    return response(
        query_rows(query, parameters),
        "Monthly completed product-line revenue, units, and transaction counts.",
    )


def get_branch_performance(
    date_range: DateRange,
    *,
    search: str | None = None,
    active: bool | None = None,
) -> dict[str, Any]:
    query, parameters = _date_filtered_section(
        "KPI: Product performance by branch",
        date_range,
    )
    query, parameters = _apply_product_filters(
        query,
        parameters,
        search=search,
        active=active,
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
    branch_id: str | None = None,
    product_id: str | None = None,
) -> dict[str, Any]:
    query, parameters = _date_filtered_section(
        "KPI: Product affinity",
        date_range,
    )
    if branch_id:
        anchor = "AND transactions.status = 'Completed'"
        if query.count(anchor) != 1:
            raise RuntimeError("The product affinity branch-filter anchor changed.")
        query = query.replace(
            anchor,
            anchor + " AND transactions.branch_id = ?",
            1,
        )
        parameters.insert(0, branch_id)
    if product_id:
        query = (
            "SELECT * FROM (" + query.rstrip().rstrip(";") + ") AS affinity "
            "WHERE product_id_a = ? OR product_id_b = ? "
            "ORDER BY co_purchase_transactions DESC, product_id_a, product_id_b"
        )
        parameters.extend([product_id, product_id])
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
    purchase_query, purchase_parameters = _date_filtered_section(
        "KPI: Customer product purchases by units",
        date_range,
    )
    top_products = query_rows(product_query, product_parameters)[:5]
    branch_performance = sorted(
        query_rows(branch_query, branch_parameters),
        key=lambda row: (
            -row["product_item_revenue"],
            row["branch_id"],
            row["product_id"],
        ),
    )[:5]
    product_associations = query_rows(affinity_query, affinity_parameters)[:10]
    purchase_query, purchase_pagination = append_pagination(
        purchase_query,
        limit=10,
        offset=0,
    )
    observed_customer_purchases = query_rows(
        purchase_query,
        [*purchase_parameters, *purchase_pagination],
    )

    revenue_comparison: dict[str, Any]
    if date_range.start_date is None or date_range.end_date is None:
        revenue_comparison = {
            "status": "AWAITING_PERIOD",
            "current_period": None,
            "comparison_period": None,
            "items": [],
            "reason": "Select both start_date and end_date to compare equal-length periods.",
        }
        growth_opportunities = {
            "name": "Product Growth Opportunities",
            "available": False,
            "status": "AWAITING_PERIOD",
            "reason": "Select both period dates to calculate a revenue comparison.",
        }
    else:
        period_days = (date_range.end_date - date_range.start_date).days + 1
        comparison_end = date_range.start_date - timedelta(days=1)
        comparison_start = comparison_end - timedelta(days=period_days - 1)
        comparison_range = DateRange(comparison_start, comparison_end)
        current_query, current_parameters = _date_filtered_section(
            "KPI: Product revenue comparison",
            date_range,
        )
        comparison_query, comparison_parameters = _date_filtered_section(
            "KPI: Product revenue comparison",
            comparison_range,
        )
        current_revenue = query_rows(current_query, current_parameters)
        prior_revenue = query_rows(comparison_query, comparison_parameters)
        prior_by_product = {
            row["product_id"]: row["product_item_revenue"]
            for row in prior_revenue
        }
        comparison_items = []
        for row in current_revenue:
            prior_amount = prior_by_product[row["product_id"]]
            revenue_change = row["product_item_revenue"] - prior_amount
            comparison_items.append(
                {
                    "product_id": row["product_id"],
                    "product_name": row["product_name"],
                    "category": row["category"],
                    "current_item_revenue": row["product_item_revenue"],
                    "comparison_item_revenue": prior_amount,
                    "revenue_change": revenue_change,
                    "growth_percent": (
                        revenue_change / prior_amount * 100
                        if prior_amount != 0
                        else None
                    ),
                }
            )
        comparison_items.sort(
            key=lambda row: (-row["revenue_change"], row["product_id"])
        )
        revenue_comparison = {
            "status": "AVAILABLE",
            "current_period": {
                "start_date": date_range.start_date.isoformat(),
                "end_date": date_range.end_date.isoformat(),
            },
            "comparison_period": {
                "start_date": comparison_start.isoformat(),
                "end_date": comparison_end.isoformat(),
            },
            "items": comparison_items[:10],
            "reason": "Revenue changes are descriptive. A threshold for classifying growth opportunities is pending approval.",
        }
        growth_opportunities = {
            "name": "Product Growth Opportunities",
            "available": False,
            "status": "PENDING_APPROVAL",
            "reason": "Revenue comparisons are available, but no opportunity threshold has been approved.",
        }

    customer_purchase_summary = {
        "name": "Customer Product Preferences",
        "available": False,
        "status": "OBSERVED_PURCHASES_ONLY",
        "reason": "The list shows completed product units by customer_id; it is descriptive purchase behavior, not a preference score.",
    }
    manual_recommendation_review = {
        "name": "Product Recommendations",
        "available": False,
        "status": "MANUAL_REVIEW_ONLY",
        "reason": "Observed product pairs may be reviewed manually. No customer-level recommendation, score, or action is generated.",
    }
    return response(
        {
            "top_products_by_item_revenue": top_products,
            "observed_branch_performance": branch_performance,
            "observed_product_associations": product_associations,
            "product_growth_comparison": revenue_comparison,
            "observed_customer_product_purchases": observed_customer_purchases,
            "product_growth_opportunities": growth_opportunities,
            "customer_product_preferences": customer_purchase_summary,
            "product_eligibility": unavailable_metric(
                "Product Eligibility",
                "No validated customer-product eligibility rules or output table exists.",
            ),
            "recommendations": manual_recommendation_review,
        },
        "Insights include period-based revenue changes, observed customer purchase counts, and manual association candidates; eligibility remains unavailable.",
        status="PARTIAL",
    )
