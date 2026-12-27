// Tiga puluh dua style brutalism berwarna gaya kinetic-typography
// (14 scene awal + 18 style baru 2026-12-27, terinspirasi mekanisme
// app lirik desktop: galeri style bergantian, edge glow mengikuti
// warna lirik, lapisan wallpaper bergerak di belakang lirik —
// diwujudkan original, tanpa branding/aset app referensi): warna
// bertabrakan memenuhi layar, tipografi raksasa, border tebal,
// bayangan keras, sudut siku. Warna/style berganti tepat pada timing
// baris & kata, tapi perpindahannya menyilang halus (kata ~240 ms,
// latar ~280 ms, scene ~300 ms) — bukan potong kasar, bukan strobo.
// Aturan keras tetap: spasi antar kata struktural, auto-fit padding
// aman, kata aktif tidak menimpa tetangga, tidak terpotong di tepi,
// kontras terbaca di semua pasangan warna, desktop dan mobile.
// Kata ditahan: huruf terakhirnya memanjang mengikuti durasi tahan,
// highlight menetap sampai kata berikutnya benar-benar mulai.

import { wordState, countSyllables } from './lyrics.js';

// Urutan diselang-seling lama/baru supaya variasi terasa sejak baris
// pertama; rotasi per baris sceneForLine(index, seed) membuat semua
// style kebagian adil dalam satu putaran 32 baris.
export const SCENE_NAMES = [
  'tunggal',    // Kata Tunggal raksasa
  'raksasa',    // Raksasa Miring 3D
  'marquee',    // Marquee Ticker papan bursa
  'stabilo',    // Stabilo Sapu highlighter
  'koran',      // Dinding Koran ber-stabilo
  'storyboard', // Papan Cerita panel komik
  'duet',       // Split Duet diagonal dua sisi
  'iris',       // Iris Lingkaran konsentris
  'karaoke',    // Karaoke Putih
  'konstelasi', // Konstelasi Bintang
  'vinyl',      // Vinyl Spin piringan berputar
  'hentak',     // Hentak kata aktif menghentak
  'inisial',    // Huruf Awal raksasa
  'putar',      // Putar Torsi miring berputar
  'typewriter', // Typewriter monospace kertas bergaris
  'mosaik',     // Mosaik Ubin kata
  'terowongan', // Terowongan persegi konsentris
  'poster',     // Poster Lebar broadside
  'ghost',      // Outline Ghost kata garis tepi
  'engsel',     // Engsel kata berayun dari atas
  'dinding',    // Dinding Kata berulang
  'lensa',      // Lensa Cembung fisheye
  'stiker',     // Sticker Collage stiker miring
  'pental',     // Pental kata aktif terpental balik
  'gradien',    // Gradien Jatuh bercahaya
  'editorial',  // Editorial Serif majalah
  'tumpuk',     // Tumpuk bertingkat
  'arkade',     // Arkade Pixel scanline
  'gugur',      // Daun Gugur kata jatuh miring
  'vertikal',   // Marquee Vertikal kolom kata
  'duetwarna',  // Duet Warna dua warna bergantian
  'gelombang',  // Gelombang kata naik-turun
];

// Nama tampil tiap style (untuk README/dokumentasi; UI lirik sendiri
// tidak menampilkan nama style — layar tetap hanya lirik + play/pause).
export const SCENE_LABELS = {
  tunggal: 'Kata Tunggal', raksasa: 'Raksasa Miring 3D',
  marquee: 'Marquee Ticker', stabilo: 'Stabilo Sapu',
  koran: 'Dinding Koran', storyboard: 'Papan Cerita',
  duet: 'Split Duet', iris: 'Iris Lingkaran',
  karaoke: 'Karaoke Putih', konstelasi: 'Konstelasi Bintang',
  vinyl: 'Vinyl Spin', hentak: 'Hentak',
  inisial: 'Huruf Awal', putar: 'Putar Torsi',
  typewriter: 'Typewriter', mosaik: 'Mosaik Ubin',
  terowongan: 'Terowongan', poster: 'Poster Lebar',
  ghost: 'Outline Ghost', engsel: 'Engsel',
  dinding: 'Dinding Kata', lensa: 'Lensa Cembung',
  stiker: 'Sticker Collage', pental: 'Pental',
  gradien: 'Gradien Jatuh', editorial: 'Editorial Serif',
  tumpuk: 'Tumpuk Bertingkat', arkade: 'Arkade Pixel',
  gugur: 'Daun Gugur', vertikal: 'Marquee Vertikal',
  duetwarna: 'Duet Warna', gelombang: 'Gelombang',
};

// Style untuk satu baris: rotasi adil, 32 baris berurutan = semua
// style kebagian tepat sekali, seed berapa pun.
export function sceneForLine(index, seed = 0) {
  const n = SCENE_NAMES.length;
  return SCENE_NAMES[(((index + seed) % n) + n) % n];
}

// Progres baris 0..1 (untuk lapisan wallpaper bergerak mengikuti
// progres baris, bukan animasi acak). sungEndMs = akhir vokal baris.
export function lineProgress(line, posMs) {
  if (!line || !Number.isFinite(posMs)) return 0;
  const start = line.startMs ?? 0;
  const end = line.sungEndMs ?? line.endMs ?? start + 1;
  if (end <= start) return posMs >= end ? 1 : 0;
  return Math.max(0, Math.min(1, (posMs - start) / (end - start)));
}

// URL artwork album hanya diterima https (dari respons Spotify yang
// sama, tanpa request tambahan); selain itu wallpaper palet saja.
export function safeArtworkUrl(url) {
  return typeof url === 'string' && /^https:\/\//.test(url) ? url : null;
}

// Arah teks lirik: aksara RTL (Arab/Ibrani) tampil kanan-ke-kiri,
// aksara lain kiri-ke-kanan. Dipakai bersama dir="auto" di DOM.
export function lyricDir(text) {
  return /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(String(text || ''))
    ? 'rtl' : 'ltr';
}

