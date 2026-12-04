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

-- KPI: Observed membership tier changes by effective month
-- These are recorded membership transitions, not lifecycle-stage movements.
WITH ordered_membership AS (
    SELECT
        customer_id,
        membership_tier,
        effective_date,
        change_reason,
        lag(membership_tier) OVER (
            PARTITION BY customer_id
            ORDER BY effective_date, is_current, membership_tier
        ) AS previous_membership_tier
    FROM membership_history
),
membership_transitions AS (
    SELECT
        customer_id,
        previous_membership_tier,
        membership_tier AS new_membership_tier,
        effective_date,
        change_reason
    FROM ordered_membership
    WHERE previous_membership_tier IS NOT NULL
      AND previous_membership_tier <> membership_tier
)
SELECT
    date_trunc('month', effective_date)::DATE AS transition_month,
    previous_membership_tier,
    new_membership_tier,
    change_reason,
    count(*) AS transition_records,
    count(DISTINCT customer_id) AS unique_customers
FROM membership_transitions
GROUP BY transition_month, previous_membership_tier, new_membership_tier, change_reason
ORDER BY transition_month, previous_membership_tier, new_membership_tier, change_reason;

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

-- KPI: Stored CLV by observed membership
SELECT
    customers.membership_tier,
    customers.membership_status,
    coalesce(customers.membership_tier, 'Unknown') || ' - ' ||
        coalesce(customers.membership_status, 'Unknown') AS membership_label,
    count(*) AS customers,
    count(clv.CLV) AS customers_with_stored_clv,
    sum(clv.CLV) AS total_stored_clv,
    avg(clv.CLV) AS average_stored_clv
FROM crm_customers AS customers
LEFT JOIN hasil_clv_per_pelanggan AS clv USING (customer_id)
GROUP BY customers.membership_tier, customers.membership_status
ORDER BY customers.membership_tier, customers.membership_status;

-- KPI: Stored CLV values by customer identifier
-- Internal join input; customer IDs are never returned in analytics responses.
SELECT
    customer_id,
    CLV AS stored_clv
FROM hasil_clv_per_pelanggan
WHERE CLV IS NOT NULL;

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

-- KPI: Stored churn probability distribution by 10-point display band
-- Display bands summarize stored probabilities; they are not decision thresholds.
WITH binned_probabilities AS (
    SELECT least(floor(churn_prob * 10), 9)::INTEGER AS probability_bin
    FROM dataset_churn_predicted
    WHERE churn_prob BETWEEN 0 AND 1
)
SELECT
    probability_bin * 10 AS lower_bound_percent,
    (probability_bin + 1) * 10 AS upper_bound_percent,
    (probability_bin * 10)::VARCHAR || '-' ||
        ((probability_bin + 1) * 10)::VARCHAR || '%' AS probability_range,
    count(*) AS customers
FROM binned_probabilities
GROUP BY probability_bin
ORDER BY probability_bin;

-- KPI: Stored churn predictions by observed membership
-- Membership tier/status are descriptive attributes, not lifecycle stages.
SELECT
    customers.membership_tier,
    customers.membership_status,
    coalesce(customers.membership_tier, 'Unknown') || ' - ' ||
        coalesce(customers.membership_status, 'Unknown') AS membership_label,
    count(*) AS total_customers,
    count(predictions.customer_id) AS scored_customers,
    count(*) FILTER (WHERE predictions.churn_pred = 0) AS churn_class_0_customers,
    count(*) FILTER (WHERE predictions.churn_pred = 1) AS churn_class_1_customers,
    avg(predictions.churn_prob) AS average_stored_churn_probability
FROM crm_customers AS customers
LEFT JOIN dataset_churn_predicted AS predictions USING (customer_id)
GROUP BY customers.membership_tier, customers.membership_status
ORDER BY customers.membership_tier, customers.membership_status;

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

