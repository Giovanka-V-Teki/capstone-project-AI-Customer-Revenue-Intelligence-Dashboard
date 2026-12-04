-- V-TEKI Product Analytics
-- Product measures use transaction_items rows where item_type='PRODUCT',
-- joined to completed transactions and products.product_id. Line subtotal is
-- the observed item-level amount; it is not assumed to equal final_amount
-- until the reconciliation query in sales.sql is reviewed.

-- KPI: Total active products
SELECT count(*) AS total_active_products
FROM products
WHERE is_active = true;

-- KPI: Product and service catalog summary
WITH catalog AS (
    SELECT 'PRODUCT' AS item_type, category, is_active
    FROM products
    UNION ALL
    SELECT 'SERVICE' AS item_type, category, is_active
    FROM services
)
SELECT
    count(*) FILTER (WHERE item_type = 'PRODUCT') AS total_products,
    count(*) FILTER (WHERE item_type = 'PRODUCT' AND is_active) AS total_active_products,
    count(*) FILTER (WHERE item_type = 'PRODUCT' AND NOT is_active) AS total_inactive_products,
    count(*) FILTER (WHERE item_type = 'SERVICE') AS total_services,
    count(DISTINCT category) FILTER (WHERE item_type = 'PRODUCT') AS product_categories
FROM catalog;

-- KPI: Product sales summary
SELECT
    coalesce(sum(transaction_items.quantity), 0) AS total_units_sold,
    coalesce(sum(transaction_items.subtotal), 0) AS product_item_revenue,
    count(DISTINCT transactions.transaction_id) AS transactions_with_product_sales
FROM transaction_items
JOIN transactions USING (transaction_id)
WHERE upper(transaction_items.item_type) = 'PRODUCT'
  AND transactions.status = 'Completed';

-- KPI: Product catalogue with sales
WITH item_sales AS (
    SELECT
        upper(transaction_items.item_type) AS item_type,
        transaction_items.item_code,
        sum(transaction_items.quantity) AS units_sold,
        sum(transaction_items.subtotal) AS item_revenue,
        count(DISTINCT transactions.transaction_id) AS transaction_count
    FROM transaction_items
    JOIN transactions USING (transaction_id)
    WHERE 1 = 1
      AND transactions.status = 'Completed'
      AND upper(transaction_items.item_type) IN ('PRODUCT', 'SERVICE')
    GROUP BY upper(transaction_items.item_type), transaction_items.item_code
)
SELECT
    products.product_id AS item_id,
    products.product_name AS item_name,
    products.category,
    products.price,
    products.is_active,
    'PRODUCT' AS item_type,
    coalesce(item_sales.units_sold, 0) AS units_sold,
    coalesce(item_sales.item_revenue, 0) AS item_revenue,
    coalesce(item_sales.transaction_count, 0) AS transaction_count
FROM products
LEFT JOIN item_sales
  ON item_sales.item_type = 'PRODUCT'
 AND item_sales.item_code = products.product_id
UNION ALL
SELECT
    services.service_id AS item_id,
    services.service_name AS item_name,
    services.category,
    services.price,
    services.is_active,
    'SERVICE' AS item_type,
    coalesce(item_sales.units_sold, 0) AS units_sold,
    coalesce(item_sales.item_revenue, 0) AS item_revenue,
    coalesce(item_sales.transaction_count, 0) AS transaction_count
FROM services
LEFT JOIN item_sales
  ON item_sales.item_type = 'SERVICE'
 AND item_sales.item_code = services.service_id;

-- KPI: Product revenue (item subtotal) and sales volume
SELECT
    products.product_id,
    products.product_name,
    products.category,
    products.is_active,
    sum(transaction_items.subtotal) AS product_item_revenue,
    sum(transaction_items.quantity) AS units_sold,
    count(DISTINCT transactions.transaction_id) AS purchasing_transactions
FROM transaction_items
JOIN transactions USING (transaction_id)
JOIN products ON products.product_id = transaction_items.item_code
WHERE upper(transaction_items.item_type) = 'PRODUCT'
  AND transactions.status = 'Completed'
GROUP BY products.product_id, products.product_name, products.category, products.is_active
ORDER BY product_item_revenue DESC, products.product_id;

-- KPI: Product category performance
SELECT
    products.category,
    sum(transaction_items.subtotal) AS product_item_revenue,
    sum(transaction_items.quantity) AS units_sold,
    count(DISTINCT transactions.transaction_id) AS purchasing_transactions,
    count(DISTINCT transactions.customer_id) AS purchasing_customers