// Pasangan warna bertabrakan; ink/soft selalu terbaca di atas bg,
// accentInk terbaca di atas accent. accents = warna kata aktif yang
// berganti snap mengikuti kata yang dinyanyikan.
export const PALETTES = [
  { bg: '#0018d8', ink: '#ffe600', soft: '#9db4ff', accent: '#ffe600', accentInk: '#0018d8', alt: '#ff2e88', accents: ['#ffe600', '#ffffff', '#00e5ff', '#ff2e88'] },
  { bg: '#ff2e88', ink: '#ffffff', soft: '#ffd3e6', accent: '#ffe600', accentInk: '#1a0010', alt: '#0018d8', accents: ['#ffe600', '#ffffff', '#0018d8', '#00e676'] },
  { bg: '#e10600', ink: '#ffffff', soft: '#ffb3ab', accent: '#ffe600', accentInk: '#2b0000', alt: '#0018d8', accents: ['#ffe600', '#ffffff', '#00e5ff', '#111111'] },
  { bg: '#0a0a0a', ink: '#a6ff00', soft: '#e8e8e8', accent: '#a6ff00', accentInk: '#0a0a0a', alt: '#ff2e88', accents: ['#a6ff00', '#ffe600', '#ff2e88', '#00e5ff'] },
  { bg: '#ffffff', ink: '#0a0a0a', soft: '#444444', accent: '#0018d8', accentInk: '#ffffff', alt: '#e10600', accents: ['#0018d8', '#e10600', '#ff2e88', '#008a3d'] },
  { bg: '#ffe600', ink: '#0a0a0a', soft: '#5c5200', accent: '#0018d8', accentInk: '#ffffff', alt: '#ff2e88', accents: ['#0018d8', '#e10600', '#0a0a0a', '#7b1fa2'] },
  { bg: '#12002e', ink: '#ffffff', soft: '#c9b8ff', accent: '#00e5ff', accentInk: '#001018', alt: '#ff2e88', accents: ['#00e5ff', '#ff2e88', '#ffe600', '#a6ff00'] },
  { bg: '#00a651', ink: '#ffffff', soft: '#c9f2dc', accent: '#ffe600', accentInk: '#0a2b18', alt: '#0018d8', accents: ['#ffe600', '#ffffff', '#0018d8', '#ff2e88'] },
];

export function paletteFor(index, seed = 0) {
  const n = PALETTES.length;
  return PALETTES[(((index + seed) % n) + n) % n];
}

