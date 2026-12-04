-- V-TEKI Marketing Analytics
-- All counts are observed source records. Response and conversion rates use
-- campaign exposure rows as denominator; these are not customer-level rates.

-- KPI: Campaign summary
-- Sources: campaign_history
-- Formula: response/conversion rates = matching campaign rows / all campaign rows.
SELECT
    count(*) AS total_campaign_exposures,
    count(DISTINCT customer_id) AS unique_audience_reach,
    count(*) FILTER (WHERE responded = true) AS response_events,
    count(*) FILTER (WHERE converted = true) AS conversion_events,
    count(DISTINCT customer_id) FILTER (WHERE responded = true) AS unique_responders,
    count(DISTINCT customer_id) FILTER (WHERE converted = true) AS unique_converters,
    count(*) FILTER (WHERE responded = true)::DOUBLE
        / NULLIF(count(*), 0) AS campaign_response_rate_per_exposure,
    count(*) FILTER (WHERE converted = true)::DOUBLE
        / NULLIF(count(*), 0) AS campaign_conversion_rate_per_exposure
FROM campaign_history;

-- KPI: Campaign performance by type
-- Denominator for both rates is the exposure rows of each campaign type.
SELECT
    campaign_type,
    count(*) AS campaign_exposures,
    count(DISTINCT customer_id) AS unique_audience_reach,
    count(*) FILTER (WHERE responded = true) AS response_events,
    count(*) FILTER (WHERE converted = true) AS conversion_events,
    count(*) FILTER (WHERE responded = true)::DOUBLE
        / NULLIF(count(*), 0) AS response_rate_per_exposure,
    count(*) FILTER (WHERE converted = true)::DOUBLE
        / NULLIF(count(*), 0) AS conversion_rate_per_exposure
FROM campaign_history
GROUP BY campaign_type
ORDER BY campaign_exposures DESC, campaign_type;

-- KPI: Campaign performance by channel
-- Denominator for both rates is the exposure rows of each channel.
SELECT
    channel,
    count(*) AS campaign_exposures,
    count(DISTINCT customer_id) AS unique_audience_reach,
    count(*) FILTER (WHERE responded = true) AS response_events,
    count(*) FILTER (WHERE converted = true) AS conversion_events,
    count(*) FILTER (WHERE responded = true)::DOUBLE
        / NULLIF(count(*), 0) AS response_rate_per_exposure,
    count(*) FILTER (WHERE converted = true)::DOUBLE
        / NULLIF(count(*), 0) AS conversion_rate_per_exposure
FROM campaign_history
GROUP BY channel
ORDER BY campaign_exposures DESC, channel;

-- API Query: Campaign history list
-- Rows are summaries of observed exposures grouped by campaign_name and type.
-- campaign_history has no campaign_id, approval status, objective, or audience
-- snapshot; these summaries must not be presented as individual campaign records.
SELECT
    campaign_name,
    campaign_type,
    string_agg(DISTINCT channel, ', ' ORDER BY channel) AS channels,
    min(exposure_date)::DATE AS first_exposure_date,
    max(exposure_date)::DATE AS last_exposure_date,
    count(*) AS exposure_count,
    count(DISTINCT customer_id) AS unique_customers_reached,
    count(*) FILTER (WHERE responded = true) AS response_events,
    count(DISTINCT customer_id) FILTER (WHERE responded = true)
        AS unique_responders,
    count(*) FILTER (WHERE responded = true)::DOUBLE
        / NULLIF(count(*), 0) AS response_rate_per_exposure,
    count(*) FILTER (WHERE converted = true) AS conversion_events,
    count(DISTINCT customer_id) FILTER (WHERE converted = true)
        AS unique_converters,
    count(*) FILTER (WHERE converted = true)::DOUBLE
        / NULLIF(count(*), 0) AS conversion_rate_per_exposure
FROM campaign_history
WHERE 1 = 1
GROUP BY campaign_name, campaign_type
ORDER BY exposure_count DESC, campaign_name;

