
import duckdb

db_path = r"D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4\hasil.duckdb"
con = duckdb.connect(db_path, read_only=True)

# 1. Lihat nama kolom pada tabel
print("\n=== STRUKTUR CUSTOMER ACTION INPUT ===")
print(con.execute("""
    DESCRIBE customer_action_input
""").df().to_string(index=False))

# 2. Lihat alasan eligibility berdasarkan action
print("\n=== DETAIL ALASAN INELIGIBLE ===")
print(con.execute("""
    SELECT *
    FROM customer_action_input
    WHERE campaign_eligible = FALSE
      AND recommended_action IN (
          'Win-back Campaign',
          'Relationship Manager'
      )
    LIMIT 15
""").df().to_string(index=False))

con.close()
