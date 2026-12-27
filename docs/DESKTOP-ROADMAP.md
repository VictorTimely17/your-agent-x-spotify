# Roadmap App Desktop — Your agent x Spotify

Target akhir: **app desktop Windows beneran** seperti app lirik
desktop referensi — lirik animasi mengikuti lagu dari app musik apa
pun, bisa jadi lapisan wallpaper transparan click-through di
belakang jendela, ada tray icon, dan autostart. Dokumen ini peta
tahapannya supaya bisa diikuti satu per satu.

## Pilihan teknologi shell

| Pilihan | Ukuran hasil | Build di laptop (Ryzen 5 6600H, 16 GB) | Akses Windows Media Session (SMTC) | Keputusan |
| --- | --- | --- | --- | --- |
| **.NET WPF + WebView2** | ~60–90 MB self-contained | Paling pasti: cukup .NET 8 SDK, satu perintah `dotnet publish` | Native WinRT (`Windows.Media.Control`), bahasa yang sama dengan companion | **Dipilih** |
| Tauri (Rust + WebView2) | ~10–20 MB | Perlu Rust + MSVC build tools, unduhan besar, build pertama lama | Lewat crate Windows, bisa tapi lebih banyak sambungan | Cadangan bila ukuran jadi masalah |
| Electron | ~150 MB+ | Node + packaging berat | Lewat modul native pihak ketiga | Tidak dipilih: paling berat untuk laptop ini |

Alasan singkat: yang menentukan bukan ukuran, tapi **kepastian
build dan akses SMTC**. .NET membaca sesi media Windows secara
native, frontend visualizer yang sudah ada dipakai ulang apa adanya
di WebView2, dan jendela transparan click-through + tray adalah
fitur bawaan WPF/Win32. Frontend yang sama juga tetap jalan sebagai
versi web (GitHub Pages) dan Space di Muse — satu logika sync,
tiga permukaan.

Catatan jujur beda permukaan:

- **Space di Muse**: hanya bisa membaca Spotify lewat koneksi
  Spotify Victor. Tidak bisa membaca laptopmu, jadi tidak bisa
  multi-app. Ini batas platform, bukan bug.
- **Versi web (GitHub Pages)**: mode Spotify (Client ID sendiri)
  atau mode Companion (membaca companion lokal di laptopmu).
- **App desktop**: multi-app penuh + wallpaper click-through + tray.

## Tahap 1 — Visual: 32 style + edge glow + moving wallpaper

Status: **selesai di kode, teruji test otomatis; menunggu tes mata
pemilik di lagu sungguhan.**

- 32 style rotasi adil per baris (14 lama + 18 baru original).
- Edge glow: tepi layar menyala mengikuti warna kata aktif.
- Moving wallpaper: lapisan aurora/artwork album diburamkan bergerak
  mengikuti progres baris di belakang lirik.
- Font stack aksara luas + `dir=auto` untuk lirik RTL/non-Latin.
- Aturan lama utuh: fullscreen + satu play/pause, held-word tidak
  loncat, snap >600 ms ke baris yang dinyanyikan. Screen lagu habis
  (SELESAI) dihapus 2026-12-27 atas permintaan pemilik — lagu habis
  cukup screen menunggu, jangan ditambah lagi tanpa diminta.
  hanya di akhir sebenarnya, tanpa mikrofon.

## Tahap 2 — Baca multi-app (Spotify / Apple Music / YouTube Music)

Status: **selesai di kode, teruji logika normalisasi + mock server;
belum teruji di laptop pemilik.**

- `companion/windows/`: server lokal C#/.NET membaca Windows System
  Media Transport Controls — sesi aktif Spotify desktop, Apple
  Music Windows, Chrome/Edge (YouTube, YouTube Music), dan app lain
  yang muncul di panel volume Windows. Judul, artis, album, posisi
  + waktu posisi, durasi, status play/pause, source app, thumbnail.
- `extension/`: extension Chrome/Edge (Manifest V3) mengirim posisi
  persis dari tab YouTube/YouTube Music/Spotify web/Apple Music
  web/SoundCloud ke companion lokal. Izin minimal, hanya domain
  musik itu, hanya ke 127.0.0.1.
- Visualizer mode **Companion**: tanpa Client ID, tanpa Premium;
  mode Spotify lama tetap ada.
- Play/pause diteruskan ke sesi media Windows.

## Tahap 3 — Bungkus jadi app desktop + instal di laptop

Status: **kode app selesai ditulis, belum di-build/diuji di laptop
pemilik** (build Windows tidak bisa dilakukan dari VM Linux Victor;
langkah terakhir memang harus di laptopmu, dan itu checkpoint
berikutnya).

- `desktop/`: app WPF + WebView2, server companion tertanam,
  frontend yang sama disalin build script ke `dist/wwwroot`.
- Build satu perintah: `desktop/build.ps1` (butuh .NET 8 SDK).
- Hasil: `dist/VictorDesktop.exe`, jalankan, putar lagu di app
  musik apa pun.

## Tahap 4 — Mode wallpaper click-through + tray + autostart

Status: **kode selesai ditulis bersama tahap 3, belum teruji di
laptop pemilik.**

- Ctrl+Alt+L / menu tray: jendela transparan memenuhi layar, klik
  menembus ke bawahnya, selalu di belakang (always-on-bottom).
- Menu tray: selalu di atas, jalankan saat Windows mulai
  (autostart), keluar. Klik dua kali tray: tampilkan jendela.
- Yang masih bisa ditambah sesudah teruji: beda style per monitor,
  galeri style/pin favorit, impor LRC/SRT/TTML, timing adjustment
  per lagu dari UI. Belum dijanjikan sebelum tahap 3 terbukti jalan.

## Checkpoint berikutnya (di laptopmu, satu per satu)

1. Instal **.NET 8 SDK** dari https://dotnet.microsoft.com/download
   (pilih SDK x64 untuk Windows).
2. Ambil repo terbaru (clone/unduh ZIP dari GitHub), buka PowerShell
   di folder `desktop/`, jalankan `.\build.ps1`.
3. Jalankan `dist\VictorDesktop.exe`. Putar lagu di **Spotify
   desktop** — lirik harus muncul mengikuti.
4. Ganti putar lagu di **YouTube Music** (Chrome/Edge) — lirik harus
   berganti mengikuti tanpa menyentuh app desktop. Bila posisinya
   terasa kurang persis, muat `extension/` sebagai extension
   unpacked (chrome://extensions → Developer mode → Load unpacked).
5. Coba **Apple Music Windows** bila ada. Laporkan app mana yang
   terbaca/tidak, dan delay-nya ke arah mana.
6. Terakhir coba mode wallpaper: klik kanan tray → mode wallpaper,
   pastikan klik menembus dan lirik tetap di belakang jendela.
