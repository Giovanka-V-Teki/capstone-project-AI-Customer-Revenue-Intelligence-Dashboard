
import duckdb
import os

# ==========================================
# 1. KONFIGURASI FOLDER
# ==========================================

BASE = r"D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4"

DB_FILE = os.path.join(BASE, "hasil.duckdb")

SQL_FILE = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "renewal_berbasis_data.sql"
)

# ==========================================
# 2. PERIKSA FILE
# ==========================================

if not os.path.exists(DB_FILE):
    raise FileNotFoundError(f"Database tidak ditemukan: {DB_FILE}")

if not os.path.exists(SQL_FILE):
    raise FileNotFoundError(f"SQL tidak ditemukan: {SQL_FILE}")

required_files = [
    "transactions.csv",
    "crm_customers.csv",
    "customer_consents.csv",
    "complaints.csv",
    "campaign_history.csv"
]

for filename in required_files:
    path = os.path.join(BASE, filename)
    if not os.path.exists(path):
        raise FileNotFoundError(f"CSV tidak ditemukan: {path}")

print("[OK] Semua file tersedia")

# ==========================================
# 3. KONEKSI DATABASE LAMA
# ==========================================

con = duckdb.connect(DB_FILE)

try:
    # ======================================
    # 4. PERIKSA TABEL BUSINESS RULES
    # ======================================

    existing = con.execute("SHOW TABLES").fetchdf()
    print("\nTabel database:")
    print(existing)

    # ======================================
    # 5. BACA SQL RENEWAL
    # ======================================

    with open(SQL_FILE, "r", encoding="utf-8-sig") as f:
        sql = f.read()

    # Ganti nama CSV relatif dengan lokasi absolut
    for filename in required_files:
        absolute_path = os.path.join(BASE, filename).replace("\\", "/")
        sql = sql.replace(
            f"'{filename}'",
            "'" + absolute_path.replace("'", "''") + "'"
        )

    # ======================================
    # 6. JALANKAN SQL
    # ======================================

    print("\nMenjalankan Renewal Business Rules...")

    con.execute(sql)

    print("[SUCCESS] SQL Renewal berhasil dijalankan!")
    
    
    # ======================================
    # 8. JALANKAN CUSTOMER ACTION INTEGRATION
    # ======================================

    INTEGRATION_FILE = os.path.join(
        os.path.dirname(os.path.abspath(__file__)),
        "customer_action_integration.sql"
    )

    if not os.path.exists(INTEGRATION_FILE):
        raise FileNotFoundError(
            f"File integrasi tidak ditemukan: {INTEGRATION_FILE}"
        )

    print("\nMenjalankan Customer Action Integration...")

    with open(INTEGRATION_FILE, "r", encoding="utf-8-sig") as f:
        integration_sql = f.read()

    con.execute(integration_sql)

    print("[SUCCESS] Customer Action Integration berhasil!")

    # Periksa hasil integrasi
    print("\n=== HASIL CUSTOMER ACTION INTEGRATION ===")

    print(con.execute("""
        SELECT
            final_recommended_action,
            execution_status,
            COUNT(*) AS total
        FROM renewal.customer_action_recommendations
        GROUP BY ALL
        ORDER BY total DESC
    """).fetchdf().to_string(index=False))


    # ======================================
    # 7. PERIKSA HASIL
    # ======================================

    tables = [
        "renewal.interval_stats",
        "renewal.day_profile",
        "renewal.parameters",
        "renewal.segment_stats",
        "renewal.decisions"
    ]

    for table in tables:
        count = con.execute(
            f"SELECT COUNT(*) FROM {table}"
        ).fetchone()[0]

        print(f"[OK] {table}: {count} baris")

    print("\nRingkasan keputusan:")
    print(
        con.execute("""
            SELECT selected_action, reason_code,
                   COUNT(*) AS total
            FROM renewal.decisions
            GROUP BY ALL
            ORDER BY total DESC
        """).fetchdf().to_string(index=False)
    )
    
    print("\n=== VALIDASI REMINDER PER SEGMEN ===")

    print(con.execute("""
        SELECT
            segment,
            elapsed AS day_after_purchase,
            COUNT(*) AS eligible_customers,
            ROUND(AVG(p_return) * 100, 2)
                AS average_probability,
            ROUND(AVG(expected_value_rp), 2)
                AS average_expected_value
        FROM renewal.decisions
        WHERE selected_action = 'RENEWAL_REMINDER'
        GROUP BY segment, elapsed
        ORDER BY segment, elapsed
    """).fetchdf().to_string(index=False))

    print("\n=== VALIDASI KESELURUHAN ===")

    print(con.execute("""
        SELECT
            COUNT(*) AS total_eligible,
            COUNT(DISTINCT customer_id) AS unique_customers,
            COUNT(*) FILTER (
                WHERE segment = 'Active'
            ) AS active,
            COUNT(*) FILTER (
                WHERE segment = 'At Risk'
            ) AS at_risk,
            COUNT(*) FILTER (
                WHERE elapsed = 31
            ) AS at_risk_day_31,
            COUNT(*) FILTER (
                WHERE elapsed BETWEEN 32 AND 37
            ) AS at_risk_day_32_37
        FROM renewal.decisions
        WHERE selected_action = 'RENEWAL_REMINDER'
    """).fetchdf().to_string(index=False))


finally:
    con.close()
    print("\nKoneksi database ditutup.")
