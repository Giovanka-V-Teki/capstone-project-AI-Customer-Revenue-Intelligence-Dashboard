"""Validated sales analytics."""

from typing import Any
from datetime import timedelta

from fastapi import HTTPException

from database import (
    add_date_filter,
    append_pagination,
    load_query_section,
    query_rows,
)
from services.common import DateRange, run_section, response


def get_overview(date_range: DateRange | None = None) -> dict[str, Any]:
    if date_range is None:
        date_range = DateRange(None, None)
    query = load_query_section(
        "sales.sql",
        "KPI: Total revenue, transaction count and average transaction value",
    )
    query, parameters = add_date_filter(
        query,
        column="transaction_date",
        anchor="WHERE status = 'Completed'",
        start_date=date_range.start_date,
        end_date=date_range.end_date,
    )
    rows = query_rows(query, parameters)
    return response(rows[0], "Revenue uses final_amount for completed transactions.")


def get_summary(date_range: DateRange) -> dict[str, Any]:
    start_date = date_range.start_date
    end_date = date_range.end_date

    if start_date is not None and end_date is not None:
        period_days = (end_date - start_date).days + 1
        previous_end = start_date - timedelta(days=1)
        previous_start = previous_end - timedelta(days=period_days - 1)
    elif end_date is not None:
        previous_end = end_date - timedelta(days=1)
        previous_start = None
        period_days = None
    elif start_date is not None:
        previous_start = None
        previous_end = None
        period_days = None
    else:
        latest = query_rows(
            """
            SELECT max(transaction_date) AS latest_date,
                   date_trunc('month', max(transaction_date))::DATE AS latest_month
            FROM transactions
            WHERE status = 'Completed'
            """
        )[0]
        latest_month = latest["latest_month"]
        if latest_month is not None:
            start_date = latest_month
            end_date = latest["latest_date"]
            period_days = (end_date - start_date).days + 1
            previous_end = start_date - timedelta(days=1)
            previous_start = previous_end - timedelta(days=period_days - 1)

    period_filter = ["t.status = 'Completed'"]
    period_params: list[Any] = []
    if start_date is not None:
        period_filter.append("t.transaction_date >= CAST(? AS DATE)")
        period_params.append(start_date)
    if end_date is not None:
        period_filter.append("t.transaction_date <= CAST(? AS DATE)")
        period_params.append(end_date)

    previous_filter = ["t.status = 'Completed'"]
    previous_params: list[Any] = []
    if previous_start is not None:
        previous_filter.append("t.transaction_date >= CAST(? AS DATE)")
        previous_params.append(previous_start)
    if previous_end is not None:
        previous_filter.append("t.transaction_date <= CAST(? AS DATE)")
        previous_params.append(previous_end)

    period_revenue = query_rows(
        """
        SELECT coalesce(sum(t.final_amount), 0) AS total_revenue,
               count(DISTINCT t.transaction_id) AS transaction_count
        FROM transactions t
        WHERE """ + " AND ".join(period_filter),
        period_params,
    )[0]

    previous_revenue = query_rows(
        """
        SELECT coalesce(sum(t.final_amount), 0) AS total_revenue,
               count(DISTINCT t.transaction_id) AS transaction_count
        FROM transactions t
        WHERE """ + " AND ".join(previous_filter),
        previous_params,
    )[0] if previous_start is not None and previous_end is not None else {
        "total_revenue": 0,
        "transaction_count": 0,
    }

    current_value = period_revenue["total_revenue"]
    previous_value = previous_revenue["total_revenue"]
    revenue_growth = (
        (current_value - previous_value) * 100.0 / previous_value
        if previous_value not in (None, 0)
        else None
    )

    distribution = query_rows(
        """
        WITH tx AS (
            SELECT t.final_amount
            FROM transactions t
            WHERE """ + " AND ".join(period_filter) + """
        )
        SELECT CASE
            WHEN final_amount < 500000 THEN 'Under 500K'
            WHEN final_amount < 1000000 THEN '500K-1M'
            WHEN final_amount < 2500000 THEN '1M-2.5M'
            WHEN final_amount < 5000000 THEN '2.5M-5M'
            ELSE '5M+'
        END AS transaction_band,
        count(*) AS transaction_count,
        sum(final_amount) AS total_revenue
        FROM tx
        GROUP BY 1
        ORDER BY CASE transaction_band
            WHEN 'Under 500K' THEN 1
            WHEN '500K-1M' THEN 2
            WHEN '1M-2.5M' THEN 3
            WHEN '2.5M-5M' THEN 4
            ELSE 5
        END
        """,
        period_params,
    )

    product_params = [*period_params]
    product_date_filter = ""
    if start_date is not None:
        product_date_filter += " AND t.transaction_date >= CAST(? AS DATE)"
    if end_date is not None:
        product_date_filter += " AND t.transaction_date <= CAST(? AS DATE)"

    product_rows = query_rows(
        """
        SELECT p.product_name,
               sum(i.subtotal) AS product_item_revenue
        FROM transaction_items i
        JOIN transactions t USING (transaction_id)
        JOIN products p ON p.product_id = i.item_code
        WHERE upper(i.item_type) = 'PRODUCT'
          AND t.status = 'Completed'
        """ + product_date_filter + """
        GROUP BY p.product_name
        ORDER BY product_item_revenue DESC, p.product_name
        """,
        product_params,
    )

    branch_rows = query_rows(
        """
        SELECT b.branch_name,
               sum(t.final_amount) AS total_revenue
        FROM transactions t
        JOIN branches b USING (branch_id)
        WHERE t.status = 'Completed'
        """ + (
            " AND t.transaction_date >= CAST(? AS DATE)"
            if start_date is not None else ""
        ) + (
            " AND t.transaction_date <= CAST(? AS DATE)"
            if end_date is not None else ""
        ) + """
        GROUP BY b.branch_name
        ORDER BY total_revenue DESC, b.branch_name
        """,
        period_params,
    )

    highest_growth_product = None
    if previous_start is not None and previous_end is not None:
        product_growth_rows = query_rows(
            """
            WITH current AS (
                SELECT i.item_code,
                       sum(i.subtotal) AS revenue
                FROM transaction_items i
                JOIN transactions t USING (transaction_id)
                WHERE upper(i.item_type) = 'PRODUCT'
                  AND t.status = 'Completed'
                  AND t.transaction_date >= CAST(? AS DATE)
                  AND t.transaction_date <= CAST(? AS DATE)
                GROUP BY i.item_code
            ),
            previous AS (
                SELECT i.item_code,
                       sum(i.subtotal) AS revenue
                FROM transaction_items i
                JOIN transactions t USING (transaction_id)
                WHERE upper(i.item_type) = 'PRODUCT'
                  AND t.status = 'Completed'
                  AND t.transaction_date >= CAST(? AS DATE)
                  AND t.transaction_date <= CAST(? AS DATE)
                GROUP BY i.item_code
            )
            SELECT p.product_name,
                   coalesce(previous.revenue, 0) AS previous_revenue,
                   coalesce(current.revenue, 0) AS current_revenue,
                   CASE
                       WHEN coalesce(previous.revenue, 0) = 0 THEN NULL
                       ELSE (coalesce(current.revenue, 0) - previous.revenue) * 100.0
                            / previous.revenue
                   END AS revenue_growth_pct
            FROM current
            LEFT JOIN previous USING (item_code)
            JOIN products p ON p.product_id = current.item_code
            WHERE previous.revenue IS NOT NULL
              AND previous.revenue > 0
            ORDER BY revenue_growth_pct DESC NULLS LAST, p.product_name
            LIMIT 1
            """,
            [start_date, end_date, previous_start, previous_end],
        )
        highest_growth_product = product_growth_rows[0] if product_growth_rows else None

    return response(
        {
            "period": {
                "start_date": start_date,
                "end_date": end_date,
                "previous_start_date": previous_start,
                "previous_end_date": previous_end,
            },
            "current_revenue": current_value,
            "previous_revenue": previous_value,
            "revenue_growth_pct": revenue_growth,
            "revenue_distribution": distribution,
            "top_revenue_product": product_rows[0] if product_rows else None,
            "highest_growth_product": highest_growth_product,
            "top_revenue_branch": branch_rows[0] if branch_rows else None,
            "revenue_period_change": {
                "current_revenue": current_value,
                "previous_revenue": previous_value,
                "change": current_value - previous_value,
                "growth_pct": revenue_growth,
            },
        },
        "Actual completed-transaction revenue, distribution, product, branch, and period comparison.",
    )


