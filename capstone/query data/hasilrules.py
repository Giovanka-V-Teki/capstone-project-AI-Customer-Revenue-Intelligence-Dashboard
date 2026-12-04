
import duckdb
import os

BASE = r"D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4"

DB_FILE = os.path.join(BASE, "hasil.duckdb")

con = duckdb.connect(DB_FILE, read_only=True)

# Kolom kategori yang akan diperiksa
checks = {
    "customer_lifecycle": ["lifecycle_stage"],
    "customer_churn_risk": ["churn_risk"],
    "customer_clv": ["clv_segment"],
    "customer_rfm": ["rfm_segment"],
    "customer_product_eligibility": ["campaign_eligible"],
    "customer_action_input": ["recommended_action"]
}

for table, columns in checks.items():
    print("\n" + "=" * 60)
    print(f"TABEL: {table}")
    print("=" * 60)

    for column in columns:
        print(f"\nDistribusi {column}:")

        query = f"""
            SELECT
                {column},
                COUNT(*) AS jumlah_customer,
                ROUND(
                    COUNT(*) * 100.0 /
                    (SELECT COUNT(*) FROM {table}),
                    2
                ) AS persentase
            FROM {table}
            GROUP BY {column}
            ORDER BY jumlah_customer DESC
        """

        try:
            print(con.execute(query).df().to_string(index=False))
        except Exception as e:
            print(f"Kolom tidak ditemukan: {e}")

con.close()