-- KPI: Campaign exposure-month trend
-- Events are attributed to exposure_date's month, not response_date's month.
SELECT
    date_trunc('month', exposure_date)::DATE AS exposure_month,
    count(*) AS campaign_exposures,
    count(DISTINCT customer_id) AS unique_audience_reach,
    count(*) FILTER (WHERE responded = true) AS response_events,
    count(*) FILTER (WHERE converted = true) AS conversion_events,
    count(*) FILTER (WHERE responded = true)::DOUBLE
        / NULLIF(count(*), 0) AS response_rate_per_exposure,
    count(*) FILTER (WHERE converted = true)::DOUBLE
        / NULLIF(count(*), 0) AS conversion_rate_per_exposure
FROM campaign_history
GROUP BY exposure_month
ORDER BY exposure_month;

-- KPI: Digital interaction analysis
-- One source row is one recorded interaction. Distinct customers are not
-- interchangeable with sessions or campaign reach.
SELECT
    date_trunc('month', activity_date)::DATE AS activity_month,
    channel,
    activity_type,
    count(*) AS interaction_events,
    count(DISTINCT customer_id) AS unique_interacting_customers,
    count(DISTINCT session_id) AS unique_sessions
FROM digital_interactions
GROUP BY activity_month, channel, activity_type
ORDER BY activity_month, channel, activity_type;

-- KPI: Digital interactions by channel
-- Event rows, unique customers, and unique sessions are separate measures.
SELECT
    channel,
    count(*) AS interaction_events,
    count(DISTINCT customer_id) AS unique_interacting_customers,
    count(DISTINCT session_id) AS unique_sessions,
    count(DISTINCT activity_type) AS activity_types
FROM digital_interactions
WHERE 1 = 1
GROUP BY channel
ORDER BY interaction_events DESC, channel;

-- KPI: Campaign revenue attribution audit
-- Revenue uses one row per verified transactions.transaction_id and the
-- existing Completed/final_amount definition. The source schema has no
-- campaign_id or transaction_id in campaign_history or digital_interactions,
-- so revenue is deliberately not joined to an exposure/customer.
SELECT
    coalesce(sum(final_amount), 0) AS overall_completed_revenue,
    count(DISTINCT transaction_id) AS overall_completed_transactions,
    count(DISTINCT customer_id) AS overall_transacting_customers
FROM transactions
WHERE status = 'Completed';

