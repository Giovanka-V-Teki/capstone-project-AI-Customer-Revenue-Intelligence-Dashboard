param(
    [string]$RootDirectory = (Split-Path -Parent $PSScriptRoot),
    [switch]$PortSelectionOnly
)

$ErrorActionPreference = "Stop"
$root = [System.IO.Path]::GetFullPath($RootDirectory)
$backend = Join-Path $root "BACKEND"
$frontend = Join-Path $root "FRONT"
$database = Join-Path $root "hasil.duckdb"
$runtime = Join-Path $root ".vteki"
$venv = Join-Path $root ".venv"
$venvPython = Join-Path $venv "Scripts\python.exe"
$venvMarker = Join-Path $runtime "venv-root.txt"
$nodeMarker = Join-Path $runtime "node_modules-root.txt"
$requestedBackendPort = if ($env:VTEKI_BACKEND_PORT) {
    $env:VTEKI_BACKEND_PORT
}
else {
    "8000"
}
$requestedFrontendPort = if ($env:VTEKI_FRONTEND_PORT) {
    $env:VTEKI_FRONTEND_PORT
}
else {
    "5174"
}
$startedProcesses = [System.Collections.Generic.List[int]]::new()

function Test-LocalPortAvailable {
    param([int]$Port)

    $listener = $null
    try {
        $listener = [System.Net.Sockets.TcpListener]::new(
            [System.Net.IPAddress]::Loopback,
            $Port
        )
        $listener.Start()
        return $true
    }
    catch {
        return $false
    }
    finally {
        if ($listener) {
            $listener.Stop()
        }
    }
}

function Select-LocalPort {
    param(
        [string]$RequestedPort,
        [int]$DefaultPort,
        [int]$FallbackPort,
        [int[]]$ExcludedPorts = @()
    )

    $preferredPort = 0
    if (-not [int]::TryParse($RequestedPort, [ref]$preferredPort) -or
        $preferredPort -lt 1 -or $preferredPort -gt 65535) {
        throw "Nomor port tidak valid: $RequestedPort"
    }
    if ($ExcludedPorts -contains $preferredPort) {
        throw "Port $preferredPort sudah dipilih untuk layanan lain V-TEKI."
    }
    if (Test-LocalPortAvailable -Port $preferredPort) {
        return $preferredPort
    }

    $fallback = if ($preferredPort -eq $DefaultPort) {
        $FallbackPort
    }
    else {
        $preferredPort + 1
    }
    for ($candidate = $fallback; $candidate -le 65535; $candidate++) {
        if (($ExcludedPorts -notcontains $candidate) -and
            (Test-LocalPortAvailable -Port $candidate)) {
            Write-Host "Port $preferredPort sedang digunakan; memakai port alternatif $candidate."
            return $candidate
        }
    }
    throw "Port $preferredPort dan semua port alternatif berikutnya sedang digunakan."
}

function Save-ProcessRecord {
    param(
        [System.Diagnostics.Process]$Process,
        [string]$Path
    )
    $record = @{
        processId = $Process.Id
        startedAtUtc = $Process.StartTime.ToUniversalTime().ToString("o")
    }
    [System.IO.File]::WriteAllText(
        $Path,
        ($record | ConvertTo-Json -Compress),
        [System.Text.Encoding]::ASCII
    )
}

function Stop-StartedProcesses {
    foreach ($processId in $startedProcesses) {
        $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
        if ($process) {
            Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
        }
    }
}

function Wait-ForEndpoint {
    param(
        [string]$Url,
        [System.Diagnostics.Process]$ServiceProcess,
        [string]$ServiceName
    )
    $deadline = (Get-Date).AddSeconds(90)
    while ((Get-Date) -lt $deadline) {
        if ($ServiceProcess.HasExited) {
            throw "$ServiceName berhenti sebelum siap. Periksa log di $runtime."
        }
        try {
            $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
            if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 400) {
                return
            }
        }
        catch {
            Start-Sleep -Seconds 1
        }
    }
    throw "$ServiceName tidak merespons di $Url dalam 90 detik. Periksa log di $runtime."
}

function Show-StartupLogs {
    foreach ($logName in @(
        "backend-error.log",
        "backend.log",
        "frontend-error.log",
        "frontend.log"
    )) {
        $logPath = Join-Path $runtime $logName
        if (Test-Path -LiteralPath $logPath -PathType Leaf) {
            $log = Get-Content -LiteralPath $logPath -Tail 40
            if ($log) {
                Write-Host "--- $logName (baris terakhir) ---"
                $log | ForEach-Object { Write-Host $_ }
            }
        }
    }
}

