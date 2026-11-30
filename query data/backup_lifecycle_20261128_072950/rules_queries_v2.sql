
-- =========================================================
-- CUSTOMER & REVENUE INTELLIGENCE DASHBOARD
-- SQL BUSINESS RULES
-- Database: DuckDB
-- Reference Date: 2026-06-29
-- =========================================================


-- =========================================================
-- 1. CUSTOMER LIFECYCLE
-- Menentukan tahapan kehidupan customer
-- =========================================================

CREATE OR REPLACE TABLE customer_lifecycle AS

WITH customer_data AS (

    SELECT
        c.customer_id,
        c.full_name,
        c.registration_date,
        c.membership_tier,
        c.membership_status,

        COUNT(t.transaction_id) AS total_transactions,

        COALESCE(SUM(t.final_amount), 0) AS total_spend,

        MAX(t.transaction_date) AS last_purchase_date,

        DATE_DIFF(
            'day',
            MAX(t.transaction_date),
            DATE '2026-06-29'
        ) AS days_since_purchase

    FROM crm_customers c

    LEFT JOIN transactions t
        ON c.customer_id = t.customer_id
        AND LOWER(TRIM(t.status)) IN
            ('completed', 'success', 'paid')

    GROUP BY
        c.customer_id,
        c.full_name,
        c.registration_date,
        c.membership_tier,
        c.membership_status
)

SELECT
    *,

    CASE
        WHEN total_transactions = 0
            THEN 'New Customer'

        WHEN days_since_purchase <= 30
            THEN 'Active Customer'

        WHEN days_since_purchase <= 90
            THEN 'At Risk Customer'

        WHEN days_since_purchase <= 150
            THEN 'Dormant Customer'

        ELSE 'Lost Customer'
    END AS lifecycle_stage

FROM customer_data;


-- =========================================================
-- 2. CUSTOMER CHURN RISK
-- Mengidentifikasi risiko customer berhenti bertransaksi
-- =========================================================

CREATE OR REPLACE TABLE customer_churn_risk AS

WITH customer_data AS (

    SELECT
        c.customer_id,
        c.full_name,

        COUNT(t.transaction_id) AS total_transactions,

        COALESCE(SUM(t.final_amount), 0) AS total_spend,

        MAX(t.transaction_date) AS last_purchase_date,

        DATE_DIFF(
            'day',
            MAX(t.transaction_date),
            DATE '2026-06-29'
        ) AS days_since_purchase

    FROM crm_customers c

    LEFT JOIN transactions t
        ON c.customer_id = t.customer_id
        AND LOWER(TRIM(t.status)) IN
            ('completed', 'success', 'paid')

    GROUP BY
        c.customer_id,
        c.full_name
)

SELECT
    *,

    CASE
        WHEN total_transactions = 0
            THEN 'High'

        WHEN days_since_purchase > 150
            THEN 'High'

        WHEN days_since_purchase > 90
            THEN 'Medium'

        WHEN days_since_purchase > 60
            THEN 'Low'

        ELSE 'Low'
    END AS churn_risk,

    CASE
        WHEN total_transactions = 0
            THEN 100

        WHEN days_since_purchase > 150
            THEN 90

        WHEN days_since_purchase > 90
            THEN 70

        WHEN days_since_purchase > 60
            THEN 40

        ELSE 10
    END AS churn_score

FROM customer_data;


-- =========================================================
-- 3. CUSTOMER CLV
-- Menghitung Customer Lifetime Value
-- =========================================================

CREATE OR REPLACE TABLE customer_clv AS

WITH customer_revenue AS (

    SELECT
        c.customer_id,
        c.full_name,
        c.membership_tier,

        COUNT(t.transaction_id) AS total_transactions,

        COALESCE(SUM(t.final_amount), 0) AS total_revenue,

        COALESCE(
            AVG(t.final_amount),
            0
        ) AS average_transaction_value

    FROM crm_customers c

    LEFT JOIN transactions t
        ON c.customer_id = t.customer_id
        AND LOWER(TRIM(t.status)) IN
            ('completed', 'success', 'paid')

    GROUP BY
        c.customer_id,
        c.full_name,
        c.membership_tier
)

