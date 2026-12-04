
-- =========================================================
-- CUSTOMER ACTION + RENEWAL INTEGRATION
-- Database: hasil.duckdb
-- =========================================================

CREATE SCHEMA IF NOT EXISTS renewal;

CREATE OR REPLACE TABLE
renewal.customer_action_recommendations AS

SELECT
    a.customer_id,
    a.full_name,

    -- CUSTOMER PROFILE
    a.membership_tier,
    a.lifecycle_stage,
    a.churn_risk,
    a.churn_score,

    -- CUSTOMER VALUE
    a.historical_clv,
    a.clv_segment,

    -- RFM
    a.rfm_segment,
    a.rfm_score,

    -- CAMPAIGN ELIGIBILITY
    a.campaign_eligible,
    a.eligibility_reason,

    -- COMPLAINT
    a.open_complaints,

    -- ORIGINAL ACTION
    a.recommended_action AS original_action,
    a.action_priority,

    -- RENEWAL PROFILE
    r.last_purchase,
    r.expires_on,
    r.elapsed,
    r.days_left,
    r.segment AS renewal_segment,

    -- RENEWAL ECONOMICS
    r.p_return,
    r.mean_return_spend,
    r.expected_revenue_rp,
    r.expected_value_rp,

    -- RENEWAL STATUS
    r.reason_code AS renewal_reason,
    r.selected_action AS renewal_action,
    r.selected_channel,

    -- FINAL RECOMMENDATION
    CASE

        WHEN a.open_complaints > 0
            THEN 'Complaint Resolution'

        WHEN r.selected_action = 'RENEWAL_REMINDER'
             AND a.campaign_eligible = TRUE
            THEN 'Renewal Reminder'

        WHEN a.recommended_action =
             'Relationship Manager Review'
            THEN 'Relationship Manager Review'

        WHEN a.recommended_action = 'Win-back Campaign'
             AND a.campaign_eligible = TRUE
            THEN 'Win-back Campaign'

        WHEN a.recommended_action = 'Retention Campaign'
             AND a.campaign_eligible = TRUE
            THEN 'Retention Campaign'

        ELSE 'No Action'

    END AS final_recommended_action,

    -- EXECUTION STATUS
   
CASE

    WHEN a.open_complaints > 0
        THEN 'SERVICE_REQUIRED'

    -- Pemeriksaan internal tidak sama
    -- dengan pengiriman campaign
    WHEN a.recommended_action =
         'Relationship Manager Review'
        THEN 'INTERNAL_REVIEW'

    -- Renewal terpilih tetapi tidak eligible
    WHEN r.selected_action = 'RENEWAL_REMINDER'
         AND a.campaign_eligible = FALSE
        THEN 'CAMPAIGN_BLOCKED'

    WHEN r.selected_action = 'RENEWAL_REMINDER'
         AND a.campaign_eligible = TRUE
        THEN 'READY_FOR_RENEWAL_REVIEW'

    WHEN a.campaign_eligible = FALSE
        THEN 'CAMPAIGN_BLOCKED'

    WHEN a.campaign_eligible = TRUE
        THEN 'CAMPAIGN_ELIGIBLE'

    ELSE 'NO_ACTION_REQUIRED'

END AS execution_status

FROM customer_action_input a

LEFT JOIN renewal.decisions r
    ON a.customer_id = r.customer_id;


-- =========================================================
-- VALIDATION 1: TOTAL CUSTOMER
-- =========================================================

SELECT
    COUNT(*) AS total_rows,
    COUNT(DISTINCT customer_id) AS unique_customers
FROM renewal.customer_action_recommendations;


-- =========================================================
-- VALIDATION 2: FINAL ACTION DISTRIBUTION
-- =========================================================

SELECT
    final_recommended_action,
    execution_status,
    COUNT(*) AS total_customers

FROM renewal.customer_action_recommendations

GROUP BY ALL

ORDER BY total_customers DESC;


-- =========================================================
-- VALIDATION 3: RENEWAL CUSTOMERS
-- =========================================================

SELECT
    renewal_segment,
    elapsed,
    COUNT(*) AS total_customers

FROM renewal.customer_action_recommendations

WHERE final_recommended_action = 'Renewal Reminder'

GROUP BY ALL

ORDER BY renewal_segment, elapsed;


-- =========================================================
-- VALIDATION 4: DUPLICATE CUSTOMER
-- =========================================================

SELECT
    customer_id,
    COUNT(*) AS total

FROM renewal.customer_action_recommendations

GROUP BY customer_id

HAVING COUNT(*) > 1;