-- KPI: Customer distribution and stored customer metrics by latest transaction branch
-- Branch attribution uses each customer's latest completed transaction, with
-- transaction_id as a deterministic tie-breaker. Each profile is counted once.
-- Churn classes/probabilities and CLV are joined from stored per-customer outputs.
WITH latest_completed_transaction AS (
    SELECT customer_id, branch_id
    FROM transactions
    WHERE status = 'Completed'
    QUALIFY row_number() OVER (
        PARTITION BY customer_id
        ORDER BY transaction_date DESC, transaction_id DESC
    ) = 1
),
customer_branch_facts AS (
    SELECT
        customers.customer_id,
        latest.branch_id,
        coalesce(
            branches.branch_name,
            CASE
                WHEN latest.branch_id IS NULL THEN 'Unassigned'
                ELSE 'Unmapped branch: ' || latest.branch_id
            END
        ) AS branch_name,
        predictions.churn_pred,
        predictions.churn_prob,
        clv.CLV
    FROM crm_customers AS customers
    LEFT JOIN latest_completed_transaction AS latest USING (customer_id)
    LEFT JOIN branches USING (branch_id)
    LEFT JOIN dataset_churn_predicted AS predictions USING (customer_id)
    LEFT JOIN hasil_clv_per_pelanggan AS clv USING (customer_id)
)
SELECT
    branch_id,
    branch_name,
    count(*) AS customers,
    count(*) FILTER (WHERE branch_id IS NOT NULL) AS customers_with_branch_assignment,
    count(*) FILTER (WHERE churn_pred = 0) AS churn_class_0_customers,
    count(*) FILTER (WHERE churn_pred = 1) AS churn_class_1_customers,
    count(*) FILTER (WHERE churn_pred IS NULL) AS customers_without_churn_score,
    count(churn_prob) AS customers_with_churn_probability,
    avg(churn_prob) AS average_stored_churn_probability,
    count(CLV) AS customers_with_stored_clv,
    avg(CLV) AS average_stored_clv,
    sum(CLV) AS total_stored_clv,
    median(CLV) AS median_stored_clv
FROM customer_branch_facts
GROUP BY branch_id, branch_name
ORDER BY branch_id NULLS LAST, branch_name;

-- KPI: Observed next-month customer retention by source branch
-- A customer-month is assigned to the branch of its latest completed
-- transaction during that month. A return at any branch in the next calendar
-- month counts as retained. The newest source month is excluded because its
-- following month is not yet complete. This is descriptive, not a decision rule.
WITH monthly_branch_activity AS (
    SELECT
        customer_id,
        date_trunc('month', transaction_date)::DATE AS cohort_month,
        branch_id,
        transaction_date,
        transaction_id
    FROM transactions
    WHERE status = 'Completed'
),
monthly_customer_branch AS (
    SELECT customer_id, cohort_month, branch_id
    FROM monthly_branch_activity
    QUALIFY row_number() OVER (
        PARTITION BY customer_id, cohort_month
        ORDER BY transaction_date DESC, transaction_id DESC
    ) = 1
),
retention_cohorts AS (
    SELECT
        prior.branch_id,
        prior.cohort_month,
        prior.customer_id,
        next_month.customer_id IS NOT NULL AS returned_next_month
    FROM monthly_customer_branch AS prior
    LEFT JOIN monthly_customer_branch AS next_month
      ON next_month.customer_id = prior.customer_id
     AND next_month.cohort_month = prior.cohort_month + INTERVAL '1 month'
    WHERE prior.cohort_month + INTERVAL '1 month' < (
        SELECT date_trunc('month', max(transaction_date))::DATE
        FROM transactions
        WHERE status = 'Completed'
    )
)
SELECT
    cohorts.branch_id,
    coalesce(
        branches.branch_name,
        CASE
            WHEN cohorts.branch_id IS NULL THEN 'Unassigned'
            ELSE 'Unmapped branch: ' || cohorts.branch_id
        END
    ) AS branch_name,
    count(*) AS eligible_customer_months,
    count(*) FILTER (WHERE returned_next_month) AS retained_customer_months,
    count(DISTINCT cohort_month) AS completed_cohort_months,
    count(*) FILTER (WHERE returned_next_month)::DOUBLE
        / NULLIF(count(*), 0) AS next_month_retention_rate