SELECT
    *,

    CASE
        WHEN total_transactions = 0
            THEN 0

        ELSE total_revenue
    END AS historical_clv,

    CASE
        WHEN total_revenue >= 10000000
            THEN 'High Value'

        WHEN total_revenue >= 3000000
            THEN 'Medium Value'

        ELSE 'Low Value'
    END AS clv_segment

FROM customer_revenue;


-- =========================================================
-- 4. CUSTOMER RFM
-- Recency, Frequency, Monetary
-- =========================================================

CREATE OR REPLACE TABLE customer_rfm AS

WITH customer_metrics AS (

    SELECT
        c.customer_id,
        c.full_name,

        DATE_DIFF(
            'day',
            MAX(t.transaction_date),
            DATE '2026-06-29'
        ) AS recency,

        COUNT(t.transaction_id) AS frequency,

        COALESCE(
            SUM(t.final_amount),
            0
        ) AS monetary

    FROM crm_customers c

    LEFT JOIN transactions t
        ON c.customer_id = t.customer_id
        AND LOWER(TRIM(t.status)) IN
            ('completed', 'success', 'paid')

    GROUP BY
        c.customer_id,
        c.full_name
),

rfm_scores AS (

    SELECT
        *,

        NTILE(5) OVER (
            ORDER BY recency DESC NULLS FIRST
        ) AS recency_score,

        NTILE(5) OVER (
            ORDER BY frequency ASC
        ) AS frequency_score,

        NTILE(5) OVER (
            ORDER BY monetary ASC
        ) AS monetary_score

    FROM customer_metrics
)

SELECT
    *,

    recency_score
        + frequency_score
        + monetary_score AS rfm_score,

    CASE
        WHEN frequency = 0
            THEN 'No Purchase'

        WHEN recency_score >= 4
            AND frequency_score >= 4
            AND monetary_score >= 4
            THEN 'Champions'

        WHEN recency_score >= 3
            AND frequency_score >= 3
            THEN 'Loyal Customers'

        WHEN recency_score <= 2
            AND monetary_score >= 4
            THEN 'At Risk High Value'

        WHEN recency_score <= 2
            THEN 'Needs Attention'

        ELSE 'Potential Loyalist'
    END AS rfm_segment

FROM rfm_scores;


-- =========================================================
-- 5. CUSTOMER PRODUCT ELIGIBILITY
-- Menentukan kelayakan menerima penawaran
-- =========================================================

CREATE OR REPLACE TABLE customer_product_eligibility AS

WITH consent_data AS (

    SELECT
        customer_id,

        COALESCE(consent_email, FALSE)
        OR COALESCE(consent_sms, FALSE)
        OR COALESCE(consent_whatsapp, FALSE)
        OR COALESCE(consent_push, FALSE)
        AS has_channel_permission,

        COALESCE(consent_personalization, FALSE)
        AS consent_personalization

    FROM customer_consents
),

campaign_data AS (

    SELECT
        customer_id,

        COUNT(*) FILTER (
            WHERE exposure_date >= DATE_TRUNC(
                'month',
                DATE '2026-06-29'
            )
            AND exposure_date <= DATE '2026-06-29'
        ) AS campaign_this_month

    FROM campaign_history

    GROUP BY customer_id
),

complaint_data AS (

    SELECT
        customer_id,

        COUNT(*) FILTER (
            WHERE LOWER(TRIM(status))
                NOT IN ('resolved', 'closed')
        ) AS open_complaints

    FROM complaints

    GROUP BY customer_id
)

