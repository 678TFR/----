@echo off
setlocal
cd /d "%~dp0"
title Longchuan - Local Platform V0.10
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js is required.
  pause
  exit /b 1
)
if not exist "dist\index.html" (
  echo Local platform build missing. Run npm.cmd run build first.
  pause
  exit /b 1
)
echo Starting optimized local platform. Default quality: smooth.
node.exe scripts\serve-local.mjs --open
if errorlevel 1 pause
