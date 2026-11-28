<#
.SYNOPSIS
    Start, stop, restart, or check status of the AutoCare backend and frontend.
.EXAMPLE
    .\autocare.ps1 start
    .\autocare.ps1 stop
    .\autocare.ps1 status
    .\autocare.ps1 restart
#>
param(
    [Parameter(Position = 0)]
    [ValidateSet("start", "stop", "restart", "status")]
    [string]$Action = "start"
)

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $RootDir "backend"
$FrontendDir = Join-Path $RootDir "Frontend"
$LogDir = Join-Path $RootDir "logs"
$PidFile = Join-Path $LogDir "autocare-pids.json"

function Import-DotEnv {
    $envFile = Join-Path $RootDir ".env"
    if (Test-Path $envFile) {
        Get-Content $envFile | ForEach-Object {
            $line = $_.Trim()
            if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
                $parts = $line.Split("=", 2)
                $name = $parts[0].Trim()
                $value = $parts[1].Trim().Trim('"').Trim("'")
                [Environment]::SetEnvironmentVariable($name, $value, "Process")
            }
        }
    }
}

function Stop-ProcessTree {
    param([int]$ProcessId)
    if ($ProcessId -gt 0) {
        $proc = Get-Process -Id $ProcessId -ErrorAction SilentlyContinue
        if ($proc) {
            & taskkill /PID $ProcessId /T /F | Out-Null
        }
    }
}

function Start-Services {
    if (-not (Test-Path $LogDir)) {
        New-Item -ItemType Directory -Path $LogDir | Out-Null
    }

    if (Test-Path $PidFile) {
        Write-Host "PID file found. Checking if services are already running..." -ForegroundColor Yellow
        Stop-Services
    }

    Import-DotEnv

    $backendOut = Join-Path $LogDir "backend.log"
    $backendErr = Join-Path $LogDir "backend.err.log"
    $frontendOut = Join-Path $LogDir "frontend.log"
    $frontendErr = Join-Path $LogDir "frontend.err.log"

    Write-Host "Starting AutoCare Backend (Spring Boot on port 8080)..." -ForegroundColor Cyan
    $backendProc = Start-Process -FilePath "cmd.exe" `
        -ArgumentList "/c", "mvn spring-boot:run" `
        -WorkingDirectory $BackendDir `
        -RedirectStandardOutput $backendOut `
        -RedirectStandardError $backendErr `
        -PassThru `
        -WindowStyle Hidden

    Write-Host "Starting AutoCare Frontend (Vite on port 5173)..." -ForegroundColor Cyan
    $frontendProc = Start-Process -FilePath "cmd.exe" `
        -ArgumentList "/c", "npm run dev" `
        -WorkingDirectory $FrontendDir `
        -RedirectStandardOutput $frontendOut `
        -RedirectStandardError $frontendErr `
        -PassThru `
        -WindowStyle Hidden

    $pids = @{
        backendPid  = $backendProc.Id
        frontendPid = $frontendProc.Id
        startedAt   = (Get-Date).ToString("o")
    }
    $pids | ConvertTo-Json | Set-Content -Path $PidFile -Encoding UTF8

    Write-Host ""
    Write-Host "AutoCare started:" -ForegroundColor Green
    Write-Host "  Backend  PID: $($backendProc.Id)  -> http://localhost:8080  (logs: logs\backend.log)"
    Write-Host "  Frontend PID: $($frontendProc.Id) -> http://localhost:5173  (logs: logs\frontend.log)"
    Write-Host "Run '.\autocare.ps1 stop' to stop both services."
}

function Stop-Services {
    if (Test-Path $PidFile) {
        $pids = Get-Content $PidFile -Raw | ConvertFrom-Json
        if ($pids.backendPid) {
            Write-Host "Stopping Backend (PID $($pids.backendPid))..." -ForegroundColor Yellow
            Stop-ProcessTree -ProcessId $pids.backendPid
        }
        if ($pids.frontendPid) {
            Write-Host "Stopping Frontend (PID $($pids.frontendPid))..." -ForegroundColor Yellow
            Stop-ProcessTree -ProcessId $pids.frontendPid
        }
        Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
        Write-Host "AutoCare services stopped." -ForegroundColor Green
    } else {
        Write-Host "No running AutoCare PID file found ($PidFile)." -ForegroundColor Yellow
    }
}

function Get-ServicesStatus {
    if (-not (Test-Path $PidFile)) {
        Write-Host "AutoCare is not running (no PID file)." -ForegroundColor Yellow
        return
    }
    $pids = Get-Content $PidFile -Raw | ConvertFrom-Json
    $bRunning = [bool](Get-Process -Id $pids.backendPid -ErrorAction SilentlyContinue)
    $fRunning = [bool](Get-Process -Id $pids.frontendPid -ErrorAction SilentlyContinue)
    Write-Host "Backend  (PID $($pids.backendPid)):  $(if ($bRunning) { 'RUNNING' } else { 'STOPPED' })"
    Write-Host "Frontend (PID $($pids.frontendPid)): $(if ($fRunning) { 'RUNNING' } else { 'STOPPED' })"
}

switch ($Action) {
    "start"   { Start-Services }
    "stop"    { Stop-Services }
    "restart" { Stop-Services; Start-Services }
    "status"  { Get-ServicesStatus }
}
