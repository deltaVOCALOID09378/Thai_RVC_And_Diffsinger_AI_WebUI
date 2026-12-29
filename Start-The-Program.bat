@echo off
setlocal enabledelayedexpansion
title DELTA SYNTH - Main Studio WebUI Launcher (Port 9378)
color 0A

:: ==============================================================================
:: File Name   : Start-The-Program.bat
:: Version     : 1.9
:: Role        : EXCLUSIVE Main WebUI Studio Launcher (Program.py, Port 9378)
:: Credit      : Made And Checked By DELTA SYNTH & Gemini AI
::               Original by Patiphat Wongyai (Delta) & RVC Project
:: ==============================================================================

cd /d "%~dp0"
if not exist "logs" mkdir "logs"
set "LOG_FILE=%~dp0logs\launcher_webui.log"

echo ============================================================ >> "%LOG_FILE%"
echo [%DATE% %TIME%] [START] Start-The-Program.bat v1.9 initialized >> "%LOG_FILE%"

set "PYTHONUNBUFFERED=1"
set "PYTHONIOENCODING=utf-8"
set "PYTHONUTF8=1"
set "PYTHONDONTWRITEBYTECODE=0"
set "PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True"
set "CUDA_DEVICE_ORDER=PCI_BUS_ID"
set "DELTA_PORT=9378"

if "%NUMBER_OF_PROCESSORS%"=="" (
    set "OMP_NUM_THREADS=4"
    set "MKL_NUM_THREADS=4"
) else (
    if %NUMBER_OF_PROCESSORS% GEQ 8 (
        set "OMP_NUM_THREADS=8"
        set "MKL_NUM_THREADS=8"
    ) else (
        set "OMP_NUM_THREADS=%NUMBER_OF_PROCESSORS%"
        set "MKL_NUM_THREADS=%NUMBER_OF_PROCESSORS%"
    )
)

set "PATH=%~dp0;%~dp0runtime;%~dp0runtime\Scripts;%PATH%"
set "PYTHON_CMD=%~dp0runtime\python.exe"

if not exist "!PYTHON_CMD!" (
    echo [WARNING] Embedded runtime\python.exe not found. Falling back to global Python.
    echo [%DATE% %TIME%] [WARN] Embedded python missing; fallback to PATH python >> "%LOG_FILE%"
    set "PYTHON_CMD=python"
)

if not exist "%~dp0Program.py" (
    echo [ERROR] Core engine Program.py not found in workspace root.
    echo [%DATE% %TIME%] [ERROR] Program.py not found >> "%LOG_FILE%"
    pause
    exit /b 1
)

:LOOP
cls
echo ============================================================
echo   DELTA SYNTH - Main Studio WebUI Launcher (Exclusive Role)
echo ============================================================
echo [INFO] Role       : Launch Program.py (WebUI Studio Engine)
echo [INFO] CPU Threads: %OMP_NUM_THREADS% ^| Port: %DELTA_PORT%
echo [INFO] Log File   : %LOG_FILE%

set "TARGET_DIR=%~1"
if not "!TARGET_DIR!"=="" (
    echo [INFO] Drag-and-drop target detected: "!TARGET_DIR!"
    echo [%DATE% %TIME%] [INFO] Launching Program.py with target "!TARGET_DIR!" >> "%LOG_FILE%"
    "!PYTHON_CMD!" Program.py --pycmd "!PYTHON_CMD!" --port !DELTA_PORT! --target "!TARGET_DIR!"
) else (
    echo [INFO] Initializing DELTA RVC Studio on port !DELTA_PORT!...
    echo [%DATE% %TIME%] [INFO] Launching Program.py on port !DELTA_PORT! >> "%LOG_FILE%"
    "!PYTHON_CMD!" Program.py --pycmd "!PYTHON_CMD!" --port !DELTA_PORT!
)

set "EXIT_CODE=!errorlevel!"
echo [%DATE% %TIME%] [EXIT] Program.py exited with code !EXIT_CODE! >> "%LOG_FILE%"
echo.
echo ============================================================
echo [INFO] WebUI process closed with exit code !EXIT_CODE!.
echo ============================================================

shift
if not "%~1"=="" (
    echo [INFO] Next queued target detected: "%~1"
    echo [INFO] Press any key to continue...
    pause > nul
    goto LOOP
)

echo [INFO] Session ended cleanly. Press any key to exit.
pause > nul
exit /b !EXIT_CODE!