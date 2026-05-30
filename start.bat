@echo off
title Charcha AI Launcher

echo.
echo  Starting Charcha AI...
echo.

start "Charcha Backend" cmd /k "cd /d %~dp0 && python backend.py"
start "Charcha Frontend" cmd /k "cd /d %~dp0\frontend && npm run dev"

echo  Backend  : http://localhost:8000
echo  Frontend : http://localhost:3000
echo.
echo  Waiting for servers to boot...
timeout /t 8 /nobreak >nul
start http://localhost:3000

echo.
echo  Browser opened. Close the Backend / Frontend windows to stop.
pause
