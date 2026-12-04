
import duckdb
import os

BASE = r"D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4"
DB_FILE = os.path.join(BASE, "hasil.duckdb")

con = duckdb.connect(DB_FILE, read_only=True)

try:
    print("\n=== KELAYAKAN EKONOMI SETIAP SEGMEN ===")

    result = con.execute("""
        WITH first_day AS (
            SELECT
                segment,
                MIN(day_after_purchase) AS trigger_day
            FROM renewal.day_profile_all_segments
            GROUP BY segment
        )

        SELECT
            p.segment,
            p.day_after_purchase,
            p.cycles,
            p.returns_by_expiry,

            ROUND(p.p_return * 100, 2)
                AS probability_pct,

            ROUND(p.mean_return_spend, 2)
                AS mean_transaction_rp,

            ROUND(
                p.p_return * p.mean_return_spend,
                2
            ) AS expected_revenue_rp,

            ROUND(
                p.p_return * p.mean_return_spend * 0.80,
                2
            ) AS expected_value_rp

        FROM renewal.day_profile_all_segments p

        JOIN first_day f
            ON p.segment = f.segment
            AND p.day_after_purchase = f.trigger_day

        ORDER BY expected_value_rp DESC
    """).fetchdf()

    print(result.to_string(index=False))
    
    print("\n=== BATAS KELAYAKAN AT RISK ===")

    print(con.execute("""
        SELECT
            p.day_after_purchase,
            p.cycles,
            ROUND(p.p_return * 100, 2) AS probability_pct,

            ROUND(
                p.p_return * p.mean_return_spend,
                2
            ) AS expected_revenue_rp,

            ROUND(
                p.p_return * p.mean_return_spend
                * k.business_weight - k.incentive_rp,
                2
            ) AS expected_value_rp,

            CASE
                WHEN p.p_return >= k.min_p
                 AND p.p_return * p.mean_return_spend
                     * k.business_weight - k.incentive_rp
                     >= k.min_ev_rp
                THEN 'LAYAK'
                ELSE 'TIDAK LAYAK'
            END AS eligibility

        FROM renewal.day_profile_all_segments p
        CROSS JOIN renewal.parameters k

        WHERE p.segment = 'At Risk'
        ORDER BY p.day_after_purchase
    """).fetchdf().to_string(index=False))


finally:
    con.close()
