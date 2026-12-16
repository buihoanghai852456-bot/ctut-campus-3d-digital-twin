@echo off
cd /d "%~dp0"
set "PY_EXE="
if exist "E:\NCKH2026\.ifc-tools\venv\Scripts\python.exe" (
    set "PY_EXE=E:\NCKH2026\.ifc-tools\venv\Scripts\python.exe"
) else (
    where py >nul 2>&1 && set "PY_EXE=py"
    if not defined PY_EXE where python >nul 2>&1 && set "PY_EXE=python"
)
if not defined PY_EXE (
    echo Khong tim thay Python. Hay cai Python 3 hoac chay Live Server / npx serve trong thu muc nay.
    pause
    exit /b 1
)
start "CTUT Campus 3D Server" /min "%PY_EXE%" -m http.server 8766 --bind 127.0.0.1
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8766/"