SELECT
    c.customer_id,
    c.full_name,
    c.membership_tier,

    COALESCE(co.has_channel_permission, FALSE)
        AS has_channel_permission,

    COALESCE(co.consent_personalization, FALSE)
        AS consent_personalization,

    COALESCE(ca.campaign_this_month, 0)
        AS campaign_this_month,

    COALESCE(cp.open_complaints, 0)
        AS open_complaints,

    CASE
        WHEN COALESCE(cp.open_complaints, 0) > 0
            THEN FALSE

        WHEN COALESCE(co.has_channel_permission, FALSE) = FALSE
            THEN FALSE

        WHEN COALESCE(ca.campaign_this_month, 0) >= 1
            THEN FALSE

        ELSE TRUE
    END AS campaign_eligible,

    CASE
        WHEN COALESCE(cp.open_complaints, 0) > 0
            THEN 'Complaint Priority'

        WHEN COALESCE(co.has_channel_permission, FALSE) = FALSE
            THEN 'No Communication Permission'

        WHEN COALESCE(ca.campaign_this_month, 0) >= 1
            THEN 'Monthly Campaign Limit'

        WHEN COALESCE(co.consent_personalization, FALSE) = FALSE
            THEN 'Generic Campaign Only'

        ELSE 'Eligible for Personalized Campaign'
    END AS eligibility_reason

FROM crm_customers c

LEFT JOIN consent_data co
    ON c.customer_id = co.customer_id

LEFT JOIN campaign_data ca
    ON c.customer_id = ca.customer_id

LEFT JOIN complaint_data cp
    ON c.customer_id = cp.customer_id;


-- =========================================================
-- 6. CUSTOMER ACTION INPUT
-- Menggabungkan seluruh hasil business rules
-- =========================================================

CREATE OR REPLACE TABLE customer_action_input AS

SELECT
    c.customer_id,
    c.full_name,
    c.membership_tier,

    l.lifecycle_stage,

    ch.churn_risk,
    ch.churn_score,

    cl.historical_clv,
    cl.clv_segment,

    r.rfm_segment,
    r.rfm_score,

    e.campaign_eligible,
    e.eligibility_reason,

    e.open_complaints,

    CASE

        -- 1. Keluhan terbuka harus ditangani terlebih dahulu.
        WHEN e.open_complaints > 0
            THEN 'Complaint Resolution'

        -- 2. High churn + CLV tinggi menjadi tugas review internal.
        --    Ini bukan izin untuk mengirim campaign atau menghubungi pelanggan.
        WHEN ch.churn_risk = 'High'
            AND cl.clv_segment = 'High Value'
            THEN 'Relationship Manager Review'

        -- 3. Pelanggan baru hanya diarahkan ke onboarding
        --    jika memenuhi syarat komunikasi/campaign.
        WHEN l.lifecycle_stage = 'New Customer'
            AND e.campaign_eligible = TRUE
            THEN 'Customer Onboarding'

        -- 4. Win-back hanya diberikan kepada pelanggan
        --    yang memenuhi campaign eligibility.
        WHEN ch.churn_risk = 'High'
            AND cl.clv_segment <> 'High Value'
            AND e.campaign_eligible = TRUE
            THEN 'Win-back Campaign'

        -- 5. Pelanggan eligible lainnya masuk retention.
        WHEN e.campaign_eligible = TRUE
            THEN 'Retention Campaign'

        -- 6. Selain kondisi di atas tidak diberi campaign/action.
        ELSE 'No Action'

    END AS recommended_action,

    CASE

        WHEN e.open_complaints > 0
            THEN 'Critical'

        WHEN ch.churn_risk = 'High'
            AND cl.clv_segment = 'High Value'
            THEN 'High'

        WHEN ch.churn_risk = 'High'
            AND e.campaign_eligible = TRUE
            THEN 'High'

        WHEN l.lifecycle_stage = 'New Customer'
            AND e.campaign_eligible = TRUE
            THEN 'Normal'

        WHEN e.campaign_eligible = TRUE
            THEN 'Normal'

        ELSE 'Low'

    END AS action_priority

FROM crm_customers c

LEFT JOIN customer_lifecycle l
    ON c.customer_id = l.customer_id

LEFT JOIN customer_churn_risk ch
    ON c.customer_id = ch.customer_id

LEFT JOIN customer_clv cl
    ON c.customer_id = cl.customer_id

LEFT JOIN customer_rfm r
    ON c.customer_id = r.customer_id

LEFT JOIN customer_product_eligibility e
    ON c.customer_id = e.customer_id;
