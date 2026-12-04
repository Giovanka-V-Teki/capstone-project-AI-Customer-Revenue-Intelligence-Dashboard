@echo off
setlocal
for %%I in ("%~dp0.") do set "VTEKI_ROOT=%%~fI"
if not defined VTEKI_FRONTEND_PORT set "VTEKI_FRONTEND_PORT=5174"
if not defined VTEKI_BACKEND_PORT set "VTEKI_BACKEND_PORT=8000"

echo V-TEKI project root: "%VTEKI_ROOT%"
echo Requested ports: backend %VTEKI_BACKEND_PORT%, frontend %VTEKI_FRONTEND_PORT%

where python >nul 2>nul
if errorlevel 1 (
    echo ERROR: Python tidak ditemukan. Instal Python 3.10 atau lebih baru dan aktifkan opsi Add Python to PATH.
    pause
    exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
    echo ERROR: Node.js tidak ditemukan. Instal Node.js 20.19+ atau 22.12+ dan aktifkan opsi Add to PATH.
    pause
    exit /b 1
)

echo Python and Node.js were found.

if not exist "%VTEKI_ROOT%\hasil.duckdb" (
    echo ERROR: File database hasil.duckdb tidak ditemukan di folder project.
    echo Salin database asli ke folder yang sama dengan START_VTEKI.bat. Database kosong tidak akan dibuat.
    pause
    exit /b 1
)

echo DuckDB found. Starting launcher...
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%VTEKI_ROOT%\scripts\start_vteki.ps1" -RootDirectory "%VTEKI_ROOT%"
if errorlevel 1 (
    echo.
    echo V-TEKI gagal dijalankan. Baca pesan error dan log di folder .vteki.
    pause
    exit /b 1
)

endlocal
