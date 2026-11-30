
import duckdb
import os

BASE = r"D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4"

con = duckdb.connect()

files = [
    "branches.csv",
    "campaign_history.csv",
    "complaints.csv",
    "crm_customers.csv",
    "customer_consents.csv",
    "customer_identities.csv",
    "digital_interactions.csv",
    "membership_history.csv",
    "products.csv",
    "services.csv",
    "transactions.csv",
    "transaction_items.csv"
]

for file in files:
    path = os.path.join(BASE, file)

    print("\n" + "=" * 70)
    print("FILE:", file)
    print("=" * 70)

    result = con.execute(
        f"DESCRIBE SELECT * FROM read_csv_auto('{path}')"
    ).fetchall()

    for row in result:
        print(f"{row[0]} ({row[1]})")

con.close()
