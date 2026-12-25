@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where.exe node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 or newer is required. Install Node.js, then start this file again.
  pause
  exit /b 1
)
node.exe server.mjs --open
if errorlevel 1 (
  echo.
  echo The local server could not start. See the message above.
  pause
  exit /b 1
)
