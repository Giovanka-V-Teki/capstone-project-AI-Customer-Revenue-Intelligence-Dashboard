param(
    [string]$RootDirectory = (Split-Path -Parent $PSScriptRoot)
)

$ErrorActionPreference = "Stop"
$root = [System.IO.Path]::GetFullPath($RootDirectory).TrimEnd("\")
$runtime = Join-Path $root ".vteki"
$processFiles = @(
    @{ Path = (Join-Path $runtime "frontend.pid"); Kind = "frontend" },
    @{ Path = (Join-Path $runtime "backend.pid"); Kind = "backend" }
)
$foundProcessRecord = $false

foreach ($entry in $processFiles) {
    if (-not (Test-Path -LiteralPath $entry.Path -PathType Leaf)) {
        continue
    }
    $foundProcessRecord = $true
    try {
        $record = Get-Content -LiteralPath $entry.Path -Raw | ConvertFrom-Json
        $processId = [int]$record.processId
        $startedAtUtc = [DateTime]::Parse($record.startedAtUtc).ToUniversalTime()
    }
    catch {
        throw "Catatan proses tidak valid dalam $($entry.Path). File tidak dihapus demi keamanan."
    }
    $process = Get-CimInstance Win32_Process -Filter "ProcessId = $processId" -ErrorAction SilentlyContinue
    if ($process) {
        $processStartUtc = $process.CreationDate.ToUniversalTime()
        if ([Math]::Abs(($processStartUtc - $startedAtUtc).TotalSeconds) -gt 2) {
            throw "PID $processId sudah merujuk ke proses lain; tidak ada proses yang dihentikan."
        }
        $belongsToProject = $false
        if ($entry.Kind -eq "backend") {
            $expectedPython = Join-Path $root ".venv\Scripts\python.exe"
            $belongsToProject = $process.ExecutablePath -and
                $process.ExecutablePath.Equals($expectedPython, [System.StringComparison]::OrdinalIgnoreCase) -and
                $process.CommandLine -and
                $process.CommandLine.IndexOf("-m uvicorn main:app", [System.StringComparison]::OrdinalIgnoreCase) -ge 0 -and
                $process.CommandLine.IndexOf($root, [System.StringComparison]::OrdinalIgnoreCase) -ge 0
        }
        else {
            $expectedVite = Join-Path $root "FRONT\node_modules\vite\bin\vite.js"
            $belongsToProject = $process.CommandLine -and
                $process.CommandLine.IndexOf($expectedVite, [System.StringComparison]::OrdinalIgnoreCase) -ge 0 -and
                $process.CommandLine.IndexOf("--port", [System.StringComparison]::OrdinalIgnoreCase) -ge 0
        }
        if (-not $belongsToProject) {
            throw "PID $processId tidak cocok dengan proses $($entry.Kind) project ini; proses tidak dihentikan."
        }
        Stop-Process -Id $processId -Force
        Write-Host "Layanan $($entry.Kind) (PID $processId) dihentikan."
    }
    else {
        Write-Host "Layanan $($entry.Kind) sudah tidak berjalan."
    }
    Remove-Item -LiteralPath $entry.Path -Force
}

if (-not $foundProcessRecord) {
    Write-Host "Tidak ada catatan proses launcher di $runtime. Tidak ada proses yang dihentikan."
}