FROM transaction_items
JOIN transactions USING (transaction_id)
JOIN products ON products.product_id = transaction_items.item_code
WHERE upper(transaction_items.item_type) = 'PRODUCT'
  AND transactions.status = 'Completed'
GROUP BY products.category
ORDER BY product_item_revenue DESC, products.category;

-- KPI: Product performance ranking
-- Includes catalog products with no qualifying sales, ranked last.
WITH product_sales AS (
    SELECT
        transaction_items.item_code AS product_id,
        sum(transaction_items.subtotal) AS product_item_revenue,
        sum(transaction_items.quantity) AS units_sold,
        count(DISTINCT transactions.transaction_id) AS purchasing_transactions
    FROM transaction_items
    JOIN transactions USING (transaction_id)
    WHERE upper(transaction_items.item_type) = 'PRODUCT'
      AND transactions.status = 'Completed'
    GROUP BY transaction_items.item_code
)
SELECT
    products.product_id,
    products.product_name,
    products.category,
    products.is_active,
    coalesce(product_sales.product_item_revenue, 0) AS product_item_revenue,
    coalesce(product_sales.units_sold, 0) AS units_sold,
    coalesce(product_sales.purchasing_transactions, 0) AS purchasing_transactions,
    rank() OVER (
        ORDER BY coalesce(product_sales.product_item_revenue, 0) DESC
    ) AS revenue_rank
FROM products
LEFT JOIN product_sales USING (product_id)
ORDER BY revenue_rank, products.product_id;

-- KPI: Product performance by branch
SELECT
    branches.branch_id,
    branches.branch_name,
    products.product_id,
    products.product_name,
    products.category,
    sum(transaction_items.subtotal) AS product_item_revenue,
    sum(transaction_items.quantity) AS units_sold,
    count(DISTINCT transactions.transaction_id) AS purchasing_transactions
FROM transaction_items
JOIN transactions USING (transaction_id)
JOIN branches USING (branch_id)
JOIN products ON products.product_id = transaction_items.item_code
WHERE upper(transaction_items.item_type) = 'PRODUCT'
  AND transactions.status = 'Completed'
GROUP BY branches.branch_id, branches.branch_name,
         products.product_id, products.product_name, products.category
ORDER BY branches.branch_id, product_item_revenue DESC, products.product_id;

-- KPI: Product revenue comparison
WITH product_sales AS (
    SELECT
        transaction_items.item_code AS product_id,
        sum(transaction_items.subtotal) AS product_item_revenue
    FROM transaction_items
    JOIN transactions USING (transaction_id)
    WHERE upper(transaction_items.item_type) = 'PRODUCT'
      AND transactions.status = 'Completed'
    GROUP BY transaction_items.item_code
)
SELECT
    products.product_id,
    products.product_name,
    products.category,
    coalesce(product_sales.product_item_revenue, 0) AS product_item_revenue
FROM products
LEFT JOIN product_sales USING (product_id)
ORDER BY products.product_id;

-- KPI: Customer product purchases by units
SELECT
    transactions.customer_id,
    products.product_id,
    products.product_name,
    sum(transaction_items.quantity) AS units_purchased,
    count(DISTINCT transactions.transaction_id) AS purchasing_transactions
FROM transaction_items
JOIN transactions USING (transaction_id)
JOIN products ON products.product_id = transaction_items.item_code
WHERE upper(transaction_items.item_type) = 'PRODUCT'
  AND transactions.status = 'Completed'
  AND transactions.customer_id IS NOT NULL
GROUP BY transactions.customer_id, products.product_id, products.product_name
ORDER BY units_purchased DESC, transactions.customer_id, products.product_id;

-- KPI: Product sales trend
SELECT
    date_trunc('month', transactions.transaction_date)::DATE AS transaction_month,
    sum(transaction_items.subtotal) AS product_item_revenue,
    sum(transaction_items.quantity) AS units_sold,
    count(DISTINCT transactions.transaction_id) AS purchasing_transactions
FROM transaction_items
JOIN transactions USING (transaction_id)
WHERE upper(transaction_items.item_type) = 'PRODUCT'
  AND transactions.status = 'Completed'
GROUP BY date_trunc('month', transactions.transaction_date)::DATE
ORDER BY transaction_month;

