-- V-TEKI Customer Intelligence and Customer 360
-- Customer-level joins are kept at their source grain. Transaction totals are
-- calculated from transaction headers before joining any line-item summaries.

-- KPI: Customer overview summary
SELECT
    (SELECT count(*) FROM crm_customers) AS total_customers,
    (
        SELECT count(*)
        FROM crm_customers
        WHERE membership_status = 'Active'
    ) AS active_membership_customers,
    (
        SELECT coalesce(sum(final_amount), 0)
        FROM transactions
        WHERE status = 'Completed'
    ) AS total_completed_customer_spending,
    (
        SELECT count(DISTINCT transaction_id)
        FROM transactions
        WHERE status = 'Completed'
    ) AS completed_transactions,
    (
        SELECT avg(CLV)
        FROM hasil_clv_per_pelanggan
    ) AS average_stored_clv,
    (
        SELECT sum(CLV)
        FROM hasil_clv_per_pelanggan
    ) AS total_stored_clv;

-- KPI: Customer new registration count
SELECT count(*) AS new_customers_in_period
FROM crm_customers
WHERE TRUE;

-- KPI: Customer membership distribution
SELECT
    membership_tier,
    membership_status,
    count(*) AS customers
FROM crm_customers
GROUP BY membership_tier, membership_status
ORDER BY membership_tier, membership_status;

-- KPI: Customer acquisition trend
SELECT
    date_trunc('month', registration_date)::DATE AS registration_month,
    count(*) AS new_customers
FROM crm_customers
GROUP BY date_trunc('month', registration_date)::DATE
ORDER BY registration_month;

-- KPI: Customer churn class distribution
SELECT
    churn_pred,
    count(*) AS scored_customers,
    avg(churn_prob) AS average_churn_probability
FROM dataset_churn_predicted
GROUP BY churn_pred
ORDER BY churn_pred;

-- KPI: Customer revenue contribution
WITH customer_spend AS (
    SELECT
        customer_id,
        count(DISTINCT transaction_id) AS completed_transactions,
        sum(final_amount) AS completed_spending
    FROM transactions
    WHERE status = 'Completed'
    GROUP BY customer_id
),
overall_spend AS (
    SELECT sum(final_amount) AS total_completed_spending
    FROM transactions
    WHERE status = 'Completed'
)
SELECT
    crm_customers.customer_id,
    crm_customers.full_name AS customer_name,
    customer_spend.completed_transactions,
    customer_spend.completed_spending,
    customer_spend.completed_spending::DOUBLE
        / NULLIF(overall_spend.total_completed_spending, 0) AS revenue_contribution
FROM customer_spend
JOIN crm_customers USING (customer_id)
CROSS JOIN overall_spend
ORDER BY completed_spending DESC, crm_customers.customer_id
LIMIT 10;

-- KPI: Customer transacting customers by branch
SELECT
    branches.branch_id,
    branches.branch_name,
    count(DISTINCT transactions.customer_id) AS transacting_customers
FROM transactions
JOIN branches USING (branch_id)
WHERE transactions.status = 'Completed'
GROUP BY branches.branch_id, branches.branch_name
ORDER BY transacting_customers DESC, branches.branch_id;

