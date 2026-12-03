-- V-TEKI CRM Analytics
-- No RFM scores/segments, lifecycle stage, CLV segment, renewal engine output,
-- product eligibility, or approved Revenue-at-Risk definition exists in the
-- audited database/project scripts. Those KPIs are intentionally not inferred.

-- KPI: Total customers and observed membership attributes
-- "Membership status" and "membership tier" are not relabeled as lifecycle.
SELECT
    count(*) AS total_customers,
    count(*) FILTER (WHERE membership_status = 'Active') AS active_membership_customers,
    count(*) FILTER (WHERE membership_status = 'Inactive') AS inactive_membership_customers
FROM crm_customers;

-- KPI: Membership state distribution (supporting descriptive attribute only)
SELECT
    membership_status,
    membership_tier,
    count(*) AS customers
FROM crm_customers
GROUP BY membership_status, membership_tier
ORDER BY membership_status, membership_tier;

-- KPI: Existing CLV results
-- Source: hasil_clv_per_pelanggan.CLV; no CLV recalculation is performed.
SELECT
    count(*) AS customers_with_clv,
    sum(CLV) AS total_existing_clv,
    avg(CLV) AS average_existing_clv,
    median(CLV) AS median_existing_clv,
    min(CLV) AS minimum_existing_clv,
    max(CLV) AS maximum_existing_clv,
    count(*) FILTER (WHERE CLV < 0) AS negative_clv_customers,
    count(*) FILTER (WHERE CLV = 0) AS zero_clv_customers
FROM hasil_clv_per_pelanggan;

-- KPI: Churn prediction class distribution
-- churn_pred is the stored binary model output; this query creates no risk bands.
SELECT
    churn_pred,
    count(*) AS customers,
    avg(churn_prob) AS average_churn_probability,
    min(churn_prob) AS minimum_churn_probability,
    max(churn_prob) AS maximum_churn_probability
FROM dataset_churn_predicted
GROUP BY churn_pred
ORDER BY churn_pred;

-- KPI: Average churn probability
-- Uses the stored prediction output without changing the model.
SELECT
    count(*) AS scored_customers,
    avg(churn_prob) AS average_churn_probability
FROM dataset_churn_predicted;

-- Validation: Compare stored churn outputs by customer_id.
-- Exact floating-point differences are reported separately from material
-- differences over 1e-12; no values or classifications are recalculated.
SELECT
    count(*) AS compared_customers,
    count(*) FILTER (
        WHERE features.churn_probability <> predicted.churn_prob
    ) AS exact_probability_differences,
    count(*) FILTER (
        WHERE abs(features.churn_probability - predicted.churn_prob) > 1e-12
    ) AS probability_differences_over_tolerance,
    max(abs(features.churn_probability - predicted.churn_prob))
        AS maximum_absolute_probability_difference,
    count(*) FILTER (
        WHERE features.churn_prediction IS DISTINCT FROM predicted.churn_pred
    ) AS prediction_class_differences
FROM dataset_churn_features AS features
JOIN dataset_churn_predicted AS predicted USING (customer_id);

-- KPI: Historical month-over-month repeat-customer retention
-- Definition: for each source month, retained customers are purchasers from
-- that month who also purchased in the immediately following calendar month.
-- Denominator is distinct customers with a completed transaction in source
-- month. This is descriptive observed retention, not a renewal decision.
WITH monthly_customers AS (
    SELECT DISTINCT
        date_trunc('month', transaction_date)::DATE AS activity_month,
        customer_id
    FROM transactions
    WHERE status = 'Completed'
),
retention AS (
    SELECT
        prior.activity_month AS cohort_month,
        count(*) AS customers_in_source_month,
        count(*) FILTER (WHERE next_month.customer_id IS NOT NULL)
            AS customers_returning_next_month
    FROM monthly_customers AS prior
    LEFT JOIN monthly_customers AS next_month
      ON next_month.customer_id = prior.customer_id
     AND next_month.activity_month = prior.activity_month + INTERVAL '1 month'
    WHERE prior.activity_month + INTERVAL '1 month' < (
        SELECT date_trunc('month', max(transaction_date))
        FROM transactions
        WHERE status = 'Completed'
    )
    GROUP BY prior.activity_month
)
SELECT
    cohort_month,
    customers_in_source_month,
    customers_returning_next_month,
    customers_returning_next_month::DOUBLE
        / NULLIF(customers_in_source_month, 0) AS next_month_retention_rate
FROM retention
ORDER BY cohort_month;

-- KPI: Complaint status and missing resolution timestamps
-- Audit finding: 397 records have status='Resolved' and resolved_date IS NULL.
SELECT
    status,
    count(*) AS complaint_records,
    count(*) FILTER (WHERE resolved_date IS NULL) AS missing_resolved_date_records
FROM complaints
GROUP BY status
ORDER BY status;

-- NOT AVAILABLE: RFM segment distribution.
-- No customer_rfm table, segment column, scoring rules, or legacy RFM script
-- was found. Do not derive segment labels or scoring thresholds here.

-- NOT AVAILABLE: CLV segment analysis.
-- Existing CLV values are available, but no approved segment column or
-- thresholds are present. Do not create thresholds from the observed data.

-- NOT AVAILABLE: Revenue at Risk.
-- No approved formula/definition was found. Do not assume CLV * churn_prob.
-- The observed CLV maximum requires business-owner review.

-- NOT AVAILABLE: Customer lifecycle.
-- No validated lifecycle-stage source or mapping was found. Membership status
-- above is only a descriptive membership attribute.

-- NOT AVAILABLE: Renewal opportunity.
-- No Renewal Engine decision table, rule configuration, eligibility output,
-- recommendation, reason code, or decision timestamp exists in the database.
-- Consent and membership history alone are insufficient to reproduce its rules.
