# Victor Desktop — app desktop Windows

App desktop untuk Your agent x Spotify: lirik animasi 32 style
mengikuti lagu dari app musik apa pun (Spotify, Apple Music,
YouTube Music di browser, dll), dengan mode wallpaper transparan
click-through dan tray icon. Rencana tahapannya ada di
`../docs/DESKTOP-ROADMAP.md`.

Teknologi: **.NET WPF + WebView2**. Frontend visualizer yang sama
dengan versi web dipakai ulang (disalin build script ke
`dist/wwwroot`), server companion tertanam membaca Windows Media
Session. Dipilih dibanding Tauri/Electron karena build-nya paling
pasti di laptop pemilik dan akses SMTC-nya native — perbandingan
lengkapnya di roadmap.

## Build & jalankan

Syarat: **.NET 8 SDK** (https://dotnet.microsoft.com/download).
WebView2 Runtime sudah ada di Windows 11 dan kebanyakan Windows 10.

```powershell
cd desktop
.\build.ps1
.\dist\VictorDesktop.exe
```

Putar lagu di app musik mana pun; lirik mengikuti. Tanpa Client ID,
tanpa Premium, tanpa mikrofon.

## Mode jendela

- **Normal**: jendela biasa.
- **Wallpaper click-through** (Ctrl+Alt+L atau klik kanan tray):
  transparan memenuhi layar, klik menembus ke bawahnya, selalu di
  belakang jendela lain — lirik jadi lapisan wallpaper.
- **Selalu di atas** (menu tray): lirik melayang di atas app lain.
- **Autostart** (menu tray): jalankan saat Windows mulai.
- Klik dua kali tray: tampilkan jendela. Keluar dari menu tray.

Status jujur: kode selesai ditulis dan logika visualizer/companion
teruji otomatis, tetapi app desktop ini **belum di-build dan diuji
di laptop pemilik** — itu checkpoint berikutnya di roadmap.
