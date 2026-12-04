
import duckdb
import os

# ==========================================
# 1. LOKASI DATABASE
# ==========================================

BASE = r"D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4"
DB_FILE = os.path.join(BASE, "hasil.duckdb")

if not os.path.exists(DB_FILE):
    raise FileNotFoundError(f"Database tidak ditemukan: {DB_FILE}")

con = duckdb.connect(DB_FILE)

try:

    print("=" * 65)
    print("BUILD FINAL DASHBOARD DATASET")
    print("=" * 65)

    # ======================================
    # 2. VALIDASI SUMBER DATA
    # ======================================

    source_tables = [
        "renewal.customer_action_recommendations",
        "customer_lifecycle",
        "customer_churn_risk",
        "customer_clv",
        "customer_rfm",
        "customer_product_eligibility"
    ]

    print("\n[1] VALIDASI TABEL SUMBER")

    for table in source_tables:

        result = con.execute(f"""
            SELECT
                COUNT(*) AS total_rows,
                COUNT(DISTINCT customer_id) AS unique_customers
            FROM {table}
        """).fetchone()

        total, unique = result

        print(
            f"{table}: {total} baris | "
            f"{unique} pelanggan unik"
        )

        if total != unique:
            raise ValueError(
                f"Duplikasi ditemukan pada {table}"
            )

    # ======================================
    # 3. BUAT SCHEMA DASHBOARD
    # ======================================

    con.execute("""
        CREATE SCHEMA IF NOT EXISTS dashboard
    """)

    # ======================================
    # 4. GABUNGKAN SELURUH DATA
    # ======================================

    print("\n[2] MEMBANGUN FINAL DASHBOARD DATASET...")

    con.execute("""

        CREATE OR REPLACE TABLE
        dashboard.customer_recommendations AS

        SELECT

            -- CUSTOMER PROFILE
            a.customer_id,
            a.full_name,
            a.membership_tier,
            a.lifecycle_stage,

            l.registration_date,
            l.membership_status,
            l.total_transactions AS lifecycle_transactions,
            l.total_spend AS lifecycle_total_spend,
            l.last_purchase_date,
            l.days_since_purchase,

            -- CHURN ANALYSIS
            a.churn_risk,
            a.churn_score,

            -- CUSTOMER VALUE
            a.historical_clv,
            a.clv_segment,
            c.total_revenue,
            c.average_transaction_value,

            -- RFM ANALYSIS
            a.rfm_segment,
            a.rfm_score,
            f.recency,
            f.frequency,
            f.monetary,
            f.recency_score,
            f.frequency_score,
            f.monetary_score,

            -- PRODUCT ELIGIBILITY
            p.has_channel_permission,
            p.consent_personalization,
            p.campaign_this_month,
            p.campaign_eligible AS product_campaign_eligible,
            p.eligibility_reason AS product_eligibility_reason,

            -- CUSTOMER ACTION
            a.campaign_eligible,
            a.eligibility_reason,
            a.open_complaints,
            a.original_action,
            a.action_priority,

            -- RENEWAL ANALYSIS
            a.last_purchase,
            a.expires_on,
            a.elapsed,
            a.days_left,
            a.renewal_segment,
            a.p_return,
            a.mean_return_spend,
            a.expected_revenue_rp,
            a.expected_value_rp,
            a.renewal_reason,
            a.renewal_action,
            a.selected_channel,

            -- FINAL RECOMMENDATION
            a.final_recommended_action,
            a.execution_status

        FROM renewal.customer_action_recommendations a

        LEFT JOIN customer_lifecycle l
            ON a.customer_id = l.customer_id

        LEFT JOIN customer_clv c
            ON a.customer_id = c.customer_id

        LEFT JOIN customer_rfm f
            ON a.customer_id = f.customer_id

        LEFT JOIN customer_product_eligibility p
            ON a.customer_id = p.customer_id

    """)

    # ======================================
    # 5. VALIDASI DATASET FINAL
    # ======================================

    print("\n[3] VALIDASI DATASET FINAL")

    result = con.execute("""
        SELECT
            COUNT(*) AS total_rows,
            COUNT(DISTINCT customer_id) AS unique_customers,
            COUNT(*) FILTER (
                WHERE final_recommended_action IS NULL
            ) AS null_recommendations,
            COUNT(*) FILTER (
                WHERE execution_status IS NULL
            ) AS null_execution_status
        FROM dashboard.customer_recommendations
    """).fetchdf()

    print(result.to_string(index=False))

    total = result.iloc[0]["total_rows"]
    unique = result.iloc[0]["unique_customers"]

    if total != unique:
        raise ValueError("Dataset final memiliki duplikasi!")

    if result.iloc[0]["null_recommendations"] > 0:
        raise ValueError("Ada rekomendasi yang kosong!")

    if result.iloc[0]["null_execution_status"] > 0:
        raise ValueError("Ada execution status yang kosong!")

    # ======================================
    # 6. DISTRIBUSI FINAL ACTION
    # ======================================

    print("\n[4] DISTRIBUSI FINAL RECOMMENDATION")

    print(con.execute("""
        SELECT
            final_recommended_action,
            COUNT(*) AS total_customers
        FROM dashboard.customer_recommendations
        GROUP BY final_recommended_action
        ORDER BY total_customers DESC
    """).fetchdf().to_string(index=False))

    # ======================================
    # 7. STRUKTUR DATASET
    # ======================================

    print("\n[5] STRUKTUR FINAL DASHBOARD")

    print(con.execute("""
        DESCRIBE dashboard.customer_recommendations
    """).fetchdf().to_string(index=False))

    # ======================================
    # 8. SELESAI
    # ======================================

    print("\n" + "=" * 65)
    print("FINAL DASHBOARD DATASET BERHASIL DIBUAT!")
    print("=" * 65)

    print("Schema : dashboard")
    print("Table  : customer_recommendations")
    print(f"Total  : {total:,} pelanggan")

except Exception as e:

    print("\n[ERROR]", str(e))
    raise

finally:

    con.close()
    print("\nKoneksi database ditutup.")