FROM retention_cohorts AS cohorts
LEFT JOIN branches USING (branch_id)
GROUP BY cohorts.branch_id, branch_name
ORDER BY cohorts.branch_id NULLS LAST, branch_name;

-- KPI: RFM dimension quintile distribution
-- Quintiles are equal-count statistical ranks over stored churn features.
-- Recency is ranked descending so Q5 contains the most recent customers;
-- frequency and monetary are ranked ascending so Q5 contains higher values.
-- These quintiles are descriptive and are not business-defined segments.
WITH ranked_features AS (
    SELECT
        customer_id,
        recency,
        frequency,
        monetary,
        ntile(5) OVER (ORDER BY recency DESC, customer_id) AS recency_quintile,
        ntile(5) OVER (ORDER BY frequency, customer_id) AS frequency_quintile,
        ntile(5) OVER (ORDER BY monetary, customer_id) AS monetary_quintile
    FROM dataset_churn_features
    WHERE recency IS NOT NULL
      AND frequency IS NOT NULL
      AND monetary IS NOT NULL
),
dimension_values AS (
    SELECT 'recency' AS dimension, recency_quintile AS quintile, recency AS value
    FROM ranked_features
    UNION ALL
    SELECT 'frequency', frequency_quintile, frequency
    FROM ranked_features
    UNION ALL
    SELECT 'monetary', monetary_quintile, monetary
    FROM ranked_features
)
SELECT
    dimension,
    quintile,
    'Q' || quintile::VARCHAR AS quintile_label,
    count(*) AS customers,
    min(value) AS minimum_value,
    median(value) AS median_value,
    avg(value) AS average_value,
    max(value) AS maximum_value
FROM dimension_values
GROUP BY dimension, quintile
ORDER BY dimension, quintile;

-- KPI: Customer comparison by descriptive RFM score
-- Score = sum of five-quantile ranks for recency (reversed), frequency, and
-- monetary (ascending). It is a transparent descriptive score, not an
-- approved named segment or a source-system segment label.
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
scored_customers AS (
    SELECT
        customer_id,
        recency,
        frequency,
        monetary,
        recency_rank + frequency_rank + monetary_rank AS rfm_score
    FROM ranked_features
),
comparison AS (
    SELECT
        scored.rfm_score,
        count(*) AS customer_count,
        avg(scored.recency) AS average_recency,
        avg(scored.frequency) AS average_frequency,
        avg(scored.monetary) AS average_monetary,
        count(clv.CLV) AS customers_with_stored_clv,
        avg(clv.CLV) AS average_stored_clv
    FROM scored_customers AS scored
    LEFT JOIN hasil_clv_per_pelanggan AS clv USING (customer_id)
    GROUP BY scored.rfm_score
),
score_names AS (
    SELECT * FROM range(3, 16) AS scores(rfm_score)
),
scored_total AS (
    SELECT count(*) AS total_scored_customers
    FROM scored_customers
)
SELECT
    score_names.rfm_score,
    coalesce(comparison.customer_count, 0) AS customer_count,
    scored_total.total_scored_customers,
    coalesce(
        comparison.customer_count::DOUBLE
            / NULLIF(scored_total.total_scored_customers, 0),
        0
    ) AS customer_share,
    comparison.average_recency,
    comparison.average_frequency,
    comparison.average_monetary,
    comparison.customers_with_stored_clv,
    comparison.average_stored_clv
FROM score_names
CROSS JOIN scored_total
LEFT JOIN comparison USING (rfm_score)
ORDER BY score_names.rfm_score;