-- KPI: Product affinity
-- Basket universe is completed transactions containing at least one product.
-- Metrics describe observed association and are not causal or recommendation rules.
WITH completed_product_transactions AS (
    SELECT transaction_id, transaction_date, customer_id
    FROM transactions
    WHERE 1 = 1
      AND transactions.status = 'Completed'
),
transaction_products AS (
    SELECT DISTINCT
        completed_product_transactions.transaction_id,
        completed_product_transactions.customer_id,
        transaction_items.item_code AS product_id
    FROM completed_product_transactions
    JOIN transaction_items USING (transaction_id)
    WHERE upper(transaction_items.item_type) = 'PRODUCT'
),
product_transaction_counts AS (
    SELECT product_id, count(*) AS product_transactions
    FROM transaction_products
    GROUP BY product_id
),
product_pairs AS (
    SELECT
        left_product.product_id AS product_id_a,
        right_product.product_id AS product_id_b,
        left_product.transaction_id,
        left_product.customer_id
    FROM transaction_products AS left_product
    JOIN transaction_products AS right_product
      ON right_product.transaction_id = left_product.transaction_id
     AND right_product.product_id > left_product.product_id
),
pair_counts AS (
    SELECT
        product_id_a,
        product_id_b,
        count(*) AS co_purchase_transactions,
        count(DISTINCT customer_id) AS co_purchase_customers
    FROM product_pairs
    GROUP BY product_id_a, product_id_b
),
basket_count AS (
    SELECT count(DISTINCT transaction_id) AS product_transactions
    FROM transaction_products
)
SELECT
    pair_counts.product_id_a,
    product_a.product_name AS product_name_a,
    pair_counts.product_id_b,
    product_b.product_name AS product_name_b,
    pair_counts.co_purchase_transactions,
    pair_counts.co_purchase_customers,
    basket_count.product_transactions,
    product_a_count.product_transactions AS product_a_transactions,
    product_b_count.product_transactions AS product_b_transactions,
    pair_counts.co_purchase_transactions::DOUBLE
        / NULLIF(basket_count.product_transactions, 0) AS support,
    pair_counts.co_purchase_transactions::DOUBLE
        / NULLIF(product_a_count.product_transactions, 0) AS confidence_a_to_b,
    pair_counts.co_purchase_transactions::DOUBLE
        / NULLIF(product_b_count.product_transactions, 0) AS confidence_b_to_a,
    pair_counts.co_purchase_transactions::DOUBLE
        * basket_count.product_transactions
        / NULLIF(
            product_a_count.product_transactions * product_b_count.product_transactions,
            0
        ) AS lift
FROM pair_counts
CROSS JOIN basket_count
JOIN product_transaction_counts AS product_a_count
  ON product_a_count.product_id = pair_counts.product_id_a
JOIN product_transaction_counts AS product_b_count
  ON product_b_count.product_id = pair_counts.product_id_b
JOIN products AS product_a ON product_a.product_id = pair_counts.product_id_a
JOIN products AS product_b ON product_b.product_id = pair_counts.product_id_b
ORDER BY co_purchase_transactions DESC, product_id_a, product_id_b;

-- KPI: Product insights support data
WITH item_sales AS (
    SELECT
        transaction_items.item_code AS product_id,
        sum(transaction_items.subtotal) AS product_item_revenue,
        sum(transaction_items.quantity) AS units_sold,
        count(DISTINCT transactions.transaction_id) AS purchasing_transactions
    FROM transaction_items
    JOIN transactions USING (transaction_id)
    WHERE upper(transaction_items.item_type) = 'PRODUCT'
      AND transactions.status = 'Completed'
    GROUP BY transaction_items.item_code
)
SELECT
    products.product_id,
    products.product_name,
    products.category,
    coalesce(item_sales.product_item_revenue, 0) AS product_item_revenue,
    coalesce(item_sales.units_sold, 0) AS units_sold,
    coalesce(item_sales.purchasing_transactions, 0) AS purchasing_transactions
FROM products
LEFT JOIN item_sales USING (product_id)
ORDER BY product_item_revenue DESC, products.product_id;

-- API query: Product eligibility mapping preview
SELECT
    product_id,
    product_name,
    category
FROM products
ORDER BY category NULLS LAST, product_name, product_id;

-- NOT AVAILABLE: Product eligibility.
-- The audited database has no customer_product_eligibility table or validated
-- eligibility rule/output. Catalog active status is not customer eligibility.

-- Service rows are intentionally excluded from product measures. They map to
-- services.service_id when item_type='SERVICE'; see the relationship audit.
