@echo off
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
    echo npm is not installed or is not available in PATH.
    pause
    exit /b 1
)

if not exist "node_modules\express\package.json" (
    echo Installing project dependencies...
    call npm install
    if errorlevel 1 (
        pause
        exit /b 1
    )
)

if not exist "node_modules\sql.js\package.json" (
    echo Installing project dependencies...
    call npm install
    if errorlevel 1 (
        pause
        exit /b 1
    )
)

if not exist "node_modules\multer\package.json" (
    echo Installing project dependencies...
    call npm install
    if errorlevel 1 (
        pause
        exit /b 1
    )
)

start "Quorb API and SQLite" /D "%~dp0" cmd /k "npm run server"
call npm run dev -- --open
pause