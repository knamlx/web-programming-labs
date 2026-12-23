@echo off
cd /d "%~dp0"
chcp 65001 >nul
if not exist .venv\Scripts\python.exe (
  python -m venv .venv || goto end
  .venv\Scripts\python.exe -m pip install -r requirements.txt || goto end
)
.venv\Scripts\python.exe server.py
:end
pause
