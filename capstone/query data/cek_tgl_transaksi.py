
import duckdb

DB_FILE = r"D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4\hasil.duckdb"

con = duckdb.connect(DB_FILE, read_only=True)

print("\n=== TANGGAL TRANSAKSI ===")

print(con.execute("""
    SELECT
        MIN(last_purchase_date) AS transaksi_terlama,
        MAX(last_purchase_date) AS transaksi_terbaru,
        CURRENT_DATE AS tanggal_sekarang
    FROM customer_lifecycle
""").df().to_string(index=False))


print("\n=== DISTRIBUSI JARAK HARI TRANSAKSI ===")

print(con.execute("""
    SELECT
        CASE
            WHEN last_purchase_date IS NULL
                THEN 'Belum Pernah Transaksi'

            WHEN days_since_purchase <= 30
                THEN '0-30 hari'

            WHEN days_since_purchase <= 90
                THEN '31-90 hari'

            WHEN days_since_purchase <= 150
                THEN '91-150 hari'

            ELSE '>150 hari'
        END AS periode,

        COUNT(*) AS jumlah_customer

    FROM customer_lifecycle

    GROUP BY periode
    ORDER BY jumlah_customer DESC
""").df().to_string(index=False))

con.close()
