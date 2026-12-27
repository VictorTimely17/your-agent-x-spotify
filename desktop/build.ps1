# Build app desktop Victor Desktop + salin frontend visualizer yang
# sama dengan versi web ke dist\wwwroot (tanpa duplikasi logika).
# Syarat: .NET 8 SDK. WebView2 Runtime sudah ada di Windows 11 dan
# kebanyakan Windows 10; bila belum, installer-nya gratis dari Microsoft.
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
dotnet publish -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -o .\dist
New-Item -ItemType Directory -Force .\dist\wwwroot | Out-Null
Copy-Item ..\index.html .\dist\wwwroot\
Copy-Item ..\assets .\dist\wwwroot\ -Recurse -Force
Copy-Item ..\favicon.ico, ..\favicon.svg, ..\apple-touch-icon.png, ..\icon-192.png, ..\icon-512.png, ..\maskable-512.png, ..\site.webmanifest .\dist\wwwroot\ -Force
Write-Host ""
Write-Host "Selesai: dist\VictorDesktop.exe"
Write-Host "Jalankan exe itu, putar lagu di Spotify/Apple Music/YouTube Music."
