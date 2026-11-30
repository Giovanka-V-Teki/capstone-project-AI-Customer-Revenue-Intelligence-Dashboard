
-- ============================================================
-- CUSTOMER & REVENUE INTELLIGENCE DASHBOARD
-- MEMBERSHIP RENEWAL BUSINESS RULES
-- Database: DuckDB
-- Snapshot: 29 June 2026
-- ============================================================
--
-- BUSINESS RULES:
-- 1. Membership validity: 60 days.
-- 2. Active reminder: day 30.
-- 3. At Risk reminder: day 31 (primary).
-- 4. At Risk alternative: day 32-37.
-- 5. At Risk alternative only if no contact in prior 14 days.
-- 6. Minimum renewal probability: 40% (policy parameter).
-- 7. Business weight: 80% (policy assumption).
-- 8. Maximum contacts: 2 in 14 days.
-- 9. Consent and complaint restrictions apply.
--
-- ============================================================


BEGIN TRANSACTION;


-- ============================================================
-- 1. CONFIGURATION
-- ============================================================

CREATE SCHEMA IF NOT EXISTS renewal;

CREATE OR REPLACE TEMP TABLE rn_config AS

SELECT
    DATE '2026-06-29' AS as_of,
    60 AS valid_days,
    0.40 AS min_p,
    0.80 AS business_weight,
    0.0 AS incentive_rp;


-- ============================================================
-- 2. DAILY TRANSACTIONS
-- ============================================================

CREATE OR REPLACE TEMP TABLE rn_days AS

SELECT
    customer_id,
    transaction_date AS d,
    COUNT(*) AS txn_count,
    SUM(final_amount) AS spend

FROM 'transactions.csv', rn_config

WHERE LOWER(TRIM(status))
    IN ('completed', 'success', 'paid')

    AND transaction_date <= as_of

GROUP BY
    customer_id,
    transaction_date;


-- ============================================================
-- 3. TRANSACTION CYCLES
-- ============================================================

CREATE OR REPLACE TEMP TABLE rn_cycles AS

SELECT
    *,
    LEAD(d) OVER w - d AS gap,
    LEAD(spend) OVER w AS return_spend

FROM rn_days

WINDOW w AS (
    PARTITION BY customer_id
    ORDER BY d
);


-- ============================================================
-- 4. MATURE HISTORICAL CYCLES
-- ============================================================

CREATE OR REPLACE TEMP TABLE rn_mature AS

SELECT
    c.*

FROM rn_cycles c, rn_config

WHERE c.d + valid_days <= as_of;


-- ============================================================
-- 5. OVERALL INTERVAL STATISTICS
-- ============================================================

CREATE OR REPLACE TABLE renewal.interval_stats AS

SELECT
    COUNT(*) AS mature_cycles,

    COUNT(gap) AS with_observed_next_visit,

    AVG(gap) AS mean_days_among_observed_returns,

    MEDIAN(gap) AS median_days_among_observed_returns,

    COUNT_IF(gap <= valid_days) AS renewed_cycles,

    AVG(
        CASE
            WHEN gap <= valid_days THEN 1.0
            ELSE 0.0
        END
    ) AS renewal_rate_from_purchase,

    AVG(gap) FILTER (
        WHERE gap BETWEEN 31 AND 60
    ) AS mean_return_day_in_late_window

FROM rn_mature, rn_config;


-- ============================================================
-- 6. HISTORICAL CUSTOMER PROFILE
-- ============================================================

CREATE OR REPLACE TEMP TABLE rn_hist AS

WITH anchor_days AS (

    SELECT
        m.*,
        k.h::INTEGER AS elapsed,
        m.d + k.h::INTEGER AS decision_date

    FROM rn_mature m

    CROSS JOIN range(30, 60) AS k(h)

    WHERE m.gap IS NULL
       OR m.gap > k.h

),

facts AS (

    SELECT
        a.customer_id,
        a.d,
        a.elapsed,
        a.decision_date,
        a.gap,
        a.return_spend,

        c.registration_date,

        SUM(p.txn_count) AS freq_90d,

        SUM(p.spend) AS spend_90d,

        SUM(p.txn_count) FILTER (
            WHERE p.d > a.decision_date - 60
        ) AS freq_60d

    FROM anchor_days a

    JOIN 'crm_customers.csv' c
        ON c.customer_id = a.customer_id

    JOIN rn_days p
        ON p.customer_id = a.customer_id
        AND p.d > a.decision_date - 90
        AND p.d <= a.d

    WHERE a.decision_date >= c.registration_date

    GROUP BY
        a.customer_id,
        a.d,
        a.elapsed,
        a.decision_date,
        a.gap,
        a.return_spend,
        c.registration_date
)