// Tinta terbaca di atas warna aksen mana pun (hitam/putih per luminansi).
export function contrastInk(hex) {
  const m = String(hex).match(/^#([0-9a-f]{6})$/i);
  if (!m) return '#0a0a0a';
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.55 ? '#0a0a0a' : '#ffffff';
}

// Scene berlatar putih butuh aksen gelap/stabilo terang supaya kata
// aktif tetap terbaca; scene lain memakai aksen paletnya.
const SCENE_ACCENTS = {
  koran: ['#ffe600', '#a6ff00', '#00e5ff', '#ffb3d9'],
  karaoke: ['#0018d8', '#e10600', '#c4006b', '#007a3d'],
  // Kertas typewriter terang: aksen gelap supaya kata aktif terbaca.
  typewriter: ['#0018d8', '#e10600', '#c4006b', '#007a3d'],
  // Style berlatar terang tetap: aksen gelap/terang terbaca.
  stabilo: ['#ffe600', '#a6ff00', '#00e5ff', '#ffb3d9'],
  storyboard: ['#0018d8', '#e10600', '#c4006b', '#007a3d'],
  editorial: ['#0018d8', '#e10600', '#c4006b', '#007a3d'],
  poster: ['#ffe600', '#ffffff', '#00e5ff', '#ff2e88'],
};

function applyPalette(root, palette) {
  root.style.setProperty('--bg', palette.bg);
  root.style.setProperty('--ink', palette.ink);
  root.style.setProperty('--soft', palette.soft);
  root.style.setProperty('--accent', palette.accent);
  root.style.setProperty('--accent-ink', palette.accentInk);
  root.style.setProperty('--alt', palette.alt);
  // Edge glow mulai dari aksen palet; update kata menggantinya tepat
  // saat kata aktif berganti (lihat renderScene).
  root.style.setProperty('--glow', palette.accent);
  root.style.setProperty('--line-progress', '0');
}

// Lapisan latar bergerak + tepi menyala (mekanisme app lirik desktop,
// versi original CSS saja): wallpaper aurora/gradien warna palet —
// atau artwork album yang diburamkan bila tersedia — bergeser pelan
// mengikuti --line-progress (progres baris), di belakang lirik;
// edge glow menyalakan tepi layar warna --glow (kata aktif).
// Keduanya aria-hidden + pointer-events none (CSS), tanpa canvas.
function addBackdrop(root, ctx = {}) {
  const wall = el('div', 'wallpaper');
  wall.setAttribute('aria-hidden', 'true');
  const art = safeArtworkUrl(ctx.artworkUrl);
  if (art) {
    wall.classList.add('wallpaper-art');
    wall.style.backgroundImage = `url("${art.replace(/"/g, '%22')}")`;
  }
  root.appendChild(wall);
  const glow = el('div', 'edge-glow');
  glow.setAttribute('aria-hidden', 'true');
  root.appendChild(glow);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Pasang root scene baru dengan crossfade ~300 ms: root lama memudar
// keluar di bawah root baru, lalu dibuang. Tanpa rebuild kasar.
const SCENE_CROSSFADE_MS = 300;
function mountScene(container, root) {
  const old = container.querySelector(':scope > .scene:not(.scene-leaving)');
  container.querySelectorAll(':scope > .scene-leaving').forEach(n => n.remove());
  container.appendChild(root);
  if (old) {
    old.classList.add('scene-leaving');
    old.setAttribute('aria-hidden', 'true');
    setTimeout(() => old.remove(), SCENE_CROSSFADE_MS + 40);
  }
}

// Ukuran font (vmin) dari jumlah kata + kata terpanjang, supaya baris
// panjang mengecil dan membungkus rapi, bukan tumpang tindih.
export function fitVmin(words, base = 11) {
  const count = Math.max(1, words.length);
  const longest = Math.max(...words.map(w => w.text.length), 1);
  let size = base / Math.sqrt(count / 3);
  if (longest > 10) size *= 10 / longest;
  if (count > 8) size *= 0.82;
  return Math.max(3.2, Math.min(base, size));
}

// Peregangan huruf terakhir kata ditahan: skala visual LEMBUT dan
// berbatas keras (pilihan pemilik 2026-12-25: jangan memaksakan
// "tellllll"). Huruf ekor paling lebar setara ~2 huruf (tell ->
// telll, bukan tellllll); kata pendek/satu suku kata batasnya lebih
// kecil lagi. Bagian lambat boleh sedikit lebih meregang, tapi cap
// mutlak tidak pernah lewat. Glow/fill underline tetap mengikuti
// progres durasi tahan sebenarnya (--wp), jadi rasa ditahan tetap
// terbaca walau regangannya sopan.
export const HELD_STRETCH_CAP = 2.0; // lebar ekor maks ~2 huruf
export function heldStretch(wordText, progress, localSlowness = 0) {
  const letters = String(wordText || '').replace(/[^a-zA-ZÀ-ÿ]/g, '');
  const syllables = letters ? countSyllables(letters) : 1;
  let maxScale;
  if (letters.length <= 4 || syllables <= 1) maxScale = 1.45; // tell/you/home
  else if (letters.length <= 6) maxScale = 1.65;
  else maxScale = 1.85;
  maxScale = Math.min(HELD_STRETCH_CAP,
    maxScale + 0.15 * Math.max(0, Math.min(1, localSlowness || 0)));
  const p = Math.max(0, Math.min(0.985, progress || 0));
  // Awal lembut (p^1,15): regangan tumbuh halus, tidak menyentak.
  return 1 + (maxScale - 1) * Math.pow(p, 1.15);
}
// Ruang ekstra (em) sebanding regangan aktual supaya huruf yang
// memanjang tidak menimpa kata tetangga; dibatasi 0,55em.
export function heldStretchMarginEm(stretch) {
  return Math.min(0.55, Math.max(0, (stretch - 1) * 0.55));
}

// Span kata dengan huruf terakhir terpisah: saat kata ditahan, huruf
// terakhir memanjang (scaleX) mengikuti progres durasi tahan.
function wordSpan(word, className = 'word') {
  const s = el('span', className);
  // Aksara luas: arah per kata mengikuti aksaranya (Arab/Ibrani RTL,
  // Thai/CJK/Korea/Devanagari LTR) dengan font stack sistem di CSS.
  s.setAttribute('dir', 'auto');
  const text = word.text;
  if (text.length > 1) {
    s.appendChild(document.createTextNode(text.slice(0, -1)));
    s.appendChild(el('span', 'held-tail', text.slice(-1)));
  } else {
    s.appendChild(el('span', 'held-tail', text));
  }
  return s;
}

function wordSpans(line, className = 'word') {
  const frag = document.createDocumentFragment();
  const spans = line.words.map((w, i) => {
    const s = wordSpan(w, className);
    s.dataset.i = i;
    frag.appendChild(s);
    frag.appendChild(document.createTextNode(' '));
    return s;
  });
  return { frag, spans };
}

// Span kata tanpa simpul teks spasi: untuk layout grid/flex/absolut
// (duet, vinyl, stiker) di mana spasi teks jadi item anonim pengganggu.
function wordSpansBare(line, className = 'word') {
  return line.words.map((w, i) => {
    const s = wordSpan(w, className);
    s.dataset.i = i;
    return s;
  });
}

// --- Helper murni scene baru (bisa dites tanpa DOM) ---

// Split Duet: kata bergantian sisi kiri/kanan mengikuti urutan nyanyi.
export function duetSide(index) {
  return index % 2 === 0 ? 'kiri' : 'kanan';
}

// Marquee Ticker: geser track supaya kata aktif di tengah band,
// dibatasi supaya ujung track tidak lewat tepi band (tidak ada ruang
// kosong, kata aktif tidak pernah terpotong).
export function marqueeShift(activeCenter, trackWidth, bandWidth) {
  if (![activeCenter, trackWidth, bandWidth].every(Number.isFinite)) return 0;
  const min = Math.min(0, bandWidth - trackWidth);
  return Math.max(min, Math.min(0, bandWidth / 2 - activeCenter));
}

// Vinyl Spin: sudut tiap kata mengelilingi lingkaran, sebanding
// panjang kata + celah, mulai dari atas (-90°) searah jarum jam.
// Kata panjang dapat busur lebih lebar, tidak saling menimpa.
export function vinylAngles(words) {
  const weights = words.map(w => Math.max(2, w.text.length) + 2);
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return weights.map(weight => {
    const angle = -90 + ((acc + weight / 2) / total) * 360;
    acc += weight;
    return angle;
  });
}

// Sticker Collage: rotasi/geser miring acak tapi DETERMINISTIK dari
// (seed baris, indeks kata) — render ulang baris yang sama selalu
// sama, tidak berkedip pindah posisi. Rotasi dibatasi ±8° supaya
// tetap terbaca dan tidak menimpa tetangga (gap flex menampungnya).
export function stickerTransform(index, seed = 0) {
  let h = (seed * 2654435761 + index * 40503 + 12345) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = (h * 1274126177) >>> 0;
  const r1 = ((h >>> 8) % 1000) / 1000;
  const r2 = ((h >>> 18) % 1000) / 1000;
  return {
    rotateDeg: Math.round((r1 * 16 - 8) * 10) / 10,
    offsetVmin: Math.round((r2 * 1.6 - 0.8) * 100) / 100,
  };
}

// Suara kedua/backing vocal (pilihan pemilik 2026-12-25, menggantikan
// versi kecil-redup): stempel pop miring brutalist — kotak warna
// kontras palet scene, border tebal, hard offset shadow, rotasi -6°,
// uppercase tebal — yang pop masuk (scale 1,4 -> 1, ~220 ms) tepat
// saat backing mulai dinyanyikan (backingStartMs). Posisinya di aliran
// layout sesudah vokal utama, rata pojok bawah, jadi ruangnya
// tereservasi dan tidak menimpa vokal utama di desktop/mobile.
// Baris backing-saja juga stempel (vokal utamanya disembunyikan CSS
// supaya tidak dobel). Highlight/timing utama tidak berubah.
export const BACKING_STAMP_ROTATE_DEG = -6;
export const BACKING_STAMP_POP_MS = 220;
export function backingRenderInfo(line) {
  if (!line || !line.backingText) {
    return { show: false, text: null, only: false, startMs: null };
  }
  return {
    show: true,
    text: `(${line.backingText})`,
    only: !!line.backingOnly,
    startMs: Number.isFinite(line.backingStartMs)
      ? line.backingStartMs
      : (line.startMs ?? 0),
  };
}
function backingEl(line, extraClass = '') {
  const info = backingRenderInfo(line);
  if (!info.show) return null;
  const stamp = el('div', 'backing-stamp ' + extraClass, info.text);
  stamp.setAttribute('aria-label', 'suara kedua: ' + line.backingText);
  return stamp;
}

// Render satu scene untuk satu baris. ctx: { line, prevLine, nextLine,
// index, seed }. Mengembalikan update(posMs) tanpa rebuild DOM per frame.
export function renderScene(container, sceneName, ctx) {
  const { line, prevLine, nextLine } = ctx;
  const palette = paletteFor(ctx.index || 0, ctx.seed || 0);
  const root = el('div', 'scene scene-' + sceneName);
  applyPalette(root, palette);
  root.setAttribute('dir', lyricDir(line.text));
  addBackdrop(root, ctx);
  // Koran & Karaoke berlatar putih tetap (identitas scene-nya);
  // aksennya tetap berganti warna mengikuti timing kata.
  if (sceneName === 'koran' || sceneName === 'karaoke') {
    root.style.setProperty('--bg', '#ffffff');
    root.style.setProperty('--ink', '#0a0a0a');
    root.style.setProperty('--soft', sceneName === 'koran' ? '#555555' : '#666666');
  }
  // Kertas typewriter terang tetap (identitas scene-nya); aksen kata
  // aktif tetap berganti snap mengikuti timing.
  if (sceneName === 'typewriter') {
    root.style.setProperty('--bg', '#fff6df');
    root.style.setProperty('--ink', '#141414');
    root.style.setProperty('--soft', '#8a7f63');
  }
  // Style baru berlatar terang tetap (identitasnya); aksen kata aktif
  // tetap berganti snap mengikuti timing.
  if (sceneName === 'stabilo' || sceneName === 'storyboard' ||
      sceneName === 'editorial') {
    root.style.setProperty('--bg', sceneName === 'editorial' ? '#f7f1e3' : '#ffffff');
    root.style.setProperty('--ink', '#0a0a0a');
    root.style.setProperty('--soft', '#5a5a5a');
  }
  let spans = [];
  let bigWord = null;   // kata raksasa (tunggal, tengah vinyl)
  let bigLetter = null; // huruf awal raksasa (inisial)
  let marquee = null;   // { band, track } untuk geser ticker
  // Baris backing-saja: stempelnya yang tampil, vokal utama
  // disembunyikan (CSS .backing-only) supaya tidak dobel.
  const backing = backingRenderInfo(line);
  if (backing.only) root.classList.add('backing-only');
  const fit = (words, base) => Math.max(2.6, fitVmin(words, base)) + 'vmin';

  if (sceneName === 'tunggal') {
    // Satu kata memenuhi layar, berganti snap per kata dinyanyikan.
    bigWord = el('div', 'tunggal-word');
    root.appendChild(bigWord);
    const strip = el('div', 'tunggal-strip');
    const got = wordSpans(line, 'word strip-word');
    strip.appendChild(got.frag);
    spans = got.spans;
    root.appendChild(strip);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
  } else if (sceneName === 'koran') {
    if (prevLine) root.appendChild(el('div', 'koran-context', prevLine.text));
    const main = el('div', 'main-line koran-line');
    main.style.fontSize = fit(line.words, 9.5);
    const got = wordSpans(line, 'word koran-word');
    main.appendChild(got.frag);
    spans = got.spans;
    root.appendChild(main);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
    if (nextLine) root.appendChild(el('div', 'koran-context', nextLine.text));
  } else if (sceneName === 'karaoke') {
    if (prevLine) root.appendChild(el('div', 'context-line prev', prevLine.text));
    const main = el('div', 'main-line');
    main.style.fontSize = fit(line.words, 10.5);
    const got = wordSpans(line);
    main.appendChild(got.frag);
    spans = got.spans;
    root.appendChild(main);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
    if (nextLine) root.appendChild(el('div', 'context-line next', nextLine.text));
  } else if (sceneName === 'inisial') {
    bigLetter = el('div', 'inisial-letter', (line.words[0]?.text || '•')[0].toUpperCase());
    root.appendChild(bigLetter);
    const body = el('div', 'inisial-body');
    body.style.fontSize = fit(line.words, 8);
    const got = wordSpans(line);
    body.appendChild(got.frag);
    spans = got.spans;
    // Di dalam body, di bawah kata utama: aliran normal, tidak
    // menimpa huruf raksasa maupun kata utama.
    const bk = backingEl(line, 'backing-stamp-inisial');
    if (bk) body.appendChild(bk);
    root.appendChild(body);
  } else if (sceneName === 'terowongan') {
    const tunnel = el('div', 'tunnel');
    for (let i = 0; i < 6; i++) tunnel.appendChild(el('div', 'tunnel-ring'));
    root.appendChild(tunnel);
    const main = el('div', 'main-line tunnel-line');
    main.style.fontSize = fit(line.words, 9);
    const got = wordSpans(line);
    main.appendChild(got.frag);
    spans = got.spans;
    const bk = backingEl(line);
    root.appendChild(main);
    if (bk) root.appendChild(bk);
  } else if (sceneName === 'dinding') {
    const wall = el('div', 'word-wall');
    wall.setAttribute('aria-hidden', 'true');
    wall.textContent = (line.text + ' ').repeat(14);
    root.appendChild(wall);
    const main = el('div', 'main-line dinding-line');
    main.style.fontSize = fit(line.words, 10);
    const got = wordSpans(line);
    main.appendChild(got.frag);
    spans = got.spans;
    const bk = backingEl(line);
    root.appendChild(main);
    if (bk) root.appendChild(bk);
  } else if (sceneName === 'gradien') {
    const main = el('div', 'main-line gradien-line');
    main.style.fontSize = fit(line.words, 11);
    const got = wordSpans(line, 'word gradien-word');
    main.appendChild(got.frag);
    spans = got.spans;
    root.appendChild(main);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
    if (nextLine) root.appendChild(el('div', 'context-line next', nextLine.text));
  } else if (sceneName === 'marquee') {
    // Papan bursa: strip ticker dekoratif atas/bawah berjalan terus,
    // baris utama di band tengah bergeser mengikuti kata aktif
    // (kata aktif selalu di tengah band, tidak terpotong).
    const stripTop = el('div', 'marquee-strip', (line.text + ' • ').repeat(4));
    stripTop.setAttribute('aria-hidden', 'true');
    root.appendChild(stripTop);
    const band = el('div', 'marquee-band');
    const track = el('div', 'marquee-track');
    track.style.fontSize = fit(line.words, 9);
    spans = wordSpansBare(line, 'word marquee-word');
    spans.forEach(s => track.appendChild(s));
    band.appendChild(track);
    root.appendChild(band);
    marquee = { band, track };
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
    const stripBottom = el('div', 'marquee-strip marquee-strip-rev',
      (line.text + ' • ').repeat(4));
    stripBottom.setAttribute('aria-hidden', 'true');
    root.appendChild(stripBottom);
  } else if (sceneName === 'duet') {
    // Layar terbagi diagonal dua blok warna; kata bergantian sisi
    // kiri/kanan sebagai chip kontras, urutan baca zigzag ke bawah.
    const split = el('div', 'duet-split');
    split.setAttribute('aria-hidden', 'true');
    root.appendChild(split);
    const grid = el('div', 'duet-grid');
    grid.style.fontSize = fit(line.words, 8);
    spans = wordSpansBare(line, 'word duet-word');
    spans.forEach((s, i) => {
      s.classList.add('duet-' + duetSide(i));
      grid.appendChild(s);
    });
    root.appendChild(grid);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
  } else if (sceneName === 'vinyl') {
    // Piringan hitam berputar lambat: kata-kata mengelilingi
    // lingkaran (tegak, terbaca), kata aktif raksasa di tengah label.
    const disc = el('div', 'vinyl-disc');
    disc.setAttribute('aria-hidden', 'true');
    root.appendChild(disc);
    const ring = el('div', 'vinyl-ring');
    ring.style.fontSize = fit(line.words, 5.5);
    spans = wordSpansBare(line, 'word vinyl-word');
    const angles = vinylAngles(line.words);
    spans.forEach((s, i) => {
      const a = angles[i].toFixed(1);
      s.style.transform =
        `translate(-50%, -50%) rotate(${a}deg) ` +
        `translateY(calc(-1 * var(--vinyl-r))) rotate(${-a}deg)`;
      ring.appendChild(s);
    });
    root.appendChild(ring);
    bigWord = el('div', 'tunggal-word vinyl-center');
    root.appendChild(bigWord);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
  } else if (sceneName === 'typewriter') {
    // Mesin tik: monospace di kertas bergaris, kursor blok berkedip
    // mengikuti kata aktif, kata belum dinyanyikan masih pudar.
    if (prevLine) root.appendChild(el('div', 'context-line prev typewriter-context', prevLine.text));
    const main = el('div', 'main-line typewriter-line');
    // Monospace lebih lebar: kecilkan supaya baris panjang tetap muat.
    main.style.fontSize = 'calc(' + fit(line.words, 8.5) + ' * 0.82)';
    const got = wordSpans(line, 'word typewriter-word');
    main.appendChild(got.frag);
    spans = got.spans;
    root.appendChild(main);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
    if (nextLine) root.appendChild(el('div', 'context-line next typewriter-context', nextLine.text));
  } else if (sceneName === 'ghost') {
    // Kata raksasa outline kosong; kata aktif terisi solid warna
    // aksen, kata sudah dinyanyikan terisi redup.
    const main = el('div', 'main-line ghost-line');
    main.style.fontSize = fit(line.words, 12);
    const got = wordSpans(line, 'word ghost-word');
    main.appendChild(got.frag);
    spans = got.spans;
    root.appendChild(main);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
    if (nextLine) root.appendChild(el('div', 'context-line next', nextLine.text));
  } else if (sceneName === 'stiker') {
    // Kolase stiker: tiap kata stiker miring deterministik warna
    // bergantian; kata aktif pop seperti stempel.
    const collage = el('div', 'stiker-collage');
    collage.style.fontSize = fit(line.words, 8.5);
    spans = wordSpansBare(line, 'word stiker-word');
    spans.forEach((s, i) => {
      const bg = palette.accents[i % palette.accents.length];
      s.style.setProperty('--stiker-bg', bg);
      s.style.setProperty('--stiker-ink', contrastInk(bg));
      const t = stickerTransform(i, (ctx.index || 0) + (ctx.seed || 0) * 31);
      s.style.setProperty('--stiker-rot', t.rotateDeg + 'deg');
      s.style.transform = `rotate(var(--stiker-rot)) translateY(${t.offsetVmin}vmin)`;
      collage.appendChild(s);
    });
    root.appendChild(collage);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
  } else if (sceneName === 'raksasa') {
    // Kata raksasa miring 3D: kata aktif memenuhi layar dengan
    // perspektif, baris lengkapnya di strip bawah (seperti tunggal
    // tapi miring -6deg + bayangan berlapis).
    bigWord = el('div', 'tunggal-word raksasa-word');
    root.appendChild(bigWord);
    const strip = el('div', 'tunggal-strip');
    const got = wordSpans(line, 'word strip-word');
    strip.appendChild(got.frag);
    spans = got.spans;
    root.appendChild(strip);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
  } else if (['stabilo', 'hentak', 'putar', 'engsel', 'lensa',
      'pental', 'editorial', 'arkade', 'duetwarna'].includes(sceneName)) {
    // Keluarga baris utama: beda perlakuan kata aktif/latar di CSS
    // (sapu stabilo mengikuti --wp, hentak/pental animasi kata aktif,
    // putar/engsel transform, lensa kata aktif membesar, editorial
    // serif, arkade scanline pixel, duetwarna dua warna bergantian).
    if (prevLine && (sceneName === 'editorial' || sceneName === 'stabilo')) {
      root.appendChild(el('div', 'context-line prev', prevLine.text));
    }
    const main = el('div', 'main-line ' + sceneName + '-line');
    main.style.fontSize = fit(line.words,
      sceneName === 'lensa' ? 9 : sceneName === 'editorial' ? 8.5 : 10);
    const got = wordSpans(line, 'word ' + sceneName + '-word');
    main.appendChild(got.frag);
    spans = got.spans;
    if (sceneName === 'duetwarna') {
      spans.forEach((sp, i) => sp.classList.add(i % 2 ? 'dw-b' : 'dw-a'));
    }
    root.appendChild(main);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
    if (nextLine && sceneName === 'editorial') {
      root.appendChild(el('div', 'context-line next', nextLine.text));
    }
  } else if (sceneName === 'storyboard') {
    // Papan cerita: panel komik sebelum/aktif/sesudah; panel aktif
    // besar berbingkai tebal, kata aktif distabilo.
    const board = el('div', 'storyboard');
    if (prevLine) board.appendChild(el('div', 'panel panel-side', prevLine.text));
    const panel = el('div', 'panel panel-main');
    panel.style.fontSize = fit(line.words, 8);
    const got = wordSpans(line, 'word storyboard-word');
    panel.appendChild(got.frag);
    spans = got.spans;
    board.appendChild(panel);
    if (nextLine) board.appendChild(el('div', 'panel panel-side', nextLine.text));
    root.appendChild(board);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
  } else if (sceneName === 'iris' || sceneName === 'konstelasi') {
    // Iris: lingkaran konsentris membuka dari tengah. Konstelasi:
    // titik bintang deterministik + garis samar di belakang baris.
    const deco = el('div', sceneName === 'iris' ? 'iris-rings' : 'stars');
    deco.setAttribute('aria-hidden', 'true');
    const count = sceneName === 'iris' ? 6 : 42;
    for (let i = 0; i < count; i++) {
      const d = el('span', sceneName === 'iris' ? 'iris-ring' : 'star');
      if (sceneName === 'konstelasi') {
        const t = stickerTransform(i, (ctx.index || 0) * 7 + (ctx.seed || 0));
        d.style.left = ((i * 37 + 11) % 96) + '%';
        d.style.top = ((i * 53 + 7) % 92) + '%';
        d.style.animationDelay = (Math.abs(t.rotateDeg) / 4) + 's';
      }
      deco.appendChild(d);
    }
    root.appendChild(deco);
    const main = el('div', 'main-line ' + sceneName + '-line');
    main.style.fontSize = fit(line.words, 9.5);
    const got = wordSpans(line, 'word ' + sceneName + '-word');
    main.appendChild(got.frag);
    spans = got.spans;
    root.appendChild(main);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
  } else if (sceneName === 'mosaik' || sceneName === 'gugur' ||
      sceneName === 'gelombang') {
    // Mosaik: kata ubin warna bergantian. Gugur: kata miring jatuh
    // deterministik, kata aktif tegak. Gelombang: kata naik-turun
    // sinus, kata aktif di puncak.
    const grid = el('div', sceneName + '-grid');
    grid.style.fontSize = fit(line.words, 8.5);
    spans = wordSpansBare(line, 'word ' + sceneName + '-word');
    spans.forEach((sp, i) => {
      if (sceneName === 'mosaik') {
        const bg = palette.accents[i % palette.accents.length];
        sp.style.setProperty('--tile-bg', bg);
        sp.style.setProperty('--tile-ink', contrastInk(bg));
      } else if (sceneName === 'gugur') {
        const t = stickerTransform(i, (ctx.index || 0) + (ctx.seed || 0) * 17);
        sp.style.setProperty('--gugur-rot', (t.rotateDeg * 1.6) + 'deg');
        sp.style.setProperty('--gugur-y', Math.abs(t.offsetVmin) + 'vmin');
      } else {
        sp.style.setProperty('--wave-y',
          (Math.sin(i * 1.15) * 0.32).toFixed(2) + 'em');
      }
      grid.appendChild(sp);
    });
    root.appendChild(grid);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
  } else if (sceneName === 'poster') {
    // Poster lebar: rata kiri raksasa, garis aturan atas/bawah,
    // konteks kecil di kaki poster.
    const poster = el('div', 'poster');
    poster.appendChild(el('div', 'poster-rule'));
    const main = el('div', 'main-line poster-line');
    main.style.fontSize = fit(line.words, 11);
    const got = wordSpans(line, 'word poster-word');
    main.appendChild(got.frag);
    spans = got.spans;
    poster.appendChild(main);
    poster.appendChild(el('div', 'poster-rule'));
    if (nextLine) poster.appendChild(el('div', 'poster-foot', nextLine.text));
    root.appendChild(poster);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
  } else if (sceneName === 'vertikal') {
    // Marquee vertikal: kolom kata di tengah, strip teks berjalan
    // vertikal di dua tepi; kata aktif blok warna di kolom.
    const stripL = el('div', 'vertikal-strip', (line.text + ' • ').repeat(3));
    stripL.setAttribute('aria-hidden', 'true');
    root.appendChild(stripL);
    const col = el('div', 'vertikal-col');
    col.style.fontSize = fit(line.words, 7.5);
    spans = wordSpansBare(line, 'word vertikal-word');
    spans.forEach(sp => col.appendChild(sp));
    root.appendChild(col);
    const stripR = el('div', 'vertikal-strip vertikal-strip-rev',
      (line.text + ' • ').repeat(3));
    stripR.setAttribute('aria-hidden', 'true');
    root.appendChild(stripR);
    const bk = backingEl(line);
    if (bk) root.appendChild(bk);
  } else { // tumpuk
    const stack = el('div', 'tier-stack');
    if (prevLine) stack.appendChild(el('div', 'tier tier-prev', prevLine.text));
    const tier = el('div', 'tier tier-active');
    tier.style.fontSize = fit(line.words, 8.5);
    const got = wordSpans(line);
    tier.appendChild(got.frag);
    spans = got.spans;
    const bk = backingEl(line);
    stack.appendChild(tier);
    if (nextLine) stack.appendChild(el('div', 'tier tier-next', nextLine.text));
    root.appendChild(stack);
    if (bk) root.appendChild(bk);
  }

  const stamp = root.querySelector('.backing-stamp');
  mountScene(container, root);

  // Render ringan: elemen ekor huruf di-cache sekali, keadaan kata
  // aktif di-cache sampai batas kata berikutnya, dan DOM hanya disentuh
  // saat kata berubah atau progres isian melewati bucket baru — bukan
  // hitung ulang + tulis style penuh tiap frame.
  const tails = spans.map(s => s.querySelector('.held-tail'));
  let bigInner = null;
  let bigTail = null;
  let lastActive = -2;
  let cached = null; // { index, startMs, endMs, held, durationMs }
  let lastBucket = -1;
  let lastLpBucket = -1;
  let lastMargin = '';
  let stampShown = false;
  return function update(posMs) {
    // Stempel pop tepat saat backing mulai dinyanyikan; sebelum itu
    // ruangnya tereservasi tapi tak terlihat, seek mundur menyembunyikan.
    if (stamp) {
      const show = posMs >= backing.startMs;
      if (show !== stampShown) {
        stampShown = show;
        stamp.classList.toggle('stamp-in', show);
      }
    }
    let state;
    if (cached && posMs >= cached.startMs && posMs < cached.endMs) {
      const raw = (posMs - cached.startMs) / cached.durationMs;
      state = {
        index: cached.index,
        progress: Math.max(0, Math.min(0.985, raw)),
        held: cached.held,
        localSlowness: cached.localSlowness || 0,
      };
    } else {
      state = wordState(line, posMs);
      cached = state.index >= 0
        ? {
            index: state.index,
            startMs: state.startMs,
            endMs: state.endMs,
            held: state.held,
            localSlowness: state.localSlowness || 0,
            durationMs: Math.max(1, state.durationMs),
          }
        : null;
    }
    const active = state.index;
    if (active !== lastActive) {
      const prevActive = lastActive;
      lastActive = active;
      lastBucket = -1;
      // Warna kata aktif berganti tepat saat kata baru mulai, lalu
      // menyilang halus via transisi CSS; selama kata ditahan warnanya
      // bertahan (you -> too).
      if (active >= 0) {
        const accents = SCENE_ACCENTS[sceneName] || palette.accents;
        const accent = accents[active % accents.length];
        root.style.setProperty('--word-accent', accent);
        root.style.setProperty('--word-accent-ink', contrastInk(accent));
        // Edge glow berganti warna tepat saat kata aktif berganti,
        // bertahan selama kata ditahan (transisi CSS menghaluskan).
        root.style.setProperty('--glow', accent);
      }
      spans.forEach((s, i) => {
        s.classList.toggle('sung', i < active);
        s.classList.toggle('active', i === active);
        // Kata lama memudar keluar menyilang dengan kata baru.
        s.classList.toggle('leaving', i === prevActive && i !== active);
        s.classList.toggle('held', i === active && state.held);
        if (i !== active) {
          s.style.marginRight = '';
          if (tails[i]) tails[i].style.transform = '';
        }
      });
      if (bigWord) {
        const w = active >= 0 ? line.words[active] : line.words[0];
        // Kata raksasa lama memudar keluar, yang baru masuk easing.
        bigWord.querySelectorAll('.tunggal-leaving').forEach(n => n.remove());
        if (bigInner) {
          const old = bigInner;
          old.classList.add('tunggal-leaving');
          setTimeout(() => old.remove(), 280);
        }
        bigInner = null;
        bigTail = null;
        if (w) {
          bigInner = wordSpan(w, 'tunggal-inner');
          bigTail = bigInner.querySelector('.held-tail');
          bigWord.appendChild(bigInner);
          // Tengah vinyl label piringan: lebih kecil dari tunggal
          // supaya tetap di dalam lingkaran.
          bigWord.style.fontSize = fit([w], sceneName === 'vinyl' ? 13 : 26);
        }
        bigWord.classList.toggle('held', active >= 0 && state.held);
        bigWord.classList.toggle('pending', active < 0);
      }
      if (marquee) {
        // Ticker bergeser halus (transisi CSS) menengahkan kata
        // aktif; sebelum kata pertama track diam di awal.
        const s = active >= 0 ? spans[active] : null;
        const shift = s
          ? marqueeShift(s.offsetLeft + s.offsetWidth / 2,
              marquee.track.scrollWidth, marquee.band.clientWidth)
          : 0;
        marquee.track.style.transform = `translateX(${shift}px)`;
      }
      if (bigLetter && active >= 0) {
        bigLetter.textContent = (line.words[active].text[0] || '•').toUpperCase();
        bigLetter.classList.toggle('held', state.held);
        bigLetter.classList.remove('letter-in');
        void bigLetter.offsetWidth; // picu ulang animasi masuk
        bigLetter.classList.add('letter-in');
      }
    }
    // Wallpaper bergeser mengikuti progres baris (bucket 1/50 cukup
    // halus, DOM tidak ditulis tiap frame).
    const lpBucket = Math.round(lineProgress(line, posMs) * 50);
    if (lpBucket !== lastLpBucket) {
      lastLpBucket = lpBucket;
      root.style.setProperty('--line-progress', (lpBucket / 50).toFixed(2));
    }
    if (active >= 0) {
      // Sapuan underline + huruf terakhir memanjang mengikuti durasi
      // tahan sebenarnya; tidak selesai sebelum kata berikutnya mulai.
      // Bucket progres 1/200: cukup halus, DOM tidak ditulis sia-sia.
      const bucket = Math.round(state.progress * 200);
      if (bucket === lastBucket) return;
      lastBucket = bucket;
      // Regangan lembut berbatas (heldStretch): tidak memaksakan
      // "tellllll" walau ditahan lama di bagian sangat lambat.
      const stretch = state.held
        ? heldStretch(line.words[active]?.text, state.progress,
            state.localSlowness || 0)
        : 1;
      const wp = (state.progress * 100).toFixed(1) + '%';
      const tf = stretch > 1 ? `scaleX(${stretch.toFixed(2)})` : '';
      if (spans[active]) {
        spans[active].style.setProperty('--wp', wp);
        if (tails[active]) tails[active].style.transform = tf;
        // Ruang ekstra sebanding regangan aktual supaya huruf yang
        // memanjang tidak menimpa kata tetangga (nol overlap).
        const margin = state.held
          ? heldStretchMarginEm(stretch).toFixed(2) + 'em' : '';
        if (margin !== lastMargin) {
          lastMargin = margin;
          spans[active].style.marginRight = margin;
        }
      }
      if (bigInner) {
        bigInner.style.setProperty('--wp', wp);
        if (bigTail) bigTail.style.transform = tf;
      }
    }
  };
}

// Detik countdown intro/interlude pada posisi tertentu. Dipakai
// renderInterlude DAN kunci cache render di app.js, supaya cache
// fase tidak menahan angka countdown: batas cache jatuh tepat di
// pergantian detik countdown.
export function countdownSeconds(nextStartMs, posMs) {
  if (!Number.isFinite(nextStartMs) || !Number.isFinite(posMs)) return null;
  return Math.ceil(Math.max(0, nextStartMs - posMs) / 1000);
}
// Posisi saat angka countdown berikutnya berubah (batas cache).
export function countdownBoundaryMs(nextStartMs, posMs) {
  const sec = countdownSeconds(nextStartMs, posMs);
  if (sec === null || sec <= 0) return Infinity;
  return nextStartMs - (sec - 1) * 1000;
}

// Layar hidup untuk intro/interlude panjang: judul lagu, countdown ke
// baris berikutnya, preview barisnya — bukan baris redup membeku.
// ctx: { trackName, artist, nextLine, nextStartMs, index, seed }
export function renderInterlude(container, ctx = {}) {
  const palette = paletteFor((ctx.index || 0) + 3, ctx.seed || 0);
  const root = el('div', 'scene scene-interlude');
  applyPalette(root, palette);
  addBackdrop(root, ctx);
  root.appendChild(el('div', 'interlude-tag', '♪ instrumental'));
  if (ctx.trackName) {
    const title = el('div', 'interlude-title', ctx.trackName);
    title.style.fontSize = fitVmin([{ text: ctx.trackName }], 12) + 'vmin';
    root.appendChild(title);
  }
  if (ctx.artist) root.appendChild(el('div', 'interlude-artist', ctx.artist));
  const countdown = el('div', 'interlude-countdown', '');
  root.appendChild(countdown);
  const bars = el('div', 'eq-bars interlude-bars');
  for (let i = 0; i < 18; i++) {
    const bar = el('span', 'eq-bar');
    bar.style.animationDelay = (i * 0.11) + 's';
    bar.style.animationDuration = (0.8 + ((i * 29) % 10) / 12) + 's';
    bars.appendChild(bar);
  }
  root.appendChild(bars);
  if (ctx.nextLine) {
    const preview = el('div', 'interlude-preview');
    preview.appendChild(el('span', 'interlude-preview-tag', 'berikutnya'));
    preview.appendChild(el('span', 'interlude-preview-text', ctx.nextLine.text));
    root.appendChild(preview);
  }
  mountScene(container, root);
  let lastSec = -1;
  let lastLp = -1;
  return function update(posMs) {
    // Wallpaper mendekat mengikuti countdown ke baris berikutnya.
    if (Number.isFinite(ctx.nextStartMs)) {
      const remain = Math.max(0, ctx.nextStartMs - posMs);
      const lp = Math.round(Math.max(0, Math.min(1, 1 - remain / 20000)) * 50);
      if (lp !== lastLp) {
        lastLp = lp;
        root.style.setProperty('--line-progress', (lp / 50).toFixed(2));
      }
    }
    const sec = countdownSeconds(ctx.nextStartMs, posMs);
    if (sec === null) return;
    if (sec !== lastSec) {
      lastSec = sec;
      countdown.textContent = sec > 0 ? String(sec) : '';
      // Warna countdown berganti snap tiap detik menuju baris berikutnya.
      countdown.style.color = palette.accents[sec % palette.accents.length];
    }
  };
}

// Splash transisi pergantian lagu: judul + artis lagu baru raksasa,
// stempel ×, masuk menyilang halus. Tampil ~1,2 dtk (app yang mengatur
// durasi dan melewatinya bila baris pertama sudah mulai).
// Reduced-motion mematikan animasinya.
// ctx: { trackName, artist, seed }
export function renderSplash(container, ctx = {}) {
  const palette = paletteFor(2, ctx.seed || 0);
  const root = el('div', 'scene scene-splash');
  applyPalette(root, palette);
  addBackdrop(root, ctx);
  const wall = el('div', 'splash-wall', 'YA×S • '.repeat(20));
  wall.setAttribute('aria-hidden', 'true');
  root.appendChild(wall);
  root.appendChild(el('div', 'interlude-tag splash-tag', '♪ sekarang memutar'));
  if (ctx.trackName) {
    const title = el('div', 'splash-title', ctx.trackName);
    const words = ctx.trackName.split(/\s+/).map(text => ({ text }));
    title.style.fontSize = fitVmin(words, 13) + 'vmin';
    root.appendChild(title);
  }
  if (ctx.artist) root.appendChild(el('div', 'interlude-artist splash-artist', ctx.artist));
  root.appendChild(el('div', 'splash-stamp', '×'));
  mountScene(container, root);
  return () => {};
}

// Teks keadaan (memuat / tidak ada lirik / preview baris berikutnya):
// blok brutalist terbaca, bukan teks redup.
export function renderMessage(container, text, className = '', ctx = {}) {
  const palette = paletteFor(ctx.index || 0, ctx.seed || 0);
  const root = el('div', 'scene scene-message ' + className);
  applyPalette(root, palette);
  root.setAttribute('dir', lyricDir(text));
  addBackdrop(root, ctx);
  root.appendChild(el('div', 'message-text', text));
  mountScene(container, root);
  return () => {};
}
