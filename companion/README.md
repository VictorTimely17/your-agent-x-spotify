# Victor Companion (multi-app, tanpa Premium)

Companion lokal yang membuat visualizer bisa mengikuti lagu dari
**app musik apa pun di Windows**: Spotify desktop, Apple Music,
YouTube / YouTube Music di Chrome/Edge, dan app lain yang muncul di
panel volume Windows. Tanpa Client ID, tanpa Spotify Premium.

Cara kerjanya: Windows sendiri tahu lagu apa yang sedang diputar
(System Media Transport Controls). Companion membaca sesi media itu
— judul, artis, album, posisi, durasi, status play/pause, artwork —
dan menyajikannya ke visualizer di `http://127.0.0.1:17321/`
(localhost saja, tidak keluar laptop). Extension browser di folder
`../extension/` boleh mengirim posisi yang lebih persis dari tab
musik; data extension yang segar didahulukan.

## Cara menjalankan

Syarat build sekali: **.NET 8 SDK**
(https://dotnet.microsoft.com/download, SDK x64 Windows).

1. Buka PowerShell di folder `companion/windows/`.
2. Jalankan `.\build.ps1` — hasilnya `dist\VictorCompanion.exe`
   (self-contained, sesudah itu tidak perlu .NET untuk menjalankan).
3. Jalankan `dist\VictorCompanion.exe` (atau `jalankan.bat`).
4. Buka visualizer, di layar setup pilih **Hubungkan Companion**
   (alamat bawaan `http://127.0.0.1:17321`).
5. Putar lagu di app musik mana pun. Ganti app, lirik ikut ganti.

Mau sekalian jadi app desktop (jendela wallpaper click-through +
tray)? Lihat `../desktop/` dan `../docs/DESKTOP-ROADMAP.md` —
companion ini fondasinya, server yang sama tertanam di app desktop.

## Troubleshooting

- **"Companion tidak menjawab"** — exe belum jalan, atau port 17321
  dipakai app lain. Jalankan exe-nya dan biarkan jendelanya terbuka.
- **Lagu tidak terbaca** — pastikan app musiknya muncul di panel
  volume Windows (klik ikon speaker; judul lagu harus tampil di
  sana). App yang tidak mengekspos media session tidak bisa dibaca
  cara ini; untuk browser, muat extension-nya.
- **Posisi YouTube Music kurang persis** — muat `../extension/`
  sebagai extension unpacked supaya posisi tab dikirim langsung.
- **Play/pause ditolak** — sebagian app tidak menerima perintah dari
  sesi media; kontrol langsung dari app-nya.
- **Build gagal** — pastikan .NET 8 SDK terinstal (`dotnet --version`
  di PowerShell harus menjawab 8.x).
