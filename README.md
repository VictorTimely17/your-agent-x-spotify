<p align="center"><img src="docs/logo/final/logo.svg" alt="ya×s — Your agent x Spotify" width="340"></p>

# Your agent x Spotify

Visualizer lirik layar penuh yang mengikuti lagu Spotify yang sedang kamu putar — tipografi kinetik raksasa gaya brutalism berwarna, kata yang sedang dinyanyikan menyala mengikuti vokal, tiga puluh dua style bergantian otomatis dan warnanya berganti tepat pada timing kata & baris, dan tampilannya cuma lirik plus satu tombol play/pause. Tanpa mikrofon, tanpa server, tanpa build step.

![Scene Kata Tunggal](docs/screenshots/tunggal.svg)

| Dinding Koran ber-stabilo | Raksasa Miring 3D + edge glow |
| --- | --- |
| ![Scene Dinding Koran](docs/screenshots/koran.svg) | ![Style Raksasa Miring 3D](docs/screenshots/raksasa.svg) |

> Gambar di atas adalah ilustrasi SVG dari scene aslinya.

## Scene

Tiga puluh dua style brutalism berwarna bergantian otomatis tiap baris lirik (semua kebagian adil dalam putaran 32 baris). Tepi layar menyala mengikuti warna kata yang sedang dinyanyikan (edge glow), dan di belakang lirik ada lapisan wallpaper bergerak — aurora warna palet atau artwork album yang diburamkan — yang bergeser mengikuti progres baris. Lirik aksara non-Latin (Arab RTL, Ibrani, Thai, CJK, Korea, Devanagari) tampil dengan font sistem yang sesuai aksaranya. — warna bertabrakan memenuhi layar (biru elektrik/kuning neon, magenta, merah, hijau asam, putih), border tebal, bayangan keras, sudut siku. Warna dan scene berganti **snap tepat pada timing** kata dan baris; kata yang ditahan vokal huruf terakhirnya memanjang mengikuti durasi tahan dan highlight-nya tidak loncat duluan ke kata berikutnya. Suara kedua/backing vocal yang di lirik tertulis dalam kurung (mis. "(I'm back)" di Back In Black) tampil sebagai stempel pop miring brutalist di pojok bawah saat sahutannya mulai dinyanyikan, jadi tidak berebut highlight dengan vokal utama.

1. **Kata Tunggal** — satu kata raksasa memenuhi layar, berganti per kata yang dinyanyikan; baris lengkapnya di strip bawah.
2. **Dinding Koran ber-stabilo** — kolom koran putih, kata aktif distabilo warna terang.
3. **Karaoke Putih** — latar putih, teks hitam raksasa, kata aktif berwarna tegas.
4. **Huruf Awal raksasa** — huruf pertama kata aktif dalam blok warna raksasa, barisnya di samping.
5. **Terowongan** — persegi konsentris berwarna, baris lirik dalam blok di tengah.
6. **Dinding Kata** — baris berulang memenuhi latar, baris aktif dalam blok kontras di tengah.
7. **Gradien Jatuh bercahaya** — gradien warna jatuh, kata aktif bercahaya.
8. **Tumpuk bertingkat** — baris sebelum/aktif/sesudah sebagai tingkat blok bergeser dengan bayangan keras.
9. **Marquee Ticker** — papan bursa: strip ticker berjalan atas/bawah, baris utama bergeser menengahkan kata aktif yang membesar berwarna.
10. **Split Duet** — layar terbagi diagonal dua blok warna, kata bergantian sisi kiri/kanan sebagai chip kontras.
11. **Vinyl Spin** — piringan hitam berputar lambat, kata-kata mengelilingi lingkaran, kata aktif raksasa di tengah label.
12. **Typewriter** — monospace di kertas bergaris, kursor blok berkedip mengikuti kata aktif.
13. **Outline Ghost** — kata raksasa garis tepi kosong, kata aktif terisi solid warna aksen.
14. **Sticker Collage** — kata-kata stiker miring warna bergantian, kata aktif pop seperti stempel.
15. **Raksasa Miring 3D** — kata aktif raksasa miring perspektif memenuhi layar.
16. **Stabilo Sapu** — sapuan highlighter mengikuti progres kata yang dinyanyikan.
17. **Papan Cerita** — panel komik sebelum/aktif/sesudah.
18. **Iris Lingkaran** — lingkaran konsentris membuka dari tengah.
19. **Konstelasi Bintang** — langit bintang berkelip di belakang lirik.
20. **Hentak** — kata aktif menghentak masuk.
21. **Putar Torsi** — baris miring berputar, kata aktif ikut memutar.
22. **Mosaik Ubin** — kata-kata ubin warna bergantian.
23. **Poster Lebar** — poster rata kiri raksasa bergaris aturan.
24. **Engsel** — kata aktif berayun turun seperti engsel.
25. **Lensa Cembung** — baris dalam lensa lingkaran, kata aktif membesar.
26. **Pental** — kata aktif terpental balik ke tempatnya.
27. **Editorial Serif** — tipografi majalah serif miring.
28. **Arkade Pixel** — monospace scanline gaya arcade.
29. **Daun Gugur** — kata miring jatuh, kata aktif tegak.
30. **Marquee Vertikal** — kolom kata dengan strip vertikal di tepi.
31. **Duet Warna** — dua warna bergantian per kata.
32. **Gelombang** — kata naik-turun seperti gelombang.

