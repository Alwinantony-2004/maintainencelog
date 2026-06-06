# ====================================================
#   MQMH FLEET DASHBOARD - CLOUDFLARE PUBLIC TUNNEL
# ====================================================
#   * Self-Healing Loop Enabled (Auto-restarts on crash)
#   * Tunneling Port: 3000
#   * Host: 127.0.0.1
#   * Service: Cloudflare Quick Tunnels (trycloudflare.com)
#   * Limit: UNLIMITED requests, views, and bandwidth!
# ====================================================

$ErrorActionPreference = "SilentlyContinue"
Clear-Host

Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "   MQMH FLEET DASHBOARD - CLOUDFLARE PUBLIC TUNNEL" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "   * Powered by Cloudflare Quick Tunnels" -ForegroundColor Gray
Write-Host "   * Self-Healing Loop Enabled (Auto-restarts on crash)" -ForegroundColor Gray
Write-Host "   * Unlimited Views / Lifetime Requests: ENABLED" -ForegroundColor Green
Write-Host "   * Tunneling Port: 3000" -ForegroundColor Gray
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host ""

while ($true) {
    Write-Host "[!] Launching stable Cloudflare Quick Tunnel..." -ForegroundColor Yellow
    npx -y cloudflared tunnel --url http://localhost:3000
    
    Write-Host "[⚠️] Cloudflare Tunnel disconnected or timed out." -ForegroundColor Red
    Write-Host "[🔄] Reconnecting in 4 seconds..." -ForegroundColor Gray
    Write-Host ""
    Start-Sleep -Seconds 4
}