def get_opportunities(
    *,
    membership_tier: str | None,
    branch_id: str | None,
    limit: int,
    offset: int,
) -> dict[str, Any]:
    customer_filters: list[str] = []
    customer_parameters: list[Any] = []
    if membership_tier:
        customer_filters.append("opportunity.membership_tier = ?")
        customer_parameters.append(membership_tier)
    if branch_id:
        customer_filters.append("opportunity.last_transaction_branch_id = ?")
        customer_parameters.append(branch_id)
    filter_sql = (
        " AND " + " AND ".join(customer_filters)
        if customer_filters
        else ""
    )

    cross_sell_sql = """
        WITH transaction_products AS (
            SELECT DISTINCT t.transaction_id, t.customer_id, i.item_code AS product_id
            FROM transactions t
            JOIN transaction_items i USING (transaction_id)
            WHERE t.status = 'Completed'
              AND upper(i.item_type) = 'PRODUCT'
        ),
        product_counts AS (
            SELECT product_id, count(DISTINCT transaction_id) AS product_transactions
            FROM transaction_products
            GROUP BY product_id
        ),
        pair_counts AS (
            SELECT a.product_id AS product_id_a,
                   b.product_id AS product_id_b,
                   count(DISTINCT a.transaction_id) AS co_purchase_transactions,
                   count(DISTINCT a.customer_id) AS co_purchase_customers
            FROM transaction_products a
            JOIN transaction_products b
              ON b.transaction_id = a.transaction_id
             AND b.product_id <> a.product_id
            GROUP BY a.product_id, b.product_id
        ),
        chosen_pair AS (
            SELECT pair_counts.*,
                   product_a.product_name AS product_name_a,
                   product_b.product_name AS product_name_b,
                   pair_counts.co_purchase_transactions::DOUBLE
                       / NULLIF(product_counts.product_transactions, 0) AS confidence
            FROM pair_counts
            JOIN product_counts ON product_counts.product_id = pair_counts.product_id_a
            JOIN products product_a ON product_a.product_id = pair_counts.product_id_a
            JOIN products product_b ON product_b.product_id = pair_counts.product_id_b
            QUALIFY row_number() OVER (
                ORDER BY pair_counts.co_purchase_transactions DESC,
                         confidence DESC, pair_counts.product_id_a,
                         pair_counts.product_id_b
            ) = 1
        ),
        customer_spend AS (
            SELECT customer_id,
                   count(DISTINCT transaction_id) AS completed_transactions,
                   sum(final_amount) AS historical_spending
            FROM transactions
            WHERE status = 'Completed'
            GROUP BY customer_id
        ),
        latest_branch AS (
            SELECT customer_id, branch_id
            FROM transactions
            WHERE status = 'Completed'
            QUALIFY row_number() OVER (
                PARTITION BY customer_id
                ORDER BY transaction_date DESC, transaction_id DESC
            ) = 1
        ),
        opportunity AS (
            SELECT c.customer_id,
                   c.full_name AS customer_name,
                   c.membership_tier,
                   clv.CLV AS stored_clv,
                   customer_spend.historical_spending,
                   customer_spend.completed_transactions,
                   latest_branch.branch_id AS last_transaction_branch_id,
                   chosen_pair.product_name_a AS based_on_product,
                   chosen_pair.product_name_b AS recommended_product,
                   chosen_pair.co_purchase_transactions,
                   chosen_pair.co_purchase_customers,
                   chosen_pair.confidence
            FROM crm_customers c
            JOIN customer_spend USING (customer_id)
            JOIN latest_branch USING (customer_id)
            LEFT JOIN hasil_clv_per_pelanggan clv USING (customer_id)
            CROSS JOIN chosen_pair
            WHERE EXISTS (
                SELECT 1 FROM transaction_products tp
                WHERE tp.customer_id = c.customer_id
                  AND tp.product_id = chosen_pair.product_id_a
            )
              AND NOT EXISTS (
                SELECT 1 FROM transaction_products tp
                WHERE tp.customer_id = c.customer_id
                  AND tp.product_id = chosen_pair.product_id_b
            )
        )
        SELECT opportunity.*,
               count(*) OVER () AS total_count
        FROM opportunity
        WHERE TRUE
    """ + filter_sql + """
        ORDER BY co_purchase_transactions DESC, confidence DESC,
                 historical_spending DESC, customer_id
        LIMIT ? OFFSET ?
    """
    cross_sell_rows = query_rows(
        cross_sell_sql,
        [*customer_parameters, limit, offset],
    )

    upsell_sql = """
        WITH product_sales AS (
            SELECT i.item_code AS product_id,
                   count(DISTINCT t.transaction_id) AS completed_transactions
            FROM transactions t
            JOIN transaction_items i USING (transaction_id)
            WHERE t.status = 'Completed'
              AND upper(i.item_type) = 'PRODUCT'
            GROUP BY i.item_code
        ),
        customer_products AS (
            SELECT DISTINCT t.customer_id, i.item_code AS product_id
            FROM transactions t
            JOIN transaction_items i USING (transaction_id)
            WHERE t.status = 'Completed'
              AND upper(i.item_type) = 'PRODUCT'
        ),
        customer_spend AS (
            SELECT customer_id,
                   count(DISTINCT transaction_id) AS completed_transactions,
                   sum(final_amount) AS historical_spending
            FROM transactions
            WHERE status = 'Completed'
            GROUP BY customer_id
        ),
        latest_branch AS (
            SELECT customer_id, branch_id
            FROM transactions
            WHERE status = 'Completed'
            QUALIFY row_number() OVER (
                PARTITION BY customer_id
                ORDER BY transaction_date DESC, transaction_id DESC
            ) = 1
        ),
        opportunity AS (
            SELECT c.customer_id,
                   c.full_name AS customer_name,
                   c.membership_tier,
                   clv.CLV AS stored_clv,
                   customer_spend.historical_spending,
                   customer_spend.completed_transactions,
                   latest_branch.branch_id AS last_transaction_branch_id,
                   purchased.product_name AS based_on_product,
                   target.product_name AS recommended_product,
                   target.price AS recommended_product_price,
                   purchased.price AS purchased_product_price,
                   target_sales.completed_transactions AS target_completed_transactions
            FROM customer_products cp
            JOIN products purchased ON purchased.product_id = cp.product_id
            JOIN products target
              ON target.category = purchased.category
             AND target.price > purchased.price
            JOIN product_sales target_sales ON target_sales.product_id = target.product_id
            JOIN crm_customers c USING (customer_id)
            JOIN customer_spend USING (customer_id)
            JOIN latest_branch USING (customer_id)
            LEFT JOIN hasil_clv_per_pelanggan clv USING (customer_id)
            WHERE NOT EXISTS (
                SELECT 1 FROM customer_products owned
                WHERE owned.customer_id = cp.customer_id
                  AND owned.product_id = target.product_id
            )
            QUALIFY row_number() OVER (
                PARTITION BY c.customer_id
                ORDER BY target.price - purchased.price,
                         target_sales.completed_transactions DESC,
                         target.product_id
            ) = 1
        )
        SELECT opportunity.*,
               count(*) OVER () AS total_count
        FROM opportunity
        WHERE TRUE
    """ + filter_sql + """
        ORDER BY target_completed_transactions DESC,
                 historical_spending DESC, customer_id
        LIMIT ? OFFSET ?
    """
    upsell_rows = query_rows(
        upsell_sql,
        [*customer_parameters, limit, offset],
    )

    return response(
        {
            "cross_sell": {
                "total": cross_sell_rows[0]["total_count"] if cross_sell_rows else 0,
                "items": cross_sell_rows,
                "method": "Customers who purchased the strongest observed directional co-purchase product pair's first product, but not its second.",
            },
            "upsell": {
                "total": upsell_rows[0]["total_count"] if upsell_rows else 0,
                "items": upsell_rows,
                "method": "Customers who purchased a product and have not purchased a higher-priced, actually sold product in the same category.",
            },
        },
        "Observed transaction patterns are opportunity candidates only, not validated eligibility or purchase predictions.",
        status="PARTIAL",
    )


