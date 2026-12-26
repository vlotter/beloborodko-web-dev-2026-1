@echo off
setlocal
cd /d "%~dp0"
where python.exe >nul 2>nul
if errorlevel 1 (
    py -3 -B run.py
) else (
    python -B run.py
)
if errorlevel 1 pause
