
import duckdb
import os
import re
import sys

# =====================================================
# 1. KONFIGURASI LOKASI FOLDER
# =====================================================

BASE = r"D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4"

# Lokasi file Python dan SQL
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

SQL_FILE = os.path.join(
    SCRIPT_DIR,
    "rules_queries_v2.sql"
)

# Lokasi database DuckDB
DB_FILE = os.path.join(BASE, "hasil.duckdb")


# =====================================================
# 2. FUNGSI BANTU
# =====================================================

def p(nama):
    """Menggabungkan folder dataset dengan nama file."""
    return os.path.join(BASE, nama)


def sql_string(value):
    """Mengamankan teks agar bisa digunakan sebagai SQL string."""
    return "'" + str(value).replace("'", "''") + "'"


def sql_identifier(value):
    """Mengamankan nama tabel atau kolom."""
    return '"' + str(value).replace('"', '""') + '"'


def baca_query_sql(sql):
    """
    Menghapus komentar SQL dan memisahkan
    perintah berdasarkan tanda titik koma.
    """

    # Menghapus komentar blok /* ... */
    sql = re.sub(
        r"/\*.*?\*/",
        "",
        sql,
        flags=re.DOTALL
    )

    # Menghapus komentar satu baris --
    sql = re.sub(
        r"--[^\r\n]*",
        "",
        sql
    )

    # Memisahkan query
    queries = [
        query.strip()
        for query in sql.split(";")
        if query.strip()
    ]

    return queries


# =====================================================
# 3. DAFTAR FILE CSV
# =====================================================

files = {
    "transactions": "transactions.csv",
    "transaction_items": "transaction_items.csv",
    "crm_customers": "crm_customers.csv",
    "customer_consents": "customer_consents.csv",
    "complaints": "complaints.csv",
    "campaign_history": "campaign_history.csv",
    "products": "products.csv",
    "services": "services.csv",
    "branches": "branches.csv",
    "customer_identities": "customer_identities.csv",
    "digital_interactions": "digital_interactions.csv",
    "membership_history": "membership_history.csv"
}


# =====================================================
# 4. DAFTAR TABEL HASIL BUSINESS RULES
# =====================================================

tabel_hasil = [
    "customer_lifecycle",
    "customer_churn_risk",
    "customer_clv",
    "customer_rfm",
    "customer_product_eligibility",
    "customer_action_input"
]


# =====================================================
# 5. MEMULAI PROGRAM
# =====================================================

print("=" * 70)
print("CUSTOMER & REVENUE INTELLIGENCE DASHBOARD")
print("=" * 70)


# =====================================================
# 6. MEMERIKSA FOLDER DATASET
# =====================================================

print("\n[1] Memeriksa folder dataset...")

if not os.path.isdir(BASE):
    raise FileNotFoundError(
        f"Folder dataset tidak ditemukan:\n{BASE}"
    )

print("[OK] Folder dataset ditemukan")


# =====================================================
# 7. MEMERIKSA SELURUH FILE CSV
# =====================================================

print("\n[2] Memeriksa seluruh file CSV...")

for nama, file_csv in files.items():

    lokasi = p(file_csv)

    if not os.path.isfile(lokasi):
        raise FileNotFoundError(
            f"File CSV tidak ditemukan:\n{lokasi}"
        )

    if os.path.getsize(lokasi) == 0:
        raise ValueError(
            f"File CSV kosong:\n{lokasi}"
        )

    print(f"[OK] {file_csv}")


# =====================================================
# 8. MEMERIKSA FILE SQL
# =====================================================

print("\n[3] Memeriksa file SQL...")

if not os.path.isfile(SQL_FILE):
    raise FileNotFoundError(
        f"""
File SQL tidak ditemukan:

{SQL_FILE}

Pastikan rules_queries_v2.sql berada
di folder yang sama dengan databasequrey.py.
"""
    )

ukuran_sql = os.path.getsize(SQL_FILE)

print("[OK] File SQL ditemukan")
print(f"[INFO] Ukuran file SQL: {ukuran_sql} bytes")

if ukuran_sql == 0:
    raise ValueError(
        """
File rules_queries_v2.sql benar-benar kosong.

Silakan masukkan query SQL ke dalam file tersebut.
"""
    )


# =====================================================
# 9. MEMBACA FILE SQL
# =====================================================

print("\n[4] Membaca SQL Business Rules...")

with open(
    SQL_FILE,
    "r",
    encoding="utf-8-sig"
) as file:

    sql = file.read()

print("[DEBUG] Isi awal file SQL:")
print(repr(sql[:500]))

queries = baca_query_sql(sql)

print(
    f"\n[OK] Jumlah query ditemukan: {len(queries)}"
)

if not queries:
    raise ValueError(
        """
File SQL tidak memiliki perintah SQL yang dapat dijalankan.

Periksa apakah file hanya berisi komentar
atau belum memiliki query.
"""
    )


# =====================================================
# 10. MEMBUAT KONEKSI DATABASE DUCKDB
# =====================================================

