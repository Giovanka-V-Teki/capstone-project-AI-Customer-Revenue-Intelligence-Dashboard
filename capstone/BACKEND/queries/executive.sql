-- V-TEKI Executive summary
-- Each source is aggregated independently before joining, preventing
-- transaction_items or campaign rows from multiplying transaction revenue.
-- Revenue uses completed transactions.final_amount.
-- Product revenue is transaction_items.subtotal for PRODUCT lines, a separate
-- measure pending item-to-transaction reconciliation.
-- Revenue at Risk, RFM/CLV segments, lifecycle, and renewal opportunity are
-- intentionally excluded because approved definitions/sources are unavailable.
WITH
sales AS (
    SELECT
        sum(final_amount) AS total_revenue,
        count(DISTINCT transaction_id) AS total_transactions,
        sum(final_amount)::DOUBLE
            / NULLIF(count(DISTINCT transaction_id), 0) AS average_transaction_value
    FROM transactions
    WHERE status = 'Completed'
),
marketing AS (
    SELECT
        count(*) AS campaign_exposures,
        count(DISTINCT customer_id) AS unique_campaign_audience,
        count(*) FILTER (WHERE responded = true) AS campaign_responses,
        count(*) FILTER (WHERE converted = true) AS campaign_conversions
    FROM campaign_history
),
customers AS (
    SELECT count(*) AS total_customers
    FROM crm_customers
),
clv AS (
    SELECT
        sum(CLV) AS total_existing_clv,
        avg(CLV) AS average_existing_clv,
        max(CLV) AS maximum_existing_clv
    FROM hasil_clv_per_pelanggan
),
churn AS (
    SELECT
        count(*) FILTER (WHERE churn_pred = 1) AS predicted_churn_customers,
        count(*) AS scored_customers,
        avg(churn_prob) AS average_churn_probability
    FROM dataset_churn_predicted
),
product_items AS (
    SELECT
        sum(transaction_items.subtotal) AS product_item_subtotal_revenue,
        sum(transaction_items.quantity) AS product_units_sold
    FROM transaction_items
    JOIN transactions USING (transaction_id)
    WHERE upper(transaction_items.item_type) = 'PRODUCT'
      AND transactions.status = 'Completed'
)
SELECT
    sales.total_revenue,
    sales.total_transactions,
    sales.average_transaction_value,
    customers.total_customers,
    marketing.campaign_exposures,
    marketing.unique_campaign_audience,
    marketing.campaign_responses,
    marketing.campaign_responses::DOUBLE
        / NULLIF(marketing.campaign_exposures, 0) AS campaign_response_rate_per_exposure,
    marketing.campaign_conversions,
    marketing.campaign_conversions::DOUBLE
        / NULLIF(marketing.campaign_exposures, 0) AS campaign_conversion_rate_per_exposure,
    clv.total_existing_clv,
    clv.average_existing_clv,
    clv.maximum_existing_clv,
    churn.predicted_churn_customers,
    churn.scored_customers,
    churn.average_churn_probability,
    product_items.product_item_subtotal_revenue,
    product_items.product_units_sold
FROM sales
CROSS JOIN marketing
CROSS JOIN customers
CROSS JOIN clv
CROSS JOIN churn
CROSS JOIN product_items;
