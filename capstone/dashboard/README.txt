# Customer & Revenue Intelligence Dashboard

## Isi folder
- `app.py`: aplikasi dashboard Streamlit
- `requirements.txt`: daftar library Python

## Prasyarat
- Python 3.10 atau lebih baru
- Database `hasil.duckdb`
- Tabel `dashboard.customer_recommendations` sudah dibuat

## Instalasi di Windows / VS Code

Buka terminal VS Code pada folder tempat `app.py` disimpan.

Buat virtual environment:

```cmd
py -m venv .venv
```

Aktifkan:

```cmd
.venv\Scripts\activate
```

Install library:

```cmd
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Jalankan dashboard:

```cmd
python -m streamlit run app.py
```

Streamlit akan menampilkan alamat lokal, biasanya:

`http://localhost:8501`

Buka alamat tersebut di browser.

## Lokasi database

Aplikasi sudah menggunakan lokasi default:

`D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4\hasil.duckdb`

Jika database berada di lokasi lain, ubah lokasi pada kolom "Lokasi hasil.duckdb" di sidebar aplikasi.

## Catatan
- Aplikasi membaca database dalam mode read-only.
- Aplikasi tidak mengubah tabel SQL.
- Tombol Refresh dataset menghapus cache data Streamlit lalu membaca ulang database.
- Dataset yang digunakan: `dashboard.customer_recommendations`.