SELECT
    *,

    CASE

        WHEN decision_date - registration_date <= 30
             AND freq_90d BETWEEN 1 AND 2
            THEN 'New'

        WHEN 60 - elapsed > 10
             AND freq_90d >= 4
             AND spend_90d >= 600000
            THEN 'Loyal'

        WHEN 60 - elapsed > 10
             AND freq_60d >= 2
            THEN 'Active'

        WHEN elapsed BETWEEN 31 AND 60
            THEN 'At Risk'

        ELSE 'Other'

    END AS segment

FROM facts;


-- ============================================================
-- 7. RENEWAL PROFILE: ALL SEGMENTS
-- ============================================================

CREATE OR REPLACE TABLE renewal.day_profile_all_segments AS

SELECT
    elapsed AS day_after_purchase,

    segment,

    COUNT(*) AS cycles,

    COUNT(*) FILTER (
        WHERE gap <= 60
    ) AS returns_by_expiry,

    AVG(
        CASE
            WHEN gap <= 60 THEN 1.0
            ELSE 0.0
        END
    ) AS p_return,

    AVG(return_spend) FILTER (
        WHERE gap <= 60
    ) AS mean_return_spend

FROM rn_hist

GROUP BY
    elapsed,
    segment;


-- ============================================================
-- 8. BASELINE: ACTIVE AND LOYAL
-- ============================================================

CREATE OR REPLACE TABLE renewal.day_profile AS

SELECT
    elapsed AS day_after_purchase,

    COUNT(*) AS cycles,

    COUNT_IF(gap <= 60) AS returns_by_expiry,

    AVG(
        CASE
            WHEN gap <= 60 THEN 1.0
            ELSE 0.0
        END
    ) AS p_return,

    AVG(return_spend) FILTER (
        WHERE gap <= 60
    ) AS mean_return_spend

FROM rn_hist

WHERE segment IN ('Active', 'Loyal')

GROUP BY elapsed;


-- ============================================================
-- 9. RENEWAL PARAMETERS
-- ============================================================

CREATE OR REPLACE TABLE renewal.parameters AS

SELECT
    k.*,

    p.day_after_purchase AS trigger_day,

    p.cycles,

    p.returns_by_expiry,

    p.p_return,

    p.mean_return_spend,

    p.p_return * p.mean_return_spend
        AS mean_revenue_per_cycle,

    p.p_return
        * p.mean_return_spend
        * k.business_weight
        - k.incentive_rp
        AS min_ev_rp

FROM rn_config k

LEFT JOIN (

    SELECT *

    FROM renewal.day_profile

    WHERE returns_by_expiry > 0

    ORDER BY
        p_return DESC,
        day_after_purchase

    LIMIT 1

) p ON TRUE;


-- ============================================================
-- 10. SEGMENT-SPECIFIC RENEWAL STATISTICS
-- ============================================================
--
-- Active: day 30
-- At Risk: day 31-37
--
-- Each segment and day uses its own historical statistics.
--
-- ============================================================

CREATE OR REPLACE TABLE renewal.segment_stats AS

SELECT
    day_after_purchase,

    segment,

    cycles,

    returns_by_expiry,

    p_return,

    mean_return_spend

FROM renewal.day_profile_all_segments

WHERE
    (
        segment = 'Active'
        AND day_after_purchase = 30
    )

    OR

    (
        segment = 'At Risk'
        AND day_after_purchase BETWEEN 31 AND 37
    );


-- ============================================================
-- 11. CURRENT CUSTOMER VISITS
-- ============================================================

CREATE OR REPLACE TABLE renewal.decisions AS

WITH visits AS (

    SELECT
        customer_id,

        MAX(d) AS last_purchase,

        SUM(txn_count) AS lifetime_frequency,

        MAX(d) FILTER (
            WHERE gap_before BETWEEN 91 AND 120
        ) AS last_reactivation,

        SUM(txn_count) FILTER (
            WHERE d > as_of - 60
        ) AS freq_60d,

        SUM(txn_count) FILTER (
            WHERE d > as_of - 90
        ) AS freq_90d,

        SUM(spend) FILTER (
            WHERE d > as_of - 90
        ) AS spend_90d

    FROM (

        SELECT
            *,

            d - LAG(d) OVER (
                PARTITION BY customer_id
                ORDER BY d
            ) AS gap_before

        FROM rn_days

    ) v, rn_config

    GROUP BY customer_id

),


-- ============================================================
-- 12. CONTACT HISTORY
-- ============================================================

