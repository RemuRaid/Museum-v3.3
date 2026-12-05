@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 24, then double-click Launch Museum again.
  pause
  exit /b 1
)
if not exist node_modules\vite\bin\vite.js (
  call npm.cmd ci
  if errorlevel 1 (
    echo The museum's dependencies could not be installed.
    pause
    exit /b 1
  )
)
node scripts\launch-museum.mjs
if errorlevel 1 pause
