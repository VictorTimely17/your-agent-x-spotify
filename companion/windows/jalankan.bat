@echo off
rem Jalankan Victor Companion (build dulu dengan build.ps1 bila dist belum ada)
if exist "%~dp0dist\VictorCompanion.exe" (
  "%~dp0dist\VictorCompanion.exe"
) else (
  echo dist\VictorCompanion.exe belum ada.
  echo Klik kanan build.ps1 - Run with PowerShell dulu ^(butuh .NET 8 SDK^).
  pause
)
