@echo off
cd /d "%~dp0"
chcp 65001 >nul
title Lab 12 - TaskManager - PostgreSQL
.venv\Scripts\python.exe -X utf8 demo.py %*
if errorlevel 1 pause