-- KPI: Customer directory
WITH ranked_features AS (
    SELECT
        customer_id,
        recency,
        frequency,
        monetary,
        ntile(5) OVER (ORDER BY recency DESC, customer_id) AS recency_rank,
        ntile(5) OVER (ORDER BY frequency, customer_id) AS frequency_rank,
        ntile(5) OVER (ORDER BY monetary, customer_id) AS monetary_rank
    FROM dataset_churn_features
    WHERE recency IS NOT NULL
      AND frequency IS NOT NULL
      AND monetary IS NOT NULL
),
descriptive_rfm AS (
    SELECT
        customer_id,
        recency,
        frequency,
        monetary,
        recency_rank + frequency_rank + monetary_rank AS descriptive_rfm_score
    FROM ranked_features
),
transaction_summary AS (
    SELECT
        customer_id,
        count(DISTINCT transaction_id) AS completed_transactions,
        sum(final_amount) AS completed_spending,
        max(transaction_date) AS last_transaction_date
    FROM transactions
    WHERE status = 'Completed'
    GROUP BY customer_id
),
last_transaction AS (
    SELECT customer_id, branch_id, branch_name
    FROM (
        SELECT
            transactions.customer_id,
            transactions.branch_id,
            branches.branch_name,
            row_number() OVER (
                PARTITION BY transactions.customer_id
                ORDER BY transactions.transaction_date DESC, transactions.transaction_id DESC
            ) AS row_number
        FROM transactions
        LEFT JOIN branches USING (branch_id)
        WHERE transactions.status = 'Completed'
    ) ranked
    WHERE row_number = 1
)
SELECT
    crm_customers.customer_id,
    crm_customers.full_name AS customer_name,
    crm_customers.membership_tier,
    crm_customers.membership_status,
    crm_customers.registration_date AS customer_since,
    last_transaction.branch_id AS last_transaction_branch_id,
    last_transaction.branch_name AS last_transaction_branch,
    transaction_summary.completed_transactions,
    transaction_summary.completed_spending AS historical_spending,
    transaction_summary.last_transaction_date,
    hasil_clv_per_pelanggan.CLV AS stored_clv,
    descriptive_rfm.recency AS stored_recency,
    descriptive_rfm.frequency AS stored_frequency,
    descriptive_rfm.monetary AS stored_monetary,
    descriptive_rfm.descriptive_rfm_score,
    dataset_churn_predicted.churn_pred,
    dataset_churn_predicted.churn_prob
FROM crm_customers
LEFT JOIN transaction_summary USING (customer_id)
LEFT JOIN last_transaction USING (customer_id)
LEFT JOIN hasil_clv_per_pelanggan USING (customer_id)
LEFT JOIN descriptive_rfm USING (customer_id)
LEFT JOIN dataset_churn_predicted USING (customer_id);

-- KPI: Customer profile summary
WITH customer_spend AS (
    SELECT
        customer_id,
        count(DISTINCT transaction_id) AS completed_transactions,
        sum(final_amount) AS historical_spending,
        avg(final_amount) AS average_transaction_value,
        max(transaction_date) AS last_transaction_date
    FROM transactions
    WHERE status = 'Completed'
    GROUP BY customer_id
),
last_transaction AS (
    SELECT customer_id, branch_id, branch_name
    FROM (
        SELECT
            transactions.customer_id,
            transactions.branch_id,
            branches.branch_name,
            row_number() OVER (
                PARTITION BY transactions.customer_id
                ORDER BY transactions.transaction_date DESC, transactions.transaction_id DESC
            ) AS row_number
        FROM transactions
        LEFT JOIN branches USING (branch_id)
        WHERE transactions.status = 'Completed'
    ) ranked
    WHERE row_number = 1
),
overall_spend AS (
    SELECT sum(final_amount) AS total_completed_spending
    FROM transactions
    WHERE status = 'Completed'
)
SELECT
    crm_customers.customer_id,
    crm_customers.full_name AS customer_name,
    crm_customers.membership_tier,
    crm_customers.membership_status,
    crm_customers.registration_date AS customer_since,
    last_transaction.branch_id AS last_transaction_branch_id,
    last_transaction.branch_name AS last_transaction_branch,
    customer_spend.completed_transactions,
    customer_spend.historical_spending,
    customer_spend.average_transaction_value,
    customer_spend.last_transaction_date,
    hasil_clv_per_pelanggan.CLV AS stored_clv,
    customer_spend.historical_spending::DOUBLE
        / NULLIF(overall_spend.total_completed_spending, 0) AS revenue_contribution,
    dataset_churn_features.recency AS stored_recency,
    dataset_churn_features.frequency AS stored_frequency,
    dataset_churn_features.monetary AS stored_monetary,
    dataset_churn_predicted.churn_pred,
    dataset_churn_predicted.churn_prob
FROM crm_customers
LEFT JOIN customer_spend USING (customer_id)
LEFT JOIN last_transaction USING (customer_id)
LEFT JOIN overall_spend ON TRUE
LEFT JOIN hasil_clv_per_pelanggan USING (customer_id)
LEFT JOIN dataset_churn_features USING (customer_id)
LEFT JOIN dataset_churn_predicted USING (customer_id)
WHERE crm_customers.customer_id = ?;