contacts AS (

    SELECT
        customer_id,

        COUNT(*) AS contacts_14d

    FROM 'campaign_history.csv', rn_config

    WHERE exposure_date BETWEEN as_of - 13 AND as_of

      AND LOWER(TRIM(campaign_type)) IN (
          'loyalty',
          'upsell',
          'cross-sell',
          'reactivation',
          'retention',
          'renewal',
          'renewal_reminder'
      )

    GROUP BY customer_id

),


-- ============================================================
-- 13. COMPLAINT STATUS
-- ============================================================

tickets AS (

    SELECT
        customer_id,

        COUNT(*) AS open_tickets,

        COUNT_IF(
            LOWER(TRIM(priority))
            IN ('high', 'severe', 'critical')
        ) AS severe_tickets

    FROM 'complaints.csv', rn_config

    WHERE opened_date <= as_of

      AND COALESCE(
          LOWER(TRIM(status)),
          'unknown'
      ) NOT IN ('resolved', 'closed')

    GROUP BY customer_id

),


-- ============================================================
-- 14. CURRENT CUSTOMER SNAPSHOT
-- ============================================================

snapshot AS (

    SELECT
        c.customer_id,

        k.as_of,

        v.last_purchase,

        v.last_purchase + k.valid_days AS expires_on,

        k.as_of - v.last_purchase AS elapsed,

        k.valid_days - elapsed AS days_left,

        CASE

            WHEN elapsed > 90
                THEN 'Churned'

            WHEN elapsed BETWEEN 61 AND 90
                THEN 'Dormant'

            WHEN k.as_of - v.last_reactivation < 30
                THEN 'Reactivated'

            WHEN k.as_of - c.registration_date <= 30
                 AND v.lifetime_frequency BETWEEN 1 AND 2
                THEN 'New'

            WHEN days_left > 10
                 AND v.freq_90d >= 4
                 AND v.spend_90d >= 600000
                THEN 'Loyal'

            WHEN days_left > 10
                 AND v.freq_60d >= 2
                THEN 'Active'

            WHEN elapsed BETWEEN 31 AND 60
                THEN 'At Risk'

            ELSE 'Other'

        END AS segment,

        CASE

            WHEN v.last_purchase IS NULL
                THEN 'NO_PURCHASE'

            WHEN elapsed <= 60
                THEN 'ACTIVE'

            ELSE 'EXPIRED'

        END AS membership_status,

        COALESCE(h.contacts_14d, 0) AS contacts_14d,

        COALESCE(t.open_tickets, 0) AS open_tickets,

        COALESCE(t.severe_tickets, 0) AS severe_tickets,

        s.consent_personalization,

        s.consent_email,

        s.consent_whatsapp,

        s.consent_push,

        CASE

            WHEN s.consent_push
                THEN 'push'

            WHEN s.consent_email
                THEN 'email'

            WHEN s.consent_whatsapp
                THEN 'whatsapp'

        END AS allowed_channel,

        k.trigger_day,

        k.min_p,

        k.business_weight,

        k.incentive_rp,

        k.min_ev_rp

    FROM 'crm_customers.csv' c

    CROSS JOIN renewal.parameters k

    LEFT JOIN visits v
        USING(customer_id)

    LEFT JOIN 'customer_consents.csv' s
        USING(customer_id)

    LEFT JOIN tickets t
        USING(customer_id)

    LEFT JOIN contacts h
        USING(customer_id)

    WHERE c.registration_date <= k.as_of

),


-- ============================================================
-- 15. EXPECTED REVENUE AND EXPECTED VALUE
-- ============================================================

estimates AS (

    SELECT
        f.*,

        s.p_return,

        s.mean_return_spend,

        s.p_return * s.mean_return_spend
            AS expected_revenue_rp,

        s.p_return
            * s.mean_return_spend
            * f.business_weight
            - f.incentive_rp
            AS expected_value_rp

    FROM snapshot f

    LEFT JOIN renewal.segment_stats s

        ON s.segment = f.segment

       AND s.day_after_purchase = f.elapsed

),


-- ============================================================
-- 16. RENEWAL BUSINESS DECISION
-- ============================================================

