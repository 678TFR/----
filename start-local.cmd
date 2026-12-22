@echo off
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
 echo Node.js is required.
 pause
 exit /b 1
)
if not exist node_modules\vite\package.json (
 echo Installing dependencies...
 call npm.cmd ci
 if errorlevel 1 exit /b 1
)
echo Longchuan - http://127.0.0.1:5173
call npm.cmd run dev
