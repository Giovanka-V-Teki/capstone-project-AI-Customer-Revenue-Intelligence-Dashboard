
import duckdb
import os

BASE = r"D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4"
DB_FILE = os.path.join(BASE, "hasil.duckdb")

con = duckdb.connect(DB_FILE, read_only=True)

print("\n===== 1. PARAMETER RENEWAL =====")
print(con.execute("""
    SELECT * FROM renewal.parameters
""").fetchdf().to_string(index=False))

print("\n===== 2. PROFIL HARI RENEWAL =====")
print(con.execute("""
    SELECT
        day_after_purchase,
        cycles,
        returns_by_expiry,
        ROUND(p_return * 100, 2) AS return_probability_pct,
        ROUND(mean_return_spend, 2) AS mean_return_spend
    FROM renewal.day_profile
    ORDER BY day_after_purchase
""").fetchdf().to_string(index=False))

print("\n===== 3. STATISTIK PER SEGMEN =====")
print(con.execute("""
    SELECT
        segment,
        cycles,
        returns_by_expiry,
        ROUND(p_return * 100, 2) AS return_probability_pct,
        ROUND(mean_return_spend, 2) AS mean_return_spend
    FROM renewal.segment_stats
""").fetchdf().to_string(index=False))

print("\n===== 4. PELANGGAN ELIGIBLE =====")
print(con.execute("""
    SELECT
        customer_id,
        segment,
        elapsed,
        days_left,
        p_return,
        mean_return_spend,
        expected_revenue_rp,
        expected_value_rp,
        selected_action,
        selected_channel
    FROM renewal.decisions
    WHERE selected_action = 'RENEWAL_REMINDER'
    LIMIT 15
""").fetchdf().to_string(index=False))

con.close()