def get_next_best_offer(customer_id: str | None) -> dict[str, Any]:
    if not customer_id:
        return response(
            {"customer": None, "purchase_history": [], "recommendations": []},
            "Search for and select a customer to load transaction-based offer candidates.",
            status="PARTIAL",
        )

    customer_rows = query_rows(
        """
        WITH customer_spend AS (
            SELECT customer_id,
                   count(DISTINCT transaction_id) AS completed_transactions,
                   sum(final_amount) AS historical_spending,
                   max(transaction_date) AS last_transaction_date
            FROM transactions
            WHERE status = 'Completed'
            GROUP BY customer_id
        )
        SELECT c.customer_id,
               c.full_name AS customer_name,
               c.membership_tier,
               clv.CLV AS stored_clv,
               coalesce(spend.historical_spending, 0) AS historical_spending,
               coalesce(spend.completed_transactions, 0) AS completed_transactions,
               spend.last_transaction_date
        FROM crm_customers c
        LEFT JOIN customer_spend spend USING (customer_id)
        LEFT JOIN hasil_clv_per_pelanggan clv USING (customer_id)
        WHERE c.customer_id = ?
        """,
        [customer_id],
    )
    if not customer_rows:
        raise HTTPException(status_code=404, detail="Customer not found.")

    customer = customer_rows[0]
    purchase_history = query_rows(
        """
        SELECT p.product_name,
               sum(i.quantity) AS units_purchased,
               sum(i.subtotal) AS historical_item_subtotal
        FROM transactions t
        JOIN transaction_items i USING (transaction_id)
        JOIN products p ON p.product_id = i.item_code
        WHERE t.status = 'Completed'
          AND t.customer_id = ?
          AND upper(i.item_type) = 'PRODUCT'
        GROUP BY p.product_name
        ORDER BY units_purchased DESC, historical_item_subtotal DESC, p.product_name
        LIMIT 20
        """,
        [customer_id],
    )

    cross_sell_rows = query_rows(
        """
        WITH transaction_products AS (
            SELECT DISTINCT t.transaction_id, t.customer_id, i.item_code AS product_id
            FROM transactions t
            JOIN transaction_items i USING (transaction_id)
            WHERE t.status = 'Completed'
              AND upper(i.item_type) = 'PRODUCT'
        ),
        product_counts AS (
            SELECT product_id, count(*) AS product_transactions
            FROM transaction_products
            GROUP BY product_id
        ),
        pair_counts AS (
            SELECT a.product_id AS product_id_a,
                   b.product_id AS product_id_b,
                   count(*) AS co_purchase_transactions
            FROM transaction_products a
            JOIN transaction_products b
              ON b.transaction_id = a.transaction_id
             AND b.product_id <> a.product_id
            GROUP BY a.product_id, b.product_id
        ),
        customer_products AS (
            SELECT DISTINCT i.item_code AS product_id
            FROM transactions t
            JOIN transaction_items i USING (transaction_id)
            WHERE t.status = 'Completed'
              AND t.customer_id = ?
              AND upper(i.item_type) = 'PRODUCT'
        )
        SELECT source.product_name AS based_on_product,
               target.product_name AS recommended_product,
               pair_counts.co_purchase_transactions,
               pair_counts.co_purchase_transactions::DOUBLE
                   / NULLIF(product_counts.product_transactions, 0) AS confidence
        FROM pair_counts
        JOIN product_counts ON product_counts.product_id = pair_counts.product_id_a
        JOIN customer_products owned_source
          ON owned_source.product_id = pair_counts.product_id_a
        JOIN products source ON source.product_id = pair_counts.product_id_a
        JOIN products target ON target.product_id = pair_counts.product_id_b
        WHERE NOT EXISTS (
            SELECT 1 FROM customer_products owned_target
            WHERE owned_target.product_id = pair_counts.product_id_b
        )
        ORDER BY pair_counts.co_purchase_transactions DESC,
                 confidence DESC, target.product_name
        LIMIT 3
        """,
        [customer_id],
    )

    upsell_rows = query_rows(
        """
        WITH customer_products AS (
            SELECT DISTINCT i.item_code AS product_id
            FROM transactions t
            JOIN transaction_items i USING (transaction_id)
            WHERE t.status = 'Completed'
              AND t.customer_id = ?
              AND upper(i.item_type) = 'PRODUCT'
        ),
        product_sales AS (
            SELECT i.item_code AS product_id,
                   count(DISTINCT t.transaction_id) AS target_completed_transactions
            FROM transactions t
            JOIN transaction_items i USING (transaction_id)
            WHERE t.status = 'Completed'
              AND upper(i.item_type) = 'PRODUCT'
            GROUP BY i.item_code
        )
        SELECT purchased.product_name AS based_on_product,
               target.product_name AS recommended_product,
               target.category AS recommended_category,
               purchased.price AS purchased_product_price,
               target.price AS recommended_product_price,
               product_sales.target_completed_transactions
        FROM customer_products owned
        JOIN products purchased ON purchased.product_id = owned.product_id
        JOIN products target
          ON target.category = purchased.category
         AND target.price > purchased.price
        JOIN product_sales ON product_sales.product_id = target.product_id
        WHERE target.category IS NOT NULL
          AND NOT EXISTS (
              SELECT 1 FROM customer_products owned_target
              WHERE owned_target.product_id = target.product_id
          )
        QUALIFY row_number() OVER (
            PARTITION BY target.product_id
            ORDER BY purchased.price DESC, purchased.product_name
        ) = 1
        ORDER BY product_sales.target_completed_transactions DESC,
                 target.price - purchased.price, target.product_name
        LIMIT 3
        """,
        [customer_id],
    )

    recommendations: list[dict[str, Any]] = []
    for row in cross_sell_rows:
        recommendations.append(
            {
                "recommendation_type": "Cross-sell",
                "recommended_product": row["recommended_product"],
                "recommendation_score": None,
                "product_eligibility": None,
                "reason": {
                    "based_on_product": row["based_on_product"],
                    "co_purchase_transactions": row["co_purchase_transactions"],
                    "observed_confidence": row["confidence"],
                },
                "recommended_action": (
                    f"Suggest offering {row['recommended_product']} after manual review."
                ),
                "voucher_status": "UNAVAILABLE",
                "voucher_reason": (
                    "The database contains historical campaign exposures, not a "
                    "verified active voucher catalog or voucher eligibility rules."
                ),
            }
        )
    for row in upsell_rows:
        recommendations.append(
            {
                "recommendation_type": "Upsell",
                "recommended_product": row["recommended_product"],
                "recommendation_score": None,
                "product_eligibility": None,
                "reason": {
                    "based_on_product": row["based_on_product"],
                    "recommended_category": row["recommended_category"],
                    "purchased_product_price": row["purchased_product_price"],
                    "recommended_product_price": row["recommended_product_price"],
                    "target_completed_transactions": row["target_completed_transactions"],
                },
                "recommended_action": (
                    f"Suggest offering {row['recommended_product']} after manual review."
                ),
                "voucher_status": "UNAVAILABLE",
                "voucher_reason": (
                    "The database contains historical campaign exposures, not a "
                    "verified active voucher catalog or voucher eligibility rules."
                ),
            }
        )

    return response(
        {
            "customer": customer,
            "purchase_history": purchase_history,
            "recommendations": recommendations,
            "score_status": "UNAVAILABLE",
            "eligibility_status": "UNAVAILABLE",
        },
        "Candidates use observed co-purchases and same-category higher-priced product sales; they are not validated scores, eligibility decisions, or purchase predictions.",
        status="PARTIAL",
    )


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


def get_customer_distribution_by_branch(
    date_range: DateRange,
) -> dict[str, Any]:
    rows = run_section(
        "sales.sql",
        "Unique transacting customers by branch",
        date_column="transactions.transaction_date",
        date_anchor="WHERE transactions.status = 'Completed'",
        date_range=date_range,
    )
    return response(
        rows,
        "Distinct customers with completed transactions, grouped by the transaction's branch. Customers may appear in multiple branches.",
    )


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