-- KPI: Audience segment snapshot
-- Every crm_customers.customer_id is assigned exactly one descriptive segment.
-- Returns internal customer attributes for service-level aggregation; customer
-- identifiers are not returned by the API.
-- Recency and monetary value are computed from distinct completed transaction
-- history. 30/90/180 days are explicit reporting windows, not model outputs.
-- Loyal customers additionally require >=3 completed transactions, a current
-- membership-history row with Active CRM status, and spend at/above the
-- positive-customer cohort median. The predicted churn class is used as stored.
WITH parameters AS (
    SELECT CAST(? AS DATE) AS requested_as_of
),
completed_transactions AS (
    SELECT
        transaction_id,
        customer_id,
        transaction_date,
        branch_id,
        final_amount
    FROM transactions
    CROSS JOIN parameters
    WHERE status = 'Completed'
      AND (
          parameters.requested_as_of IS NULL
          OR transaction_date <= parameters.requested_as_of
      )
),
snapshot AS (
    SELECT
        coalesce(
            parameters.requested_as_of,
            max(completed_transactions.transaction_date),
            (SELECT max(registration_date) FROM crm_customers)
        ) AS as_of_date
    FROM parameters
    LEFT JOIN completed_transactions ON true
    GROUP BY parameters.requested_as_of
),
transaction_metrics AS (
    SELECT
        customer_id,
        min(transaction_date) AS first_transaction_date,
        max(transaction_date) AS last_transaction_date,
        count(DISTINCT transaction_id) AS frequency,
        sum(final_amount) AS monetary_value
    FROM completed_transactions
    GROUP BY customer_id
),
transaction_days AS (
    SELECT DISTINCT customer_id, transaction_date
    FROM completed_transactions
),
ordered_transaction_days AS (
    SELECT
        customer_id,
        transaction_date,
        lag(transaction_date) OVER (
            PARTITION BY customer_id ORDER BY transaction_date
        ) AS previous_transaction_date,
        row_number() OVER (
            PARTITION BY customer_id ORDER BY transaction_date DESC
        ) AS latest_day_rank
    FROM transaction_days
),
latest_transaction_days AS (
    SELECT customer_id, transaction_date, previous_transaction_date
    FROM ordered_transaction_days
    WHERE latest_day_rank = 1
),
latest_transaction_branch AS (
    SELECT customer_id, branch_id
    FROM completed_transactions
    QUALIFY row_number() OVER (
        PARTITION BY customer_id
        ORDER BY transaction_date DESC, transaction_id DESC
    ) = 1
),
current_membership AS (
    SELECT customer_id, membership_tier, is_current
    FROM membership_history
    QUALIFY row_number() OVER (
        PARTITION BY customer_id
        ORDER BY
            is_current DESC,
            effective_date DESC,
            end_date DESC NULLS FIRST,
            membership_tier
    ) = 1
),
churn_predictions AS (
    SELECT
        customer_id,
        max(churn_pred) AS churn_pred,
        max(churn_prob) AS churn_prob
    FROM dataset_churn_predicted
    GROUP BY customer_id
),
customer_base AS (
    SELECT
        customer_id,
        registration_date,
        membership_status
    FROM crm_customers
    QUALIFY row_number() OVER (
        PARTITION BY customer_id
        ORDER BY registration_date, membership_status
    ) = 1
),
customer_signals AS (
    SELECT
        customer_base.customer_id,
        customer_base.registration_date,
        customer_base.membership_status,
        current_membership.membership_tier,
        latest_transaction_branch.branch_id,
        branches.branch_name,
        transaction_metrics.first_transaction_date,
        latest_transaction_days.transaction_date AS last_transaction_date,
        latest_transaction_days.previous_transaction_date,
        coalesce(transaction_metrics.frequency, 0) AS frequency,
        coalesce(transaction_metrics.monetary_value, 0) AS monetary_value,
        date_diff(
            'day',
            latest_transaction_days.transaction_date,
            snapshot.as_of_date
        ) AS recency_days,
        coalesce(churn_predictions.churn_pred, 0) AS churn_pred,
        churn_predictions.churn_pred AS stored_churn_pred,
        churn_predictions.churn_prob,
        coalesce(current_membership.is_current, false)
            AND customer_base.membership_status = 'Active'
            AS has_current_active_membership,
        snapshot.as_of_date
    FROM customer_base
    CROSS JOIN snapshot
    LEFT JOIN transaction_metrics USING (customer_id)
    LEFT JOIN latest_transaction_days USING (customer_id)
    LEFT JOIN latest_transaction_branch USING (customer_id)
    LEFT JOIN branches USING (branch_id)
    LEFT JOIN current_membership USING (customer_id)
    LEFT JOIN churn_predictions USING (customer_id)
),
monetary_threshold AS (
    SELECT median(monetary_value) AS minimum_loyal_monetary_value
    FROM customer_signals
    WHERE monetary_value > 0
),
classified_customers AS (
    SELECT
        customer_signals.customer_id,
        customer_signals.stored_churn_pred,
        customer_signals.churn_prob,
        customer_signals.membership_tier,
        customer_signals.membership_status,
        customer_signals.branch_id,
        customer_signals.branch_name,
        customer_signals.as_of_date,
        CASE
            WHEN (
                first_transaction_date >= as_of_date - INTERVAL '30 days'
                OR (
                    first_transaction_date IS NULL
                    AND registration_date >= as_of_date - INTERVAL '30 days'
                )
            ) THEN 'New Customers'
            WHEN last_transaction_date IS NOT NULL
                AND recency_days BETWEEN 0 AND 90
                AND previous_transaction_date IS NOT NULL
                AND date_diff(
                    'day',
                    previous_transaction_date,
                    last_transaction_date
                ) > 180
                THEN 'Reactivated Customers'
            WHEN (
                last_transaction_date IS NULL
                AND (
                    registration_date IS NULL
                    OR registration_date < as_of_date - INTERVAL '30 days'
                )
            )
                OR recency_days > 180
                THEN 'Dormant Customers'
            WHEN churn_pred = 1 OR recency_days BETWEEN 91 AND 180
                THEN 'At Risk Customers'
            WHEN recency_days BETWEEN 0 AND 90
                AND frequency >= 3
                AND has_current_active_membership
                AND monetary_value >= monetary_threshold.minimum_loyal_monetary_value
                THEN 'Loyal Customers'
            ELSE 'Active Customers'
        END AS segment
    FROM customer_signals
    CROSS JOIN monetary_threshold
),
segment_names AS (
    SELECT *
    FROM (VALUES
        (1, 'New Customers'),
        (2, 'Active Customers'),
        (3, 'Loyal Customers'),
        (4, 'At Risk Customers'),
        (5, 'Dormant Customers'),
        (6, 'Reactivated Customers')
    ) AS segments(sort_order, segment)
)
SELECT
    classified_customers.customer_id,
    classified_customers.segment,
    classified_customers.stored_churn_pred,
    classified_customers.churn_prob,
    classified_customers.membership_tier,
    classified_customers.membership_status,
    classified_customers.branch_id,
    classified_customers.branch_name,
    classified_customers.as_of_date,
    monetary_threshold.minimum_loyal_monetary_value
