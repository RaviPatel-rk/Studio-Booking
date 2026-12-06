<#
.SYNOPSIS
  Puts the running app on a public HTTPS URL you can send to someone.

.DESCRIPTION
  The frontend calls the API at the relative path /api/v1 and Vite proxies
  that to the api-gateway, so one tunnel carries both the app and the API.
  Nothing else is exposed: PostgreSQL, Eureka, the config server and the
  services themselves stay on localhost.

  Start the backend first. This script only tunnels the frontend.

.PARAMETER Provider
  cloudflare (default) gives visitors the app directly.
  ngrok shows a "you are about to visit" warning page first on the free plan,
  which visitors have to click through.

.EXAMPLE
  .\share.ps1
  .\share.ps1 -Provider ngrok
#>
param(
  [ValidateSet('cloudflare', 'ngrok')]
  [string]$Provider = 'cloudflare'
)

$ErrorActionPreference = 'Stop'
$frontend = Join-Path $PSScriptRoot '..\frontend' | Resolve-Path

# The gateway sits on 8090 on this machine because PEMHTTPD-x64 (installed
# alongside PostgreSQL) holds 8080. If this check fails the app will load but
# every API call will 502, so stop here rather than hand out a broken link.
try {
  $health = Invoke-RestMethod -Uri 'http://localhost:8090/actuator/health' -TimeoutSec 5
  if ($health.status -ne 'UP') { throw "gateway reported '$($health.status)'" }
  Write-Host "api-gateway: UP" -ForegroundColor Green
} catch {
  Write-Host "api-gateway is not reachable on :8090 - start the backend first." -ForegroundColor Red
  Write-Host "The page would load but every API call would fail." -ForegroundColor Red
  exit 1
}

# dev:share loads .env.share, which allows tunnel hostnames and points the
# hot-reload socket at 443. Plain `npm run dev` refuses tunnel Host headers.
$vite = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue
if ($vite) {
  Write-Host "Reusing the dev server already on :5173." -ForegroundColor Yellow
  Write-Host "Tunnel hostnames are allowed in both modes, so the link will work" -ForegroundColor DarkGray
  Write-Host "either way. Plain 'npm run dev' just has no hot reload for visitors." -ForegroundColor DarkGray
} else {
  Write-Host "Starting Vite in share mode..." -ForegroundColor Cyan
  Start-Process -FilePath 'npm.cmd' -ArgumentList 'run', 'dev:share' -WorkingDirectory $frontend
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Milliseconds 700
    if (Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue) { break }
  }
}

Write-Host "`nOpening the tunnel. The public URL appears below." -ForegroundColor Cyan
Write-Host "Closing this window takes the link offline.`n" -ForegroundColor DarkGray

if ($Provider -eq 'cloudflare') {
  $cf = 'C:\Program Files (x86)\cloudflared\cloudflared.exe'
  if (-not (Test-Path $cf)) { $cf = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source }
  if (-not $cf) {
    Write-Host "cloudflared missing. Install: winget install Cloudflare.cloudflared" -ForegroundColor Red
    exit 1
  }
  & $cf tunnel --url http://localhost:5173 --no-autoupdate
} else {
  ngrok http 5173
}
