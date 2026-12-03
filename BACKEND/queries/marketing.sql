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
