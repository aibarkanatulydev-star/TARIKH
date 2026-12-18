@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 24 LTS first.
  pause
  exit /b 1
)
if not exist node_modules\.bin\vite.cmd (
  call npm ci
  if errorlevel 1 goto failed
)
if not exist dist\sw.js (
  call npm run build
  if errorlevel 1 goto failed
)
call npm run preview -- --host 127.0.0.1 --port 4174 --strictPort --open
if not errorlevel 1 exit /b 0
:failed
echo If Tarikh is already running, visit http://127.0.0.1:4174/
pause
exit /b 1
