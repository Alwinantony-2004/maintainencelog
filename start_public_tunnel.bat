@echo off
title MQMH Fleet Dashboard - Public Tunnel Controller
color 0B
echo ====================================================
echo   MQMH FLEET DASHBOARD - PUBLIC TUNNEL CONTROLLER
echo ====================================================
echo   * Powered by LocalTunnel
echo   * Self-Healing Loop Enabled (Auto-restarts on crash)
echo   * Tunneling Port: 3000
echo   * Target IP: 127.0.0.1
echo ====================================================
echo.

:loop
echo [!] Starting secure public tunnel...
call npx localtunnel --port 3000 --subdomain abacus-mqmh-fleet --local-host 127.0.0.1
echo.
echo [⚠️] Tunnel disconnected (e.g. browser tab closed or socket reset).
echo [🔄] Auto-restarting in 3 seconds to keep your public link alive...
echo.
timeout /t 3 >nul
goto loop
