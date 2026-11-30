
import duckdb

db_path = r"D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4\hasil.duckdb"

con = duckdb.connect(db_path, read_only=True)

print("=" * 65)
print("VALIDASI CUSTOMER ACTION INPUT")
print("=" * 65)

# 1. Memeriksa pelanggan yang tidak eligible
# tetapi masih mendapat rekomendasi campaign

query_1 = """
SELECT
    recommended_action,
    COUNT(*) AS jumlah_customer
FROM customer_action_input
WHERE campaign_eligible = FALSE
  AND recommended_action IN (
      'Win-back Campaign',
      'Retention Campaign'
  )
GROUP BY recommended_action;
"""

print("\n[1] Pelanggan tidak eligible tetapi mendapat campaign:")
print(con.execute(query_1).df().to_string(index=False))


# 2. Memeriksa distribusi eligibility dan action

query_2 = """
SELECT
    campaign_eligible,
    recommended_action,
    COUNT(*) AS jumlah_customer
FROM customer_action_input
GROUP BY
    campaign_eligible,
    recommended_action
ORDER BY
    campaign_eligible,
    recommended_action;
"""

print("\n[2] Distribusi eligibility berdasarkan action:")
print(con.execute(query_2).df().to_string(index=False))


# 3. Memeriksa pelanggan tanpa transaksi

query_3 = """
SELECT
    COUNT(*) AS jumlah_customer_tanpa_transaksi
FROM customer_lifecycle
WHERE total_transactions = 0;
"""

print("\n[3] Pelanggan tanpa transaksi:")
print(con.execute(query_3).df().to_string(index=False))


# 4. Memeriksa jumlah pelanggan dengan keluhan terbuka

query_4 = """
SELECT
    COUNT(*) AS jumlah_customer_keluhan_terbuka
FROM customer_action_input
WHERE open_complaints > 0;
"""

print("\n[4] Pelanggan dengan keluhan terbuka:")
print(con.execute(query_4).df().to_string(index=False))


# 5. Memeriksa konsistensi jumlah data dan duplikasi

tables = [
    "customer_lifecycle",
    "customer_churn_risk",
    "customer_clv",
    "customer_rfm",
    "customer_product_eligibility",
    "customer_action_input"
]

print("\n[5] Pemeriksaan jumlah baris dan duplikasi:")

for table in tables:
    query = f"""
    SELECT
        COUNT(*) AS total_baris,
        COUNT(DISTINCT customer_id) AS customer_unik
    FROM {table}
    """

    result = con.execute(query).fetchone()

    print(
        f"{table}: "
        f"{result[0]} baris | "
        f"{result[1]} customer unik"
    )

con.close()

print("\nVALIDASI SELESAI")