FROM classified_customers
JOIN segment_names USING (segment)
CROSS JOIN monetary_threshold
ORDER BY segment_names.sort_order, classified_customers.customer_id;

-- KPI: Stored CLV quintile distribution
-- Quintiles are statistical rank bands over stored CLV, not approved business tiers.
WITH ranked_clv AS (
    SELECT
        customer_id,
        CLV,
        ntile(5) OVER (ORDER BY CLV, customer_id) AS quintile
    FROM hasil_clv_per_pelanggan
    WHERE CLV IS NOT NULL
),
quintile_names AS (
    SELECT *
    FROM (VALUES
        (1, 'Q1'),
        (2, 'Q2'),
        (3, 'Q3'),
        (4, 'Q4'),
        (5, 'Q5')
    ) AS quintiles(quintile, label)
),
quintile_summary AS (
    SELECT
        quintile,
        count(*) AS customer_count,
        min(CLV) AS minimum_clv,
        max(CLV) AS maximum_clv,
        avg(CLV) AS average_clv
    FROM ranked_clv
    GROUP BY quintile
),
customer_total AS (
    SELECT count(*) AS total_customers
    FROM ranked_clv
)
SELECT
    quintile_names.quintile,
    quintile_names.label,
    coalesce(quintile_summary.customer_count, 0) AS customer_count,
    customer_total.total_customers,
    coalesce(
        quintile_summary.customer_count::DOUBLE
            / nullif(customer_total.total_customers, 0),
        0
    ) AS customer_share,
    quintile_summary.minimum_clv,
    quintile_summary.maximum_clv,
    quintile_summary.average_clv
FROM quintile_names
CROSS JOIN customer_total
LEFT JOIN quintile_summary USING (quintile)
ORDER BY quintile_names.quintile;

-- KPI: RFM score distribution
-- Stored churn features provide R/F/M inputs. NTILE ranks each dimension;
-- recency is reversed so a more recent customer receives a higher rank.
-- The combined score (3-15) is descriptive, not an approved named RFM segment.
WITH ranked_features AS (
    SELECT
        customer_id,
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
        recency_rank + frequency_rank + monetary_rank AS rfm_score
    FROM ranked_features
),
score_names AS (
    SELECT *
    FROM range(3, 16) AS scores(rfm_score)
),
score_summary AS (
    SELECT rfm_score, count(*) AS customer_count
    FROM scored_customers
    GROUP BY rfm_score
),
customer_total AS (
    SELECT count(*) AS total_customers
    FROM scored_customers
)
SELECT
    score_names.rfm_score,
    coalesce(score_summary.customer_count, 0) AS customer_count,
    customer_total.total_customers,
    coalesce(
        score_summary.customer_count::DOUBLE
            / nullif(customer_total.total_customers, 0),
        0
    ) AS customer_share
