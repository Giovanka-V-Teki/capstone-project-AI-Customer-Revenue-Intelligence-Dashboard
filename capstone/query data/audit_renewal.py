
import duckdb
import os

# ==========================================
# 1. KONFIGURASI DATABASE
# ==========================================

BASE = r"D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4"

DB_FILE = os.path.join(BASE, "hasil.duckdb")

# ==========================================
# 2. PERIKSA DATABASE
# ==========================================

if not os.path.exists(DB_FILE):
    raise FileNotFoundError(
        f"Database tidak ditemukan: {DB_FILE}"
    )

con = duckdb.connect(DB_FILE, read_only=True)

try:

    # ======================================
    # 3. PERIKSA RENTANG HARI RENEWAL
    # ======================================

    print("\n=== 1. RENTANG HARI RENEWAL ===")

    print(con.execute("""
        SELECT
            MIN(day_after_purchase) AS first_day,
            MAX(day_after_purchase) AS last_day,
            COUNT(*) AS available_days
        FROM renewal.day_profile
    """).fetchdf().to_string(index=False))

    # ======================================
    # 4. HASIL BERDASARKAN SEGMEN
    # ======================================

    print("\n=== 2. HASIL BERDASARKAN SEGMEN ===")

    print(con.execute("""
        SELECT
            segment,
            COUNT(*) AS customers,
            COUNT(*) FILTER (
                WHERE selected_action = 'RENEWAL_REMINDER'
            ) AS eligible,
            COUNT(*) FILTER (
                WHERE selected_action = 'NO_ACTION'
            ) AS no_action
        FROM renewal.decisions
        GROUP BY segment
        ORDER BY customers DESC
    """).fetchdf().to_string(index=False))

    # ======================================
    # 5. ALASAN KEPUTUSAN PER SEGMEN
    # ======================================

    print("\n=== 3. ALASAN KEPUTUSAN PER SEGMEN ===")

    print(con.execute("""
        SELECT
            segment,
            reason_code,
            COUNT(*) AS total
        FROM renewal.decisions
        GROUP BY segment, reason_code
        ORDER BY segment, total DESC
    """).fetchdf().to_string(index=False))

    # ======================================
    # 6. STATISTIK SIKLUS
    # ======================================

    print("\n=== 4. INTERVAL STATISTICS ===")

    print(con.execute("""
        SELECT *
        FROM renewal.interval_stats
    """).fetchdf().to_string(index=False))

    # ======================================
    # 7. PARAMETER RENEWAL
    # ======================================

    print("\n=== 5. PARAMETER RENEWAL ===")

    print(con.execute("""
        SELECT *
        FROM renewal.parameters
    """).fetchdf().to_string(index=False))

    # ======================================
    # 8. PROFIL RENEWAL SELURUH SEGMEN
    # ======================================

    print("\n=== 6. PROFIL RENEWAL SELURUH SEGMEN ===")

    tables = con.execute("""
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'renewal'
    """).fetchdf()["table_name"].tolist()

    if "day_profile_all_segments" in tables:

        print(con.execute("""
            SELECT
                day_after_purchase,
                segment,
                cycles,
                returns_by_expiry,
                ROUND(p_return * 100, 2) AS probability_pct,
                ROUND(mean_return_spend, 2) AS average_spend
            FROM renewal.day_profile_all_segments
            ORDER BY day_after_purchase, segment
        """).fetchdf().to_string(index=False))

    else:
        print(
            "[INFO] Tabel day_profile_all_segments belum tersedia."
        )
        print(
            "Tambahkan query audit ke renewal_berbasis_data.sql "
            "dan jalankan ulang SQL renewal terlebih dahulu."
        )

    print("\n=== AUDIT SELESAI ===")

finally:

    con.close()
    print("\nKoneksi database ditutup.")
