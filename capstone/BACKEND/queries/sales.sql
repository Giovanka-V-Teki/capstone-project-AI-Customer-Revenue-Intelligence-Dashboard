-- V-TEKI Sales Analytics
-- Revenue uses transactions.final_amount and includes status='Completed'.
-- Audit found all 604,029 stored transactions currently have that status;
-- the explicit status filter is retained for correctness on future data.

-- KPI: Total revenue, transaction count and average transaction value
-- Formula: sum(final_amount), count(distinct transaction_id), and revenue/count.
SELECT
    sum(final_amount) AS total_revenue,
    count(DISTINCT transaction_id) AS total_transactions,
    sum(final_amount)::DOUBLE
        / NULLIF(count(DISTINCT transaction_id), 0) AS average_transaction_value
FROM transactions
WHERE status = 'Completed';

-- KPI: Monthly revenue trend
SELECT
    date_trunc('month', transaction_date)::DATE AS transaction_month,
    sum(final_amount) AS total_revenue,
    count(DISTINCT transaction_id) AS total_transactions,
    sum(final_amount)::DOUBLE
        / NULLIF(count(DISTINCT transaction_id), 0) AS average_transaction_value
FROM transactions
WHERE status = 'Completed'
GROUP BY transaction_month
ORDER BY transaction_month;

-- KPI: Revenue and transaction count by branch
-- transactions.branch_id is validated against unique branches.branch_id.
SELECT
    branches.branch_id,
    branches.branch_name,
    branches.city,
    sum(transactions.final_amount) AS total_revenue,
    count(DISTINCT transactions.transaction_id) AS total_transactions,
    sum(transactions.final_amount)::DOUBLE
        / NULLIF(count(DISTINCT transactions.transaction_id), 0)
        AS average_transaction_value
FROM transactions
JOIN branches USING (branch_id)
WHERE transactions.status = 'Completed'
GROUP BY branches.branch_id, branches.branch_name, branches.city
ORDER BY total_revenue DESC, branches.branch_id;

-- KPI: Unique transacting customers by branch
-- A customer can appear in more than one branch when transacting at multiple locations.
SELECT
    branches.branch_id,
    branches.branch_name,
    count(DISTINCT transactions.customer_id) AS unique_customers
FROM transactions
JOIN branches USING (branch_id)
WHERE transactions.status = 'Completed'
GROUP BY branches.branch_id, branches.branch_name
ORDER BY unique_customers DESC, branches.branch_id;

-- KPI: Revenue by transaction channel
SELECT
    channel,
    sum(final_amount) AS total_revenue,
    count(DISTINCT transaction_id) AS total_transactions,
    sum(final_amount)::DOUBLE
        / NULLIF(count(DISTINCT transaction_id), 0) AS average_transaction_value
FROM transactions
WHERE status = 'Completed'
GROUP BY channel
ORDER BY total_revenue DESC, channel;

-- KPI: Payment method
SELECT
    payment_method,
    sum(final_amount) AS total_revenue,
    count(DISTINCT transaction_id) AS total_transactions,
    sum(final_amount)::DOUBLE
        / NULLIF(count(DISTINCT transaction_id), 0) AS average_transaction_value
FROM transactions
WHERE status = 'Completed'
GROUP BY payment_method
ORDER BY total_revenue DESC, payment_method;

-- KPI: Product sales contribution (item-subtotal basis)
-- Formula: each item_type subtotal / subtotal for all item types.
-- This is not a share of transactions.final_amount: reconciliation found
-- 120,072 completed transactions whose item subtotals differ from final_amount.
WITH item_type_sales AS (
    SELECT
        upper(transaction_items.item_type) AS item_type,
        sum(transaction_items.subtotal) AS item_subtotal,
        sum(transaction_items.quantity) AS units_sold,
        count(DISTINCT transactions.transaction_id) AS transactions
    FROM transaction_items
    JOIN transactions USING (transaction_id)
    WHERE transactions.status = 'Completed'
    GROUP BY upper(transaction_items.item_type)
)
SELECT
    item_type,
    item_subtotal,
    units_sold,
    transactions,
    item_subtotal::DOUBLE
        / NULLIF(sum(item_subtotal) OVER (), 0) AS share_of_all_item_subtotals
FROM item_type_sales
ORDER BY item_type;

-- KPI: Customer purchase behavior
-- One output row per customer with at least one completed transaction.
-- Revenue is aggregated from transactions only; no transaction_items join is
-- used, so transaction revenue cannot be multiplied by line count.
SELECT
    customer_id,
    count(DISTINCT transaction_id) AS completed_transactions,
    sum(final_amount) AS total_customer_revenue,
    avg(final_amount) AS average_transaction_value,
    min(transaction_date) AS first_completed_transaction_date,
    max(transaction_date) AS last_completed_transaction_date
FROM transactions
WHERE status = 'Completed'
GROUP BY customer_id
ORDER BY total_customer_revenue DESC, customer_id;

-- API Query: Transaction activity aggregation
-- Customer and transaction identifiers are excluded from this endpoint.
SELECT
    date_trunc('day', transactions.transaction_date)::DATE AS transaction_date,
    branches.branch_id,
    branches.branch_name,
    transactions.channel,
    transactions.payment_method,
    count(DISTINCT transactions.transaction_id) AS completed_transactions,
    sum(transactions.final_amount) AS total_revenue
FROM transactions
JOIN branches USING (branch_id)
WHERE transactions.status = 'Completed'
GROUP BY transaction_date, branches.branch_id, branches.branch_name,
         transactions.channel, transactions.payment_method
ORDER BY transaction_date DESC, branches.branch_id,
         transactions.channel, transactions.payment_method;

-- Validation: Compare product/service line subtotals to transaction revenue.
-- This is a reconciliation check, not an alternative revenue definition.
-- Repeated item rows are retained; they are not deduplicated.
WITH line_totals AS (
    SELECT
        transaction_id,
        sum(subtotal) AS all_item_subtotal,
        sum(subtotal) FILTER (WHERE upper(item_type) = 'PRODUCT')
            AS product_item_subtotal,
        sum(subtotal) FILTER (WHERE upper(item_type) = 'SERVICE')
            AS service_item_subtotal
    FROM transaction_items
    GROUP BY transaction_id
)
SELECT
    count(*) AS completed_transactions,
    sum(transactions.final_amount) AS transaction_final_amount,
    sum(line_totals.all_item_subtotal) AS all_item_subtotals,
    sum(line_totals.product_item_subtotal) AS product_item_subtotals,
    sum(line_totals.service_item_subtotal) AS service_item_subtotals,
    count(*) FILTER (
        WHERE line_totals.transaction_id IS NULL
    ) AS transactions_without_item_rows,
    count(*) FILTER (
        WHERE line_totals.all_item_subtotal <> transactions.final_amount
    ) AS transactions_with_line_subtotal_mismatch
FROM transactions
LEFT JOIN line_totals USING (transaction_id)
WHERE transactions.status = 'Completed';