print("\n[5] Menghubungkan database DuckDB...")

con = duckdb.connect(DB_FILE)

print("[OK] Database berhasil terhubung!")

try:

    # =================================================
    # 11. MEMERIKSA STRUKTUR KOLOM CSV
    # =================================================

    print("\n[6] Memeriksa struktur kolom CSV...")

    for nama, file_csv in files.items():

        lokasi = p(file_csv)

        query = f"""
            DESCRIBE
            SELECT *
            FROM read_csv_auto({sql_string(lokasi)})
        """

        result = con.execute(query).df()

        print("\n" + "=" * 65)
        print("FILE:", file_csv)
        print("=" * 65)

        print(
            result[
                ["column_name", "column_type"]
            ].to_string(index=False)
        )

    # =================================================
    # 12. MEMBUAT VIEW DATASET CSV
    # =================================================

    print("\n[7] Membuat VIEW dari dataset CSV...")

    for nama, file_csv in files.items():

        lokasi = p(file_csv)

        query = f"""
            CREATE OR REPLACE VIEW {sql_identifier(nama)} AS
            SELECT *
            FROM read_csv_auto({sql_string(lokasi)})
        """

        con.execute(query)

        print(f"[OK] View {nama} berhasil dibuat")

    # =================================================
    # 13. MEMERIKSA VIEW
    # =================================================

    print("\n[8] Memeriksa VIEW database...")

    views = con.execute(
        "SHOW TABLES"
    ).df()["name"].tolist()

    for nama in files:

        if nama not in views:
            raise RuntimeError(
                f"VIEW {nama} gagal dibuat."
            )

        print(f"[OK] {nama}")

    # =================================================
    # 14. MENJALANKAN SQL BUSINESS RULES
    # =================================================

    print("\n[9] Menjalankan SQL Business Rules...")

    for i, query in enumerate(queries, start=1):

        print("\n" + "-" * 65)
        print(f"QUERY {i} DARI {len(queries)}")
        print("-" * 65)

        print(query[:500])

        try:

            result = con.execute(query)

            print(f"\n[OK] Query {i} berhasil dijalankan")

            # Menampilkan hasil SELECT atau WITH
            if re.match(
                r"^(SELECT|WITH)\b",
                query,
                re.IGNORECASE
            ):

                df = result.fetchdf()

                print("\nHasil query:")

                if len(df) > 20:
                    print(df.head(20).to_string(index=False))
                    print(
                        f"\n[INFO] Total baris: {len(df)}"
                    )
                else:
                    print(df.to_string(index=False))

        except Exception as e:

            print(f"\n[ERROR] Query {i} gagal dijalankan!")
            print("Pesan error:", str(e))

            raise

    # =================================================
    # 15. MEMERIKSA ENAM TABEL HASIL
    # =================================================

    print("\n[10] Memeriksa tabel hasil Business Rules...")

    tables = con.execute(
        "SHOW TABLES"
    ).df()["name"].tolist()

    for tabel in tabel_hasil:

        if tabel not in tables:

            raise RuntimeError(
                f"""
Tabel hasil '{tabel}' belum dibuat.

Pastikan rules_queries_v2.sql memiliki
perintah CREATE TABLE untuk tabel tersebut.
"""
            )

        jumlah = con.execute(
            f"SELECT COUNT(*) FROM {sql_identifier(tabel)}"
        ).fetchone()[0]

        print(
            f"[OK] {tabel} tersedia | {jumlah:,} baris"
        )

    # =================================================
    # 16. MEMBUAT FOLDER OUTPUT
    # =================================================

    print("\n[11] Mengekspor hasil Business Rules ke CSV...")

    for tabel in tabel_hasil:

        output = p(tabel + ".csv")

        con.execute(
            f"""
            COPY {sql_identifier(tabel)}
            TO {sql_string(output)}
            (HEADER, DELIMITER ',')
            """
        )

        print(
            f"[OK] {tabel}.csv berhasil dibuat"
        )

    # =================================================
    # 17. MEMERIKSA HASIL EXPORT
    # =================================================

    print("\n[12] Memeriksa hasil export...")

    for tabel in tabel_hasil:

        output = p(tabel + ".csv")

        if not os.path.isfile(output):
            raise RuntimeError(
                f"File hasil tidak ditemukan: {output}"
            )

        print(
            f"[OK] {tabel}.csv "
            f"({os.path.getsize(output):,} bytes)"
        )

finally:

    # Menutup koneksi database
    con.close()

    print("\n[INFO] Koneksi DuckDB ditutup.")


# =====================================================
# 18. SELESAI
# =====================================================

print("\n" + "=" * 70)
print("SEMUA PROSES BERHASIL DIJALANKAN!")
print("=" * 70)

print("\nLokasi database dan hasil CSV:")
print(BASE)

print("\nEnam file hasil:")

for tabel in tabel_hasil:
    print(f"- {tabel}.csv")

print("\nDatabase: hasil.duckdb")
print("\nSelesai!")
