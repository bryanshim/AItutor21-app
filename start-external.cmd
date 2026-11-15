@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File start-external.ps1
pause
