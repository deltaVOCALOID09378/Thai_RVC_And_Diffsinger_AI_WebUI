@echo off
setlocal EnableExtensions DisableDelayedExpansion
title DELTA SYNTH - Environment & Package Installer (Exclusive Role)

:: ==============================================================================
:: File Name   : Install-File.bat
:: Version     : 1.5
:: Role        : EXCLUSIVE Environment & Dependency Installer (UV / Pip)
:: Credit      : Made And Checked By DELTA SYNTH & Gemini AI
::               Original by Patiphat Wongyai (Delta) & RVC Project
:: ==============================================================================

set "SCRIPT_DIR=%~dp0"
set "TARGET_DIR=%~1"
if not defined TARGET_DIR set "TARGET_DIR=%SCRIPT_DIR%"
if not exist "%TARGET_DIR%\." if exist "%TARGET_DIR%" set "TARGET_DIR=%~dp1"

pushd "%TARGET_DIR%" >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Cannot open target directory: "%TARGET_DIR%"
    pause
    exit /b 1
)

if not exist "logs" mkdir "logs"
set "LOG_FILE=%CD%\logs\installer.log"
echo ============================================================ >> "%LOG_FILE%"
echo [%DATE% %TIME%] [START] Install-File.bat v1.5 in "%CD%" >> "%LOG_FILE%"

set "PYTHON="
if exist "runtime\python.exe" (
    set "PYTHON=%CD%\runtime\python.exe"
) else if exist "venv\Scripts\python.exe" (
    set "PYTHON=%CD%\venv\Scripts\python.exe"
)

if not defined PYTHON (
    echo [ERROR] Embedded runtime\python.exe or venv\Scripts\python.exe was not found.
    echo [%DATE% %TIME%] [ERROR] Python runtime not found >> "%LOG_FILE%"
    goto :end_script
)

set "PIP_DISABLE_PIP_VERSION_CHECK=1"
set "PYTHONUTF8=1"

where uv >nul 2>nul
if %errorlevel% neq 0 (
    echo [INFO] Installing UV package accelerator...
    echo [%DATE% %TIME%] [INFO] Installing UV >> "%LOG_FILE%"
    "%PYTHON%" -m pip install uv >> "%LOG_FILE%" 2>&1
)
where uv >nul 2>nul
if %errorlevel% equ 0 (
    set "PIP_CMD=uv pip"
) else (
    set "PIP_CMD="%PYTHON%" -m pip"
)

:menu_loop
cls
echo ===============================================================
echo   DELTA SYNTH - Environment ^& Dependency Installer (Exclusive)
echo ===============================================================
echo [INFO] Python : %PYTHON%
echo [INFO] Log    : %LOG_FILE%
echo ---------------------------------------------------------------
echo [1] Install a specific Python package by name
echo [2] Install from requirements.txt (Standard RVC Dependencies)
echo [3] Check installed packages and versions
echo [4] Upgrade pip and UV toolchain
echo [5] Install PyTorch CUDA 11.8 / CUDA 12.8 / CPU / DirectML
echo [0] Exit
echo ===============================================================
set /p "choice=Select an option (0-5): "

if "%choice%"=="1" goto :opt_specific
if "%choice%"=="2" goto :opt_reqs
if "%choice%"=="3" goto :opt_check
if "%choice%"=="4" goto :opt_pip
if "%choice%"=="5" goto :opt_torch
if "%choice%"=="0" goto :end_script
goto :menu_loop

:opt_specific
set /p "pkg_name=Enter package name to install: "
if not "%pkg_name%"=="" (
    echo [INFO] Installing %pkg_name%...
    echo [%DATE% %TIME%] [INSTALL] %pkg_name% >> "%LOG_FILE%"
    %PIP_CMD% install %pkg_name%
    echo [%DATE% %TIME%] [EXIT] code=%errorlevel% >> "%LOG_FILE%"
)
pause
goto :menu_loop

:opt_reqs
if exist "requirements.txt" (
    echo [INFO] Installing from requirements.txt...
    echo [%DATE% %TIME%] [INSTALL] requirements.txt >> "%LOG_FILE%"
    %PIP_CMD% install -r requirements.txt
    echo [%DATE% %TIME%] [EXIT] code=%errorlevel% >> "%LOG_FILE%"
) else (
    echo [WARNING] requirements.txt not found in %CD%.
)
pause
goto :menu_loop

:opt_check
echo [INFO] Listing installed Python packages...
"%PYTHON%" -m pip list
pause
goto :menu_loop

:opt_pip
echo [INFO] Upgrading pip and uv...
echo [%DATE% %TIME%] [UPGRADE] pip & uv >> "%LOG_FILE%"
"%PYTHON%" -m pip install --upgrade pip uv
pause
goto :menu_loop

:opt_torch
echo.
echo   [A] CUDA 11.8 (RTX 20/30/40)
echo   [B] CUDA 12.8 (RTX 50 / Latest)
echo   [C] DirectML (AMD / Intel / External GPU)
echo   [D] CPU Only
set /p "gpu_mode=Select backend (A/B/C/D): "
echo [%DATE% %TIME%] [TORCH] Selected backend=%gpu_mode% >> "%LOG_FILE%"
if /i "%gpu_mode%"=="A" %PIP_CMD% install --upgrade torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
if /i "%gpu_mode%"=="B" %PIP_CMD% install --upgrade torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu128
if /i "%gpu_mode%"=="C" %PIP_CMD% install --upgrade torch-directml
if /i "%gpu_mode%"=="D" %PIP_CMD% install --upgrade torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu
echo [%DATE% %TIME%] [EXIT] code=%errorlevel% >> "%LOG_FILE%"
pause
goto :menu_loop

:end_script
echo [%DATE% %TIME%] [DONE] Installer exited cleanly >> "%LOG_FILE%"
popd
exit /b 0