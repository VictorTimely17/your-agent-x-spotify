# Build Victor Companion jadi satu exe Windows (self-contained,
# tidak perlu install .NET terpisah untuk menjalankannya).
# Syarat build: .NET 8 SDK (https://dotnet.microsoft.com/download).
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
dotnet publish -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -o .\dist
Write-Host ""
Write-Host "Selesai: dist\VictorCompanion.exe"
Write-Host "Jalankan exe itu, lalu buka visualizer dan pilih mode Companion."