Saat intro atau jeda instrumental panjang, lirik tidak membeku redup: tampil layar hidup berisi judul lagu, countdown ke baris berikutnya, dan preview barisnya. Setiap ganti lagu ada transisi splash judul + artis lagu baru (~1,2 detik, dilewati kalau baris pertama sudah mulai). Saat lagu habis atau tidak ada lagu yang diputar, tampilannya cukup screen menunggu sederhana — tanpa screen penutup — dan langsung berganti ke splash/lirik begitu lagu berikutnya mulai.

## Cara pakai

**Coba langsung:** [victortimely17.github.io/your-agent-x-spotify](https://victortimely17.github.io/your-agent-x-spotify/) — tanpa install, tanpa server lokal.

Kamu butuh aplikasi Spotify Developer milikmu sendiri (gratis) supaya halaman ini boleh membaca lagu yang sedang diputar di akunmu. Sekali setup, setelah itu tinggal buka halamannya.

1. Buka [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard), login, lalu **Create app**. Nama dan deskripsi bebas.
2. Di pengaturan aplikasi, tambahkan **Redirect URI** yang persis sama dengan alamat halaman ini:
   - Jalan lokal: `http://127.0.0.1:5500/` (sesuaikan port server lokalmu; Spotify hanya mengizinkan `127.0.0.1` untuk HTTP, bukan `localhost`)
   - Versi live di atas: `https://victortimely17.github.io/your-agent-x-spotify/`
   - GitHub Pages milikmu sendiri: `https://<username>.github.io/your-agent-x-spotify/`
3. Salin **Client ID** aplikasinya.
4. Buka halaman visualizer, tempel Client ID, klik **Hubungkan ke Spotify**, setujui izinnya.
5. Putar lagu di Spotify (device mana pun di akunmu). Lirik muncul mengikuti lagu; ganti lagu, lirik lama langsung diganti lirik lagu baru.

## Multi-app & app desktop (tanpa Premium)

Selain mode Spotify di atas, visualizer punya **mode Companion**:
jalankan companion lokal di laptop Windows (`companion/`) atau app
desktop-nya (`desktop/`), lalu lirik mengikuti lagu dari app apa
pun — Spotify, Apple Music, YouTube Music di browser, dan app lain
yang muncul di panel volume Windows. Extension browser
(`extension/`) mengirim posisi persis dari tab musik. Tanpa Client
ID, tanpa Premium. Target akhirnya app desktop Windows dengan mode
wallpaper transparan click-through + tray; peta tahapannya di
[docs/DESKTOP-ROADMAP.md](docs/DESKTOP-ROADMAP.md).

Catatan:

- Membaca lagu yang diputar bisa dengan akun Spotify gratis. Tombol play/pause mengontrol playback sungguhan dan butuh **Spotify Premium** serta device yang aktif — kalau tidak ada device aktif, halaman akan bilang apa adanya.
- Client ID dan token hanya disimpan di `localStorage` browser perangkatmu. Tidak ada server, tidak ada data yang diunggah, dan tidak ada mikrofon/listening sama sekali.
- Kalau lirik terasa bergeser di lagu tertentu, **double-tap / double-click layar tepat saat sebuah baris mulai dinyanyikan**. Koreksinya disimpan untuk lagu itu dan ikut membantu lagu lain. Tanpa tombol tambahan.

## Menjalankan lokal

Tidak ada build step. Sajikan folder ini dengan server statis apa pun:

```bash
# Python
python3 -m http.server 5500 --bind 127.0.0.1
# lalu buka http://127.0.0.1:5500/
```

atau ekstensi Live Server di VS Code (pastikan alamatnya `127.0.0.1`, bukan `localhost`, dan Redirect URI di aplikasi Spotify-mu sama persis termasuk port dan garis miring di akhir).

Untuk GitHub Pages: aktifkan Pages dari branch `main` di pengaturan repo, lalu daftarkan URL Pages-nya sebagai Redirect URI tambahan di aplikasi Spotify-mu.

## Cara kerja sinkronisasi (singkat)

- Halaman membaca `currently-playing` dari Spotify Web API tiap 500 ms saat lagu diputar (350 ms menjelang lagu habis / snapshot basi / iklan, 1 detik saat pause; timer Web Worker supaya tab background tidak di-throttle), tapi jam liriknya tidak dihitung ulang tiap poll. Posisi diturunkan sekali per perubahan state dari **epoch = timestamp − progress**, lalu berjalan tepat 1.00×. Poll tunggal yang menyimpang diabaikan; seek besar diterima setelah dua poll sepakat, kecuali replay dari ujung lagu — satu snapshot segar berposisi kecil langsung melepas screen menunggu dan memulai countdown; satu klik play/pause juga langsung menggerakkan/membekukan jam sambil menunggu konfirmasi; pause membekukan jam.
- Lirik dari [LRCLIB](https://lrclib.net), dicari dengan judul persis Spotify **dan** judul bersih + artis utama (lagu berversi sped-up/live/remaster menyimpan liriknya di judul bersih). Kandidat dipilih dari keselarasan timestamp ke konsensus, bukan metadata durasi yang sering salah catat; versi sped-up memakai timing versi asli yang diskalakan ke durasinya bila itu yang ditemukan. Lagu yang hanya punya lirik polos tetap ditampilkan mengikuti durasi, dan hasil pencarian yang gagal tidak di-cache — dicoba ulang otomatis selama lagu masih diputar.
- Kalau LRCLIB punya **timestamp per kata asli** (`hasWordSync`), highlight kata mengikuti itu persis, termasuk kata yang ditahan lama. Kalau hanya per baris, gerakan kata di dalam baris adalah estimasi sadar frasa (awal frasa cepat, napas setelah koma, kata terakhir ditahan) — awal baris bisa tepat sementara kata di dalamnya perkiraan. Itu batas datanya, bukan janji nol delay.
- Identitas lagu adalah URI Spotify: ganti lagu membersihkan lirik lama seketika, respons lirik yang datang terlambat untuk lagu yang sudah dilewati dibuang, dan lagu tanpa lirik sinkron menampilkan keadaan kosong yang jujur, bukan lirik lagu sebelumnya.

Detail keputusan dan alasannya ada di [CLAUDE.md](CLAUDE.md) — file itu juga brief untuk siapa pun (termasuk Claude) yang mau menyempurnakan project ini.

## Struktur

```
index.html                  halaman + layar setup awal
assets/css/style.css        brutalism berwarna, 32 style + edge glow + wallpaper
assets/js/app.js            orkestrasi: polling, render loop, kalibrasi
assets/js/spotify.js        auth PKCE + Spotify Web API
assets/js/sync.js           jam epoch + kalibrasi (murni, teruji)
assets/js/lyrics.js         LRCLIB: parse, pilih kandidat, timing kata
assets/js/scenes.js         render 32 style + glow/wallpaper + interlude + splash
assets/js/companion.js      mode Companion multi-app (normalisasi snapshot lokal)
companion/                  server lokal Windows Media Session (multi-app)
extension/                  extension Chrome/Edge posisi tab musik
desktop/                    app desktop Windows (WPF + WebView2, click-through + tray)
docs/DESKTOP-ROADMAP.md     roadmap app desktop tahap demi tahap
tests/run-tests.mjs         uji logika: node tests/run-tests.mjs
docs/screenshots/           ilustrasi scene untuk README
```

## Uji

```bash
node tests/run-tests.mjs
```

Menguji jam epoch (snapshot beku, outlier, seek, pause/resume), parsing word-sync, pemilihan kandidat, distribusi frasa, interlude, dan kalibrasi — tanpa browser dan tanpa jaringan.

## Lisensi

MIT. Lirik disediakan LRCLIB dan tetap milik pemilik haknya masing-masing; project ini hanya menampilkannya.
