# V-TEKI Customer & Revenue Intelligence Dashboard

Aplikasi lokal ini menjalankan frontend React + Vite, backend FastAPI, dan membaca data analitik secara read-only dari DuckDB.

## Persyaratan laptop

- Windows 10/11 64-bit.
- Python 3.10 atau lebih baru, dengan Python tersedia di `PATH`.
- Node.js 20.19+ atau 22.12+, dengan Node.js/npm tersedia di `PATH`.
- Koneksi internet saat pertama kali dijalankan untuk memasang dependency Python dan Node.js.
- Ruang penyimpanan untuk source project, dependency lokal, dan database.

## Menjalankan aplikasi

1. Pastikan `hasil.duckdb` ada di folder yang sama dengan `START_VTEKI.bat`.
2. Klik dua kali `START_VTEKI.bat`.
3. Tunggu sampai backend dan frontend siap. Browser akan dibuka otomatis di <http://127.0.0.1:5174/>.
4. Login demo dengan memilih role. Tidak diperlukan email atau password.

Pada startup pertama, launcher membuat `.venv`, memasang dependency, dan menyimpan secret lokal di `.vteki\auth-secret`. Startup berikutnya menggunakan konfigurasi tersebut. Folder runtime ini jangan dihapus ketika ingin mempertahankan secret dan dependency lokal.

## Login demo dan role

Mode demo hanya diaktifkan oleh launcher lokal dan endpoint demo menolak penggunaan di konfigurasi non-local. Pada halaman login, pilih **CRM**, **Marketing**, **Sales**, atau **Product**, lalu tekan **Sign in to demo dashboard**. Login akun permanen yang sudah terdaftar tetap tersedia melalui **Sign in with a permanent account**.

Session autentikasi menggunakan cookie HTTP-only dan berlaku sesuai batas waktu token. Refresh browser dalam masa berlaku akan memvalidasi ulang session melalui `/api/auth/me`. Logout hanya mengakhiri session; data DuckDB tidak dihapus.

## Lokasi database

Database yang digunakan adalah `hasil.duckdb` di root folder project, relatif terhadap kode backend. API membuka database yang sama dalam mode read-only. Jika file tidak ada, launcher berhenti dengan instruksi; aplikasi tidak membuat database kosong atau data dummy.

File DuckDB tidak disertakan di GitHub karena diabaikan oleh `.gitignore`. Sertakan file asli secara terpisah saat menyerahkan atau memindahkan project.

## Menghentikan aplikasi

Klik dua kali `STOP_VTEKI.bat`. Script hanya menghentikan proses dengan PID yang tercatat dan tervalidasi milik folder project ini. Jika terminal/browser ditutup, layanan tetap berjalan sampai dihentikan dengan file tersebut atau proses Windows dihentikan.

## Memindahkan ke laptop lain

1. Salin seluruh folder project, termasuk `BACKEND`, `FRONT`, kedua file BAT, `scripts`, dan `README.md`.
2. Salin database asli `hasil.duckdb` ke root folder project yang sama dengan `START_VTEKI.bat`.
3. Jangan menyalin `.venv` atau `FRONT\node_modules`; launcher membuat ulang dependency lokal jika folder runtime dipindahkan.
4. Instal Python dan Node.js sesuai persyaratan, kemudian klik `START_VTEKI.bat`.
5. Untuk salinan folder yang sama pada path baru, launcher mendeteksi perubahan lokasi dan membangun ulang dependency yang tidak portable.

Akun permanen yang sebelumnya tersimpan pada laptop lama tidak ikut dipindahkan karena auth store akun berada di lokasi data pengguna Windows. Demo role login tetap siap digunakan. Akun permanen dapat dipindahkan secara terpisah hanya melalui prosedur administrasi yang aman.

## Troubleshooting

- **Python/Node.js tidak ditemukan:** instal versi yang disyaratkan, aktifkan opsi menambahkan ke `PATH`, lalu buka ulang launcher.
- **Database tidak ditemukan:** pastikan file bernama `hasil.duckdb` ada di root project dan merupakan file asli. Jangan membuat file kosong.
- **Port 8000 atau 5174 sudah digunakan:** hentikan aplikasi lain yang menggunakan port tersebut, lalu jalankan ulang `START_VTEKI.bat`.
- **Pemasangan dependency gagal:** periksa koneksi internet, ruang disk, dan log dalam `.vteki`; jalankan ulang launcher setelah memperbaiki penyebabnya.
- **Backend/frontend gagal siap:** lihat `backend-error.log`, `backend.log`, `frontend-error.log`, dan `frontend.log` di `.vteki`.
- **Browser tidak terbuka otomatis:** buka <http://127.0.0.1:5174/> setelah startup menyatakan kedua layanan siap.
- **Demo login ditolak:** jalankan aplikasi melalui `START_VTEKI.bat`; endpoint demo memang hanya diaktifkan untuk origin localhost.
- **Session habis:** login kembali dan pilih role. Data customer tetap berada di DuckDB dan akan dibaca kembali dari API.