-- KPI: Customer membership history
SELECT
    membership_tier,
    effective_date AS membership_start,
    end_date AS membership_end,
    is_current,
    change_reason
FROM membership_history
WHERE customer_id = ?
ORDER BY effective_date DESC;

-- KPI: Customer transactions
WITH item_totals AS (
    SELECT
        transaction_id,
        sum(quantity) AS number_of_items
    FROM transaction_items
    GROUP BY transaction_id
)
SELECT
    transactions.transaction_id,
    transactions.transaction_date,
    transactions.branch_id,
    branches.branch_name,
    transactions.status AS transaction_status,
    transactions.total_amount,
    transactions.discount_amount,
    transactions.final_amount,
    coalesce(item_totals.number_of_items, 0) AS number_of_items
FROM transactions
LEFT JOIN branches USING (branch_id)
LEFT JOIN item_totals USING (transaction_id)
WHERE transactions.customer_id = ?
ORDER BY transactions.transaction_date DESC, transactions.transaction_id DESC;

-- KPI: Customer transaction items
SELECT
    transaction_items.item_type,
    transaction_items.item_code,
    transaction_items.item_name,
    CASE
        WHEN upper(transaction_items.item_type) = 'PRODUCT' THEN products.category
        WHEN upper(transaction_items.item_type) = 'SERVICE' THEN services.category
        ELSE NULL
    END AS category,
    transaction_items.quantity,
    transaction_items.unit_price,
    transaction_items.subtotal
FROM transactions
JOIN transaction_items USING (transaction_id)
LEFT JOIN products
  ON upper(transaction_items.item_type) = 'PRODUCT'
 AND products.product_id = transaction_items.item_code
LEFT JOIN services
  ON upper(transaction_items.item_type) = 'SERVICE'
 AND services.service_id = transaction_items.item_code
WHERE transactions.customer_id = ?
  AND transactions.transaction_id = ?
ORDER BY transaction_items.item_type, transaction_items.item_code, transaction_items.item_name;

-- KPI: Customer purchased products
SELECT
    products.product_id,
    products.product_name,
    products.category,
    sum(transaction_items.quantity) AS quantity_purchased,
    sum(transaction_items.subtotal) AS total_spending,
    max(transactions.transaction_date) AS last_purchased
FROM transactions
JOIN transaction_items USING (transaction_id)
JOIN products
  ON products.product_id = transaction_items.item_code
WHERE transactions.customer_id = ?
  AND transactions.status = 'Completed'
  AND upper(transaction_items.item_type) = 'PRODUCT'
GROUP BY products.product_id, products.product_name, products.category
ORDER BY total_spending DESC, products.product_id;

-- KPI: Customer interactions
SELECT
    'CAMPAIGN' AS interaction_type,
    campaign_history.exposure_date AS interaction_date,
    campaign_history.campaign_name AS activity,
    campaign_history.channel,
    campaign_history.responded,
    campaign_history.converted
FROM campaign_history
WHERE campaign_history.customer_id = ?
UNION ALL
SELECT
    'DIGITAL' AS interaction_type,
    digital_interactions.activity_date AS interaction_date,
    digital_interactions.activity_type AS activity,
    digital_interactions.channel,
    NULL::BOOLEAN AS responded,
    NULL::BOOLEAN AS converted
FROM digital_interactions
WHERE digital_interactions.customer_id = ?
ORDER BY interaction_date DESC, interaction_type, channel;

-- KPI: CRM customer private profile
SELECT
    crm_customers.customer_id,
    crm_customers.phone,
    crm_customers.email,
    crm_customers.birth_date,
    crm_customers.gender,
    crm_customers.city
FROM crm_customers
WHERE crm_customers.customer_id = ?;

-- KPI: CRM customer consent
SELECT
    consent_email,
    consent_sms,
    consent_whatsapp,
    consent_push,
    consent_personalization
FROM customer_consents
WHERE customer_id = ?;

-- KPI: CRM customer complaints
SELECT
    ticket_id,
    category,
    opened_date,
    resolved_date,
    status,
    priority
FROM complaints
WHERE customer_id = ?
ORDER BY opened_date DESC, ticket_id;

-- KPI: CRM customer source identities
SELECT source_system, source_id, registered_at
FROM customer_identities
WHERE customer_id = ?
ORDER BY source_system, source_id;