evaluated AS (

    SELECT
        *,

        CASE

            WHEN allowed_channel IS NULL THEN

                CASE

                    WHEN consent_email IS FALSE
                     AND consent_whatsapp IS FALSE
                     AND consent_push IS FALSE

                        THEN 'CONSENT_BLOCKED'

                    ELSE 'NO_CONFIRMED_CHANNEL'

                END

            WHEN severe_tickets > 0
                THEN 'EXCL_OPEN_SEVERE_COMPLAINT'

            WHEN open_tickets > 0
                THEN 'OPEN_COMPLAINT'

            WHEN contacts_14d >= 2
                THEN 'FREQ_CAP_SUPPRESSED'

            WHEN consent_personalization IS NOT TRUE
                THEN 'PERSONALIZATION_BLOCKED'

            WHEN membership_status = 'EXPIRED'
                THEN 'MEMBERSHIP_EXPIRED'

            WHEN membership_status = 'NO_PURCHASE'
                THEN 'NO_PURCHASE'

            WHEN segment NOT IN ('Active', 'At Risk')
                THEN 'SEGMENT_NOT_TARGETED'

            WHEN segment = 'Active'
                 AND elapsed <> 30
                THEN 'OUTSIDE_REMINDER_DAY'

            WHEN segment = 'At Risk'
                 AND elapsed NOT BETWEEN 31 AND 37
                THEN 'OUTSIDE_REMINDER_DAY'

            WHEN segment = 'At Risk'
                 AND elapsed BETWEEN 32 AND 37
                 AND contacts_14d > 0
                THEN 'AT_RISK_ALREADY_CONTACTED'

            WHEN p_return IS NULL
              OR min_ev_rp IS NULL
                THEN 'NO_BASELINE'

            WHEN p_return < min_p
                THEN 'BELOW_MIN_PROBABILITY'

            WHEN expected_value_rp IS NULL
                THEN 'NO_BASELINE'

            WHEN expected_value_rp < min_ev_rp
                THEN 'BELOW_MIN_EV'

            ELSE 'ELIGIBLE'

        END AS reason_code

    FROM estimates

)


-- ============================================================
-- 17. FINAL RENEWAL DECISIONS
-- ============================================================

SELECT
    *,

    CASE

        WHEN reason_code = 'ELIGIBLE'
            THEN 'RENEWAL_REMINDER'

        ELSE 'NO_ACTION'

    END AS selected_action,

    CASE

        WHEN reason_code = 'ELIGIBLE'
            THEN allowed_channel

    END AS selected_channel,

    CASE

        WHEN severe_tickets > 0
            THEN 'COMPLAINT_RESOLUTION'

    END AS internal_service_task

FROM evaluated;


-- ============================================================
-- 18. CUSTOMER COUNT VALIDATION
-- ============================================================

SELECT CASE

    WHEN COUNT(*) = COUNT(DISTINCT customer_id)

     AND COUNT(*) = (

        SELECT COUNT(*)

        FROM 'crm_customers.csv', rn_config

        WHERE registration_date <= as_of

     )

    THEN TRUE

    ELSE ERROR('Jumlah pelanggan tidak konsisten')

END

FROM renewal.decisions;


-- ============================================================
-- 19. RENEWAL DECISION VALIDATION
-- ============================================================

SELECT CASE

    WHEN COUNT(*) FILTER (

        WHERE selected_action = 'RENEWAL_REMINDER'

          AND (

            selected_channel IS NULL

            OR consent_personalization IS NOT TRUE

            OR open_tickets > 0

            OR contacts_14d >= 2

            OR membership_status <> 'ACTIVE'

            OR p_return IS NULL

            OR p_return < min_p

            OR expected_value_rp IS NULL

            OR expected_value_rp < min_ev_rp

            OR NOT (

                (
                    segment = 'Active'
                    AND elapsed = 30
                )

                OR

                (
                    segment = 'At Risk'
                    AND elapsed BETWEEN 31 AND 37
                    AND (
                        elapsed = 31
                        OR contacts_14d = 0
                    )
                )

            )

          )

    ) = 0

    THEN TRUE

    ELSE ERROR('Keputusan renewal tidak lolos pemeriksaan')

END

FROM renewal.decisions;


-- ============================================================
-- 20. COMMIT
-- ============================================================

COMMIT;


-- ============================================================
-- 21. DISPLAY RENEWAL PARAMETERS
-- ============================================================

SELECT *
FROM renewal.parameters;


-- ============================================================
-- 22. DISPLAY ALL SEGMENT STATISTICS
-- ============================================================

-- SELECT *
-- FROM renewal.day_profile_all_segments
-- ORDER BY day_after_purchase, segment;


-- ============================================================
-- 23. DISPLAY RENEWAL SEGMENT STATISTICS
-- ============================================================

-- SELECT *
-- FROM renewal.segment_stats
-- ORDER BY segment, day_after_purchase;


-- ============================================================
-- 24. DISPLAY FINAL RENEWAL DECISIONS
-- ============================================================

-- SELECT
--     segment,
--     reason_code,
--     selected_action,
--     COUNT(*) AS total
-- FROM renewal.decisions
-- GROUP BY ALL
-- ORDER BY segment, total DESC;


-- ============================================================
-- END OF RENEWAL BUSINESS RULES
-- ============================================================