try {
    Write-Host "[1/7] Memeriksa struktur project dan database DuckDB..."
    if (-not (Test-Path -LiteralPath $database -PathType Leaf)) {
        throw "Database DuckDB tidak ditemukan: $database. Salin hasil.duckdb asli ke root project; aplikasi tidak membuat database pengganti."
    }
    Write-Host "DuckDB ditemukan: $database"
    if (-not (Test-Path -LiteralPath (Join-Path $backend "requirements.txt"))) {
        throw "File BACKEND\requirements.txt tidak ditemukan."
    }
    if (-not (Test-Path -LiteralPath (Join-Path $frontend "package.json"))) {
        throw "File FRONT\package.json tidak ditemukan."
    }

    Write-Host "[2/7] Memilih port backend dan frontend..."
    $apiPort = Select-LocalPort -RequestedPort $requestedBackendPort `
        -DefaultPort 8000 -FallbackPort 8001
    $frontendPort = Select-LocalPort -RequestedPort $requestedFrontendPort `
        -DefaultPort 5174 -FallbackPort 5175 -ExcludedPorts @($apiPort)
    Write-Host "Port terpilih: backend=$apiPort, frontend=$frontendPort."
    if ($PortSelectionOnly) {
        exit 0
    }

    Write-Host "[3/7] Memeriksa Python dan Node.js..."
    $pythonCommand = Get-Command python -ErrorAction Stop
    $nodeCommand = Get-Command node -ErrorAction Stop
    $pythonVersion = (& $pythonCommand.Source --version 2>&1 | Out-String).Trim()
    if ($LASTEXITCODE -ne 0) {
        throw "Python tidak dapat dijalankan: $pythonVersion"
    }
    Write-Host "Python ditemukan: $pythonVersion"
    $pythonNumbers = (& $pythonCommand.Source -c "import sys; print('%s.%s' % sys.version_info[:2])").Trim().Split(".")
    if ([int]$pythonNumbers[0] -lt 3 -or ([int]$pythonNumbers[0] -eq 3 -and [int]$pythonNumbers[1] -lt 10)) {
        throw "Diperlukan Python 3.10 atau lebih baru. Versi terdeteksi: $pythonVersion"
    }

    $nodeVersion = (& $nodeCommand.Source -p "process.versions.node").Trim()
    if ($LASTEXITCODE -ne 0 -or -not $nodeVersion) {
        throw "Node.js tidak dapat dijalankan."
    }
    Write-Host "Node.js ditemukan: $nodeVersion"
    $nodeParts = $nodeVersion.Split(".")
    $nodeMajor = [int]$nodeParts[0]
    $nodeMinor = [int]$nodeParts[1]
    $nodeSupported = ($nodeMajor -eq 20 -and $nodeMinor -ge 19) -or
        ($nodeMajor -ge 22 -and ($nodeMajor -gt 22 -or $nodeMinor -ge 12))
    if (-not $nodeSupported) {
        throw "Diperlukan Node.js 20.19+ atau 22.12+. Versi terdeteksi: $nodeVersion"
    }

    New-Item -ItemType Directory -Path $runtime -Force | Out-Null

    Write-Host "[4/7] Memeriksa virtual environment Python..."
    $currentRoot = $root.TrimEnd("\")
    if ((Test-Path -LiteralPath $venv) -and
        (-not (Test-Path -LiteralPath $venvMarker) -or
        (Get-Content -LiteralPath $venvMarker -Raw).Trim() -ne $currentRoot)) {
        Remove-Item -LiteralPath $venv -Recurse -Force
    }
    if (-not (Test-Path -LiteralPath $venvPython -PathType Leaf)) {
        Write-Host "Membuat virtual environment Python..."
        & $pythonCommand.Source -m venv $venv
        if ($LASTEXITCODE -ne 0) { throw "Pembuatan virtual environment Python gagal." }
        [System.IO.File]::WriteAllText($venvMarker, $currentRoot)
    }

    Write-Host "[5/7] Memeriksa dependency backend..."
    $requirements = Join-Path $backend "requirements.txt"
    $requirementsHash = (Get-FileHash -LiteralPath $requirements -Algorithm SHA256).Hash
    $requirementsMarker = Join-Path $runtime "requirements.sha256"
    if (-not (Test-Path -LiteralPath $requirementsMarker) -or
        (Get-Content -LiteralPath $requirementsMarker -Raw).Trim() -ne $requirementsHash) {
        Write-Host "Memasang atau memperbarui dependency backend..."
        & $venvPython -m pip install --disable-pip-version-check -r $requirements
        if ($LASTEXITCODE -ne 0) { throw "Instalasi dependency backend gagal." }
        [System.IO.File]::WriteAllText($requirementsMarker, $requirementsHash)
    }

    Write-Host "[6/7] Memeriksa dependency frontend..."
    $packageLock = Join-Path $frontend "package-lock.json"
    $nodeModules = Join-Path $frontend "node_modules"
    $installFrontend = -not (Test-Path -LiteralPath $nodeModules -PathType Container) -or
        -not (Test-Path -LiteralPath $nodeMarker) -or
        (Get-Content -LiteralPath $nodeMarker -Raw).Trim() -ne $currentRoot
    if (Test-Path -LiteralPath $packageLock -PathType Leaf) {
        $lockHash = (Get-FileHash -LiteralPath $packageLock -Algorithm SHA256).Hash
        $lockMarker = Join-Path $runtime "package-lock.sha256"
        if (-not (Test-Path -LiteralPath $lockMarker) -or
            (Get-Content -LiteralPath $lockMarker -Raw).Trim() -ne $lockHash) {
            $installFrontend = $true
        }
    }
    if ($installFrontend) {
        Write-Host "Memasang dependency frontend..."
        Push-Location $frontend
        try {
            if (Test-Path -LiteralPath $packageLock -PathType Leaf) {
                & (Get-Command npm.cmd -ErrorAction Stop).Source ci --no-audit --no-fund
            }
            else {
                & (Get-Command npm.cmd -ErrorAction Stop).Source install --no-audit --no-fund
            }
            if ($LASTEXITCODE -ne 0) { throw "Instalasi dependency frontend gagal." }
        }
        finally {
            Pop-Location
        }
        [System.IO.File]::WriteAllText($nodeMarker, $currentRoot)
        if (Test-Path -LiteralPath $packageLock -PathType Leaf) {
            [System.IO.File]::WriteAllText($lockMarker, $lockHash)
        }
    }

    Write-Host "[7/7] Menyiapkan secret persisten dan konfigurasi runtime..."
    $secretFile = Join-Path $runtime "auth-secret"
    if (-not (Test-Path -LiteralPath $secretFile -PathType Leaf)) {
        $bytes = New-Object byte[] 48
        $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        try { $random.GetBytes($bytes) } finally { $random.Dispose() }
        $secret = [Convert]::ToBase64String($bytes)
        [System.IO.File]::WriteAllText($secretFile, $secret, [System.Text.Encoding]::ASCII)
    }
    $env:VTEKI_AUTH_SECRET = (Get-Content -LiteralPath $secretFile -Raw).Trim()
    $env:VTEKI_DEMO_LOGIN = "true"
    $env:VTEKI_ENVIRONMENT = "development"
    $env:VTEKI_CORS_ORIGINS = "http://127.0.0.1:$frontendPort,http://localhost:$frontendPort"
    $env:VTEKI_AUTH_COOKIE_SECURE = "false"
    $env:PYTHONPATH = $backend
    $env:DATABASE_PATH = $database
    $env:VITE_DEMO_LOGIN_ENABLED = "true"
    $env:VTEKI_API_TARGET = "http://127.0.0.1:$apiPort"
    $env:VTEKI_BACKEND_PORT = [string]$apiPort
    $env:VTEKI_FRONTEND_PORT = $frontendPort

    $apiPidFile = Join-Path $runtime "backend.pid"
    $frontendPidFile = Join-Path $runtime "frontend.pid"
    $apiOut = Join-Path $runtime "backend.log"
    $apiErr = Join-Path $runtime "backend-error.log"
    $frontendOut = Join-Path $runtime "frontend.log"
    $frontendErr = Join-Path $runtime "frontend-error.log"

    Write-Host "Menjalankan FastAPI pada http://127.0.0.1:$apiPort ..."
    $apiProcess = Start-Process -FilePath $venvPython `
        -ArgumentList @("-m", "uvicorn", "main:app", "--app-dir", "`"$backend`"", "--host", "127.0.0.1", "--port", $apiPort) `
        -WorkingDirectory $backend -RedirectStandardOutput $apiOut `
        -RedirectStandardError $apiErr -PassThru
    $startedProcesses.Add($apiProcess.Id)
    Save-ProcessRecord -Process $apiProcess -Path $apiPidFile
    Wait-ForEndpoint -Url "http://127.0.0.1:$apiPort/health" `
        -ServiceProcess $apiProcess -ServiceName "Backend FastAPI"

    $viteCli = Join-Path $frontend "node_modules\vite\bin\vite.js"
    if (-not (Test-Path -LiteralPath $viteCli -PathType Leaf)) {
        throw "Vite tidak ditemukan setelah instalasi dependency: $viteCli"
    }
    Write-Host "Menjalankan frontend pada http://127.0.0.1:$frontendPort ..."
    $frontendProcess = Start-Process -FilePath $nodeCommand.Source `
        -ArgumentList @("`"$viteCli`"", "--host", "127.0.0.1", "--port", $frontendPort, "--strictPort") `
        -WorkingDirectory $frontend -RedirectStandardOutput $frontendOut `
        -RedirectStandardError $frontendErr -PassThru
    $startedProcesses.Add($frontendProcess.Id)
    Save-ProcessRecord -Process $frontendProcess -Path $frontendPidFile
    Wait-ForEndpoint -Url "http://127.0.0.1:$frontendPort/" `
        -ServiceProcess $frontendProcess -ServiceName "Frontend Vite"

    Write-Host "Backend dan frontend siap. Membuka dashboard..."
    Start-Process "http://127.0.0.1:$frontendPort/"
    Write-Host "Untuk menghentikan seluruh layanan, jalankan STOP_VTEKI.bat."
}
catch {
    Stop-StartedProcesses
    [Console]::Error.WriteLine("ERROR: " + $_.Exception.Message)
    if (Test-Path -LiteralPath $runtime) {
        [Console]::Error.WriteLine("Log startup tersedia di: $runtime")
        Show-StartupLogs
    }
    exit 1
}
