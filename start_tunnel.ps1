# ====================================================
#   MQMH FLEET DASHBOARD - PUBLIC TUNNEL CONTROLLER
# ====================================================
#   * Self-Healing Loop Enabled (Auto-restarts on crash)
#   * Tunneling Port: 3000
#   * Host: 127.0.0.1
# ====================================================

$ErrorActionPreference = "SilentlyContinue"
Clear-Host

Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "   MQMH FLEET DASHBOARD - PUBLIC TUNNEL CONTROLLER" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "   * Powered by LocalTunnel" -ForegroundColor Gray
Write-Host "   * Self-Healing Loop Enabled (Auto-restarts on crash)" -ForegroundColor Gray
Write-Host "   * Tunneling Port: 3000" -ForegroundColor Gray
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host ""

$subdomain = "abacus-mqmh-fleet"
$attempt = 1

while ($true) {
    Write-Host "[!] (Attempt $attempt) Starting secure public tunnel..." -ForegroundColor Yellow
    
    if ($attempt -gt 3) {
        Write-Host "[!] Subdomain reservation conflict suspected. Using random subdomain for maximum speed..." -ForegroundColor Magenta
        npx localtunnel --port 3000 --local-host 127.0.0.1
    } else {
        Write-Host "[!] Exposing via preferred subdomain: $subdomain" -ForegroundColor Gray
        npx localtunnel --port 3000 --subdomain $subdomain --local-host 127.0.0.1
    }
    
    Write-Host "[⚠️] Tunnel disconnected (socket closed, timeout, or server overload)." -ForegroundColor Red
    Write-Host "[🔄] Reconnecting in 4 seconds..." -ForegroundColor Gray
    Write-Host ""
    Start-Sleep -Seconds 4
    $attempt++
}
