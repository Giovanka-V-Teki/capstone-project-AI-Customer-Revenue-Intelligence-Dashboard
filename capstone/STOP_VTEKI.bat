@echo off
setlocal
for %%I in ("%~dp0.") do set "VTEKI_ROOT=%%~fI"
echo Stopping only V-TEKI processes recorded for "%VTEKI_ROOT%"...
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%VTEKI_ROOT%\scripts\stop_vteki.ps1" -RootDirectory "%VTEKI_ROOT%"
if errorlevel 1 (
    echo Gagal menghentikan layanan V-TEKI. Periksa pesan di atas.
    pause
    exit /b 1
)
endlocal
