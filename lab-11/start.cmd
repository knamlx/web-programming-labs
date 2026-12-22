@echo off
cd /d "%~dp0"
call npm run build && node scripts/start-local.js
pause
