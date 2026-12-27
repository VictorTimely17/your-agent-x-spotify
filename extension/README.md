# Extension Companion (Chrome / Edge)

Extension kecil yang mengirim judul, artis, dan **posisi persis**
lagu dari tab musik ke Victor Companion lokal
(`http://127.0.0.1:17321`), supaya lirik visualizer sinkron untuk
YouTube Music, YouTube, Spotify web, Apple Music web, dan
SoundCloud — seperti extension app lirik desktop referensi.

Privasi: hanya jalan di domain musik di atas, hanya membaca metadata
lagu + posisi pemutar di tab itu, hanya mengirim ke localhost
laptopmu sendiri. Tidak ada server luar, tidak ada data lain.

## Cara memuat (unpacked)

1. Jalankan Victor Companion (`../companion/`) atau app desktop
   (`../desktop/`) dulu.
2. Buka `chrome://extensions` (Edge: `edge://extensions`).
3. Nyalakan **Developer mode**.
4. Klik **Load unpacked**, pilih folder `extension/` ini.
5. Putar lagu di YouTube Music — visualizer mode Companion akan
   mengikuti posisi tab dengan persis, termasuk pause dan seek.
