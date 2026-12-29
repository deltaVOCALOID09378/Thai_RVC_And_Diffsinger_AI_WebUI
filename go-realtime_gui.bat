@echo off
setlocal enabledelayedexpansion
title DELTA SYNTH - Realtime Voice Changer GUI Launcher (Exclusive Role)
color 0A

:: ==============================================================================
:: File Name   : go-realtime_gui.bat
:: Version     : 1.1
:: Role        : EXCLUSIVE Realtime Desktop Voice Changer Launcher (realtime_gui.py)
:: Credit      : Made And Checked By DELTA SYNTH & Gemini AI
::               Original by Patiphat Wongyai (Delta) & RVC Project
:: ==============================================================================

chcp 65001 >nul
set "SCRIPT_DIR=%~dp0"
set "SCRIPT_DIR=%SCRIPT_DIR:~0,-1%"
cd /d "%SCRIPT_DIR%"

if not exist "logs" mkdir "logs"
set "LOG_FILE=%SCRIPT_DIR%\logs\launcher_realtime.log"
echo ============================================================ >> "%LOG_FILE%"
echo [%DATE% %TIME%] [START] go-realtime_gui.bat v1.1 initialized >> "%LOG_FILE%"

set "PATH=%SCRIPT_DIR%\runtime;%SCRIPT_DIR%\runtime\Scripts;%PATH%"
set "PYTHON_CMD=%SCRIPT_DIR%\runtime\python.exe"

if not exist "!PYTHON_CMD!" (
    echo [WARNING] Embedded runtime\python.exe not found. Falling back to global Python.
    echo [%DATE% %TIME%] [WARN] Embedded python missing; fallback to PATH python >> "%LOG_FILE%"
    set "PYTHON_CMD=python"
)

if not exist "%SCRIPT_DIR%\realtime_gui.py" (
    echo [ERROR] realtime_gui.py not found in workspace root.
    echo [%DATE% %TIME%] [ERROR] realtime_gui.py missing >> "%LOG_FILE%"
    pause
    exit /b 1
)

set "EXTRA_ARGS=%*"
if "%~1"=="" (
    echo ============================================================
    echo   DELTA SYNTH - Realtime Voice Changer GUI (Exclusive Role)
    echo ============================================================
    echo   [1] Standard Mode (CUDA / CPU Auto-Detect)
    echo   [2] DirectML Mode (AMD / Intel / External GPU)
    echo ============================================================
    set /p "rt_mode=Select acceleration mode [1/2, default=1]: "
    if "!rt_mode!"=="2" set "EXTRA_ARGS=--dml"
)

echo [INFO] Starting realtime_gui.py !EXTRA_ARGS! (Initial load may take ~15-20 seconds)...
echo [%DATE% %TIME%] [LAUNCH] "!PYTHON_CMD!" -I realtime_gui.py !EXTRA_ARGS! >> "%LOG_FILE%"
"!PYTHON_CMD!" -I realtime_gui.py !EXTRA_ARGS!

set "EXIT_CODE=!errorlevel!"
echo [%DATE% %TIME%] [EXIT] realtime_gui.py exited with code !EXIT_CODE! >> "%LOG_FILE%"
echo [INFO] Realtime GUI closed with exit code !EXIT_CODE!.
pause
exit /b !EXIT_CODE!