FROM score_names
CROSS JOIN customer_total
LEFT JOIN score_summary USING (rfm_score)
ORDER BY score_names.rfm_score;

-- KPI: Customer distribution by latest completed transaction branch
-- crm_customers has no branch_id. Each profile is assigned to its latest
-- completed transaction's branch, with transaction_id breaking date ties.
WITH latest_completed_transaction AS (
    SELECT customer_id, branch_id
    FROM transactions
    WHERE status = 'Completed'
    QUALIFY row_number() OVER (
        PARTITION BY customer_id
        ORDER BY transaction_date DESC, transaction_id DESC
    ) = 1
),
customer_branch AS (
    SELECT
        customers.customer_id,
        latest.branch_id,
        coalesce(
            branches.branch_name,
            CASE
                WHEN latest.branch_id IS NULL THEN 'Unassigned'
                ELSE 'Unmapped branch: ' || latest.branch_id
            END
        ) AS branch_name
    FROM crm_customers AS customers
    LEFT JOIN latest_completed_transaction AS latest USING (customer_id)
    LEFT JOIN branches USING (branch_id)
)
SELECT
    branch_id,
    branch_name,
    count(*) AS customers
FROM customer_branch
GROUP BY branch_id, branch_name
ORDER BY branch_id NULLS LAST, branch_name;

-- KPI: Campaign performance by customer branch at exposure
-- campaign_history has no branch_id. Each exposure row is grouped to the
-- customer's branch from their latest completed transaction on or before the
-- exposure date. This is a customer-location cohort, not campaign-origin
-- branch attribution. Exposures with no prior completed transaction remain
-- under Unassigned. Responses/conversions count source exposure rows.
WITH transaction_branch_by_day AS (
    SELECT customer_id, transaction_date, branch_id
    FROM transactions
    WHERE status = 'Completed'
    QUALIFY row_number() OVER (
        PARTITION BY customer_id, transaction_date
        ORDER BY transaction_id DESC
    ) = 1
),
exposure_branch AS (
    SELECT
        history.customer_id,
        history.exposure_date,
        history.responded,
        history.converted,
        transaction_branch.branch_id
    FROM campaign_history AS history
    ASOF LEFT JOIN transaction_branch_by_day AS transaction_branch
      ON history.customer_id = transaction_branch.customer_id
     AND history.exposure_date >= transaction_branch.transaction_date
)
SELECT
    exposure_branch.branch_id,
    coalesce(
        branches.branch_name,
        CASE
            WHEN exposure_branch.branch_id IS NULL THEN 'Unassigned'
            ELSE 'Unmapped branch: ' || exposure_branch.branch_id
        END
    ) AS branch_name,
    count(*) AS campaign_exposures,
    count(DISTINCT exposure_branch.customer_id) AS unique_exposed_customers,
    count(*) FILTER (WHERE exposure_branch.responded = true) AS response_events,
    count(*) FILTER (WHERE exposure_branch.converted = true) AS conversion_events,
    count(*) FILTER (WHERE exposure_branch.branch_id IS NULL)
        AS unassigned_exposures,
    count(*) FILTER (WHERE exposure_branch.responded = true)::DOUBLE
        / NULLIF(count(*), 0) AS response_rate_per_exposure,
    count(*) FILTER (WHERE exposure_branch.converted = true)::DOUBLE
        / NULLIF(count(*), 0) AS conversion_rate_per_exposure
FROM exposure_branch
LEFT JOIN branches USING (branch_id)
GROUP BY exposure_branch.branch_id, branches.branch_name
ORDER BY exposure_branch.branch_id NULLS LAST, branch_name;
