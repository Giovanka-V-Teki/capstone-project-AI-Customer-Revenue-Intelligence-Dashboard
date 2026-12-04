
import duckdb
import os

# =====================================================
# 1. KONFIGURASI DATABASE
# =====================================================

BASE = r"D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4"

DB_FILE = os.path.join(BASE, "hasil.duckdb")

if not os.path.exists(DB_FILE):
    raise FileNotFoundError(
        f"Database tidak ditemukan: {DB_FILE}"
    )

print("=" * 65)
print("AUDIT CUSTOMER ACTION DAN RENEWAL INTEGRATION")
print("=" * 65)

con = duckdb.connect(DB_FILE, read_only=True)

try:

    # =================================================
    # 2. STRUKTUR CUSTOMER ACTION INPUT
    # =================================================

    print("\n=== 1. STRUKTUR CUSTOMER ACTION INPUT ===")

    print(con.execute("""
        DESCRIBE customer_action_input
    """).fetchdf().to_string(index=False))


    # =================================================
    # 3. STRUKTUR RENEWAL DECISIONS
    # =================================================

    print("\n=== 2. STRUKTUR RENEWAL DECISIONS ===")

    print(con.execute("""
        DESCRIBE renewal.decisions
    """).fetchdf().to_string(index=False))


    # =================================================
    # 4. STRUKTUR CUSTOMER LIFECYCLE
    # =================================================

    print("\n=== 3. STRUKTUR CUSTOMER LIFECYCLE ===")

    print(con.execute("""
        DESCRIBE customer_lifecycle
    """).fetchdf().to_string(index=False))


    # =================================================
    # 5. DISTRIBUSI CUSTOMER ACTION
    # =================================================

    print("\n=== 4. DISTRIBUSI CUSTOMER ACTION ===")

    print(con.execute("""
        SELECT
            campaign_eligible,
            recommended_action,
            COUNT(*) AS total

        FROM customer_action_input

        GROUP BY ALL

        ORDER BY
            recommended_action,
            campaign_eligible
    """).fetchdf().to_string(index=False))


    # =================================================
    # 6. DISTRIBUSI RENEWAL DECISIONS
    # =================================================

    print("\n=== 5. DISTRIBUSI RENEWAL DECISIONS ===")

    print(con.execute("""
        SELECT
            segment,
            reason_code,
            selected_action,
            COUNT(*) AS total

        FROM renewal.decisions

        GROUP BY ALL

        ORDER BY
            segment,
            total DESC
    """).fetchdf().to_string(index=False))


    # =================================================
    # 7. PEMERIKSAAN JUMLAH CUSTOMER
    # =================================================

    print("\n=== 6. PEMERIKSAAN JUMLAH PELANGGAN ===")

    print(con.execute("""
        SELECT
            (SELECT COUNT(*)
             FROM customer_action_input)
                AS total_action,

            (SELECT COUNT(*)
             FROM renewal.decisions)
                AS total_renewal,

            (SELECT COUNT(DISTINCT customer_id)
             FROM customer_action_input)
                AS unique_action,

            (SELECT COUNT(DISTINCT customer_id)
             FROM renewal.decisions)
                AS unique_renewal
    """).fetchdf().to_string(index=False))


    # =================================================
    # 8. AUDIT RENEWAL YANG TIDAK TERINTEGRASI
    # =================================================

    print("\n=== 7. AUDIT RENEWAL YANG TIDAK TERINTEGRASI ===")

    renewal_mismatch = con.execute("""
        SELECT
            a.customer_id,
            a.lifecycle_stage,
            a.campaign_eligible,
            a.eligibility_reason,
            a.open_complaints,

            r.segment,
            r.reason_code,
            r.selected_action,
            r.selected_channel,

            i.final_recommended_action,
            i.execution_status

        FROM customer_action_input AS a

        INNER JOIN renewal.decisions AS r
            ON a.customer_id = r.customer_id

        INNER JOIN renewal.customer_action_recommendations AS i
            ON a.customer_id = i.customer_id

        WHERE r.selected_action = 'RENEWAL_REMINDER'
          AND i.final_recommended_action
              IS DISTINCT FROM 'Renewal Reminder'

        ORDER BY a.customer_id
    """).fetchdf()

    if renewal_mismatch.empty:
        print("[OK] Semua Renewal Reminder berhasil terintegrasi.")
    else:
        print(renewal_mismatch.to_string(index=False))

    print(
        f"\nJumlah Renewal Reminder tidak terintegrasi: "
        f"{len(renewal_mismatch)}"
    )


    # =================================================
    # 9. AUDIT RELATIONSHIP MANAGER
    # =================================================

    print("\n=== 8. AUDIT RELATIONSHIP MANAGER ===")

    rm_result = con.execute("""
        SELECT
            a.customer_id,
            a.lifecycle_stage,
            a.campaign_eligible,
            a.eligibility_reason,
            a.churn_risk,
            a.historical_clv,
            a.recommended_action,

            i.final_recommended_action,
            i.execution_status

        FROM customer_action_input AS a

        INNER JOIN renewal.customer_action_recommendations AS i
            ON a.customer_id = i.customer_id

        WHERE a.recommended_action =
              'Relationship Manager Review'

        ORDER BY
            a.campaign_eligible,
            a.customer_id
    """).fetchdf()

    print(rm_result.to_string(index=False))

    print("\nRingkasan Relationship Manager:")

    print(con.execute("""
        SELECT
            i.execution_status,
            a.campaign_eligible,
            COUNT(*) AS total

        FROM customer_action_input AS a

        INNER JOIN renewal.customer_action_recommendations AS i
            ON a.customer_id = i.customer_id

        WHERE a.recommended_action =
              'Relationship Manager Review'

        GROUP BY ALL

        ORDER BY
            i.execution_status,
            a.campaign_eligible
    """).fetchdf().to_string(index=False))


    # =================================================
    # 10. AUDIT DUPLIKASI HASIL INTEGRASI
    # =================================================

    print("\n=== 9. DUPLIKASI HASIL INTEGRASI ===")

    duplicate_result = con.execute("""
        SELECT
            COUNT(*) AS total_rows,

            COUNT(DISTINCT customer_id)
                AS unique_customers,

            COUNT(*) -
            COUNT(DISTINCT customer_id)
                AS duplicate_rows

        FROM renewal.customer_action_recommendations
    """).fetchdf()

    print(duplicate_result.to_string(index=False))


    # =================================================
    # 11. VALIDASI DISTRIBUSI REKOMENDASI FINAL
    # =================================================

    print("\n=== 10. DISTRIBUSI FINAL RECOMMENDATION ===")

    print(con.execute("""
        SELECT
            final_recommended_action,
            execution_status,
            COUNT(*) AS total_customers

        FROM renewal.customer_action_recommendations

        GROUP BY ALL

        ORDER BY total_customers DESC
    """).fetchdf().to_string(index=False))


    # =================================================
    # 12. VALIDASI TOTAL CUSTOMER INTEGRASI
    # =================================================

    print("\n=== 11. VALIDASI TOTAL CUSTOMER INTEGRASI ===")

    print(con.execute("""
        SELECT
            COUNT(*) AS total_rows,

            COUNT(DISTINCT customer_id)
                AS unique_customers,

            COUNT(*) FILTER (
                WHERE final_recommended_action IS NULL
            ) AS null_recommendations,

            COUNT(*) FILTER (
                WHERE execution_status IS NULL
            ) AS null_execution_status

        FROM renewal.customer_action_recommendations
    """).fetchdf().to_string(index=False))


    # =================================================
    # 13. SELESAI
    # =================================================

    print("\n" + "=" * 65)
    print("AUDIT CUSTOMER ACTION DAN RENEWAL SELESAI")
    print("=" * 65)
    

    # ======================================
    # 12. VALIDASI RENEWAL SUMBER VS INTEGRASI
    # ======================================

    print("\n=== 12. VALIDASI RENEWAL SUMBER VS INTEGRASI ===")

    print(con.execute("""
        SELECT
            r.selected_action,
            r.reason_code,
            a.campaign_eligible,
            a.eligibility_reason,
            a.open_complaints,
            i.final_recommended_action,
            i.execution_status,
            COUNT(*) AS total

        FROM renewal.decisions r

        JOIN customer_action_input a
            ON r.customer_id = a.customer_id

        JOIN renewal.customer_action_recommendations i
            ON r.customer_id = i.customer_id

        WHERE r.selected_action = 'RENEWAL_REMINDER'

        GROUP BY ALL

        ORDER BY total DESC
    """).fetchdf().to_string(index=False))


    # ======================================
    # 13. VALIDASI CAMPAIGN TIDAK ELIGIBLE
    # ======================================

    print("\n=== 13. CAMPAIGN TIDAK ELIGIBLE ===")

    print(con.execute("""
        SELECT
            final_recommended_action,
            execution_status,
            COUNT(*) AS total

        FROM renewal.customer_action_recommendations

        WHERE campaign_eligible = FALSE

        GROUP BY ALL

        ORDER BY total DESC
    """).fetchdf().to_string(index=False))


    # ======================================
    # 14. VALIDASI JUMLAH RENEWAL REMINDER
    # ======================================

    print("\n=== 14. RINGKASAN RENEWAL ===")

    print(con.execute("""
        SELECT
            COUNT(*) FILTER (
                WHERE r.selected_action = 'RENEWAL_REMINDER'
            ) AS renewal_eligible,

            COUNT(*) FILTER (
                WHERE i.final_recommended_action =
                      'Renewal Reminder'
            ) AS final_reminder,

            COUNT(*) FILTER (
                WHERE r.selected_action = 'RENEWAL_REMINDER'
                  AND i.final_recommended_action <>
                      'Renewal Reminder'
            ) AS not_integrated

        FROM renewal.decisions r

        JOIN renewal.customer_action_recommendations i
            ON r.customer_id = i.customer_id
    """).fetchdf().to_string(index=False))
    tables_to_check = [
    "customer_product_eligibility",
    "customer_churn_risk",
    "customer_clv",
    "customer_rfm",
    "customer_lifecycle"
]

    for table in tables_to_check:
        print(f"\n=== STRUKTUR {table.upper()} ===")
        print(
            con.execute(f"DESCRIBE {table}")
            .fetchdf()
            .to_string(index=False)
        )

finally:

    con.close()

    print("\nKoneksi database ditutup.")
