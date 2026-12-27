// Pengendali pergantian lagu + penjadwal poll.
//
// Bug yang dicegah di sini (dilaporkan pemilik 2026-12-25: Back In Black
// diganti Dinda tapi lirik tetap Back In Black):
// - Poll yang tumpang-tindih: respons poll lama bisa tiba SETELAH poll
//   baru dan mengembalikan lagu/lirik sebelumnya. Poller tidak pernah
//   menjalankan dua poll bersamaan; permintaan poll saat satu sedang
//   jalan digabung jadi satu poll susulan segera setelahnya.
// - Identitas lagu dicek dari URI snapshot vs URI yang sedang tampil,
//   bukan hanya dari event clock. Snapshot kosong (204 di antara lagu)
//   mereset identitas, jadi lagu yang sama yang kembali tetap memuat
//   ulang liriknya, dan lagu baru saat pause tetap mengganti lirik.
// - Fetch lirik lambat/gagal untuk lagu lama tidak boleh menimpa lagu
//   baru (token urutan + cek URI), dan kegagalan dicoba ulang hanya
//   selama lagu itu masih yang tampil.

import {
  fetchLyrics, prepareLines, shouldCacheLyrics, lyricsRetryDelayMs,
} from './lyrics.js';

// --- Tanpa screen lagu habis -----------------------------------------
// Screen penutup SELESAI dihapus atas permintaan pemilik 2026-12-27
// ("hapus screen ini"): lagu habis / tidak ada lagu cukup tampil
// screen menunggu, lagu berikutnya langsung splash/countdown/lirik.
// Jangan tambah lagi screen penutup tanpa diminta pemilik.
// shouldShowWaiting: posisi lagu yang tampil sudah mencapai durasi
// (habis beneran / pause di ujung) -> screen menunggu, bukan lirik
// lama membeku dan bukan screen SELESAI. Seek mundur/replay membuat
// posisi < durasi lagi sehingga lirik kembali sendiri.
export function shouldShowWaiting({ currentTrack, positionMs, clockUri } = {}) {
  if (!currentTrack) return true;
  if (clockUri && clockUri !== currentTrack.uri) return false;
  const durationMs = currentTrack.durationMs || 0;
  return durationMs > 0 && Number.isFinite(positionMs) && positionMs >= durationMs;
}

// Interval poll adaptif: rapat saat playing (ganti lagu terdeteksi
// <=500 ms + latensi fetch, bukan menunggu membuka Spotify), lebih
// rapat lagi menjelang lagu habis / saat snapshot basi / iklan (lagu
// berikutnya bisa mulai kapan saja), longgar saat pause.
export function pollIntervalFor({ playing, stale, nonMusic, remainingMs } = {}) {
  if (stale || nonMusic) return 350;
  if (playing && Number.isFinite(remainingMs) && remainingMs <= 6000) return 350;
  if (playing) return 500;
  return 1000;
}

// Timer berbasis Web Worker: setTimeout tab background di-throttle
// browser sampai 1x/menit, worker timer tidak — polling tetap jalan
// walau tab visualizer tidak terlihat, jadi lirik lagu baru sudah siap
// saat tab dibuka lagi. Fallback setTimeout biasa bila Worker/Blob
// tidak tersedia atau gagal dibuat.
export function createWorkerTimers(env = {}) {
  const WorkerCtor = env.Worker || (typeof Worker !== 'undefined' ? Worker : null);
  const BlobCtor = env.Blob || (typeof Blob !== 'undefined' ? Blob : null);
  const Url = env.URL || (typeof URL !== 'undefined' ? URL : null);
  const fallback = {
    setTimeout: env.setTimeout || setTimeout,
    clearTimeout: env.clearTimeout || clearTimeout,
    isWorker: false,
  };
  if (!WorkerCtor || !BlobCtor || !Url || !Url.createObjectURL) return fallback;
  try {
    const code = 'const t=new Map();onmessage=e=>{const d=e.data;' +
      'if(d.clear){clearTimeout(t.get(d.id));t.delete(d.id);return;}' +
      't.set(d.id,setTimeout(()=>{t.delete(d.id);postMessage({id:d.id});},d.delay));};';
    const url = Url.createObjectURL(new BlobCtor([code], { type: 'text/javascript' }));
    const worker = new WorkerCtor(url);
    const callbacks = new Map();
    let nextId = 1;
    worker.onmessage = (e) => {
      const cb = callbacks.get(e.data && e.data.id);
      if (cb) { callbacks.delete(e.data.id); cb(); }
    };
    return {
      isWorker: true,
      setTimeout(fn, ms) {
        const id = nextId++;
        callbacks.set(id, fn);
        worker.postMessage({ id, delay: ms });
        return id;
      },
      clearTimeout(id) {
        if (callbacks.delete(id)) worker.postMessage({ id, clear: true });
      },
    };
  } catch {
    return fallback;
  }
}

// Penjadwal poll anti tumpang-tindih. pollFn boleh async dan boleh
// melempar; jadwal berikutnya selalu dipasang setelah poll selesai,
// jadi satu poll yang lambat/gagal tidak menghentikan polling.
// intervalMs boleh fungsi (dinamis mengikuti keadaan playback).
export function createPoller(pollFn, intervalMs, timers = {}) {
  const setT = timers.setTimeout || setTimeout;
  const clearT = timers.clearTimeout || clearTimeout;
  let timer = null;
  let inFlight = false;
  let pendingNow = false;
  let stopped = false;

  async function run() {
    if (stopped) return;
    if (inFlight) { pendingNow = true; return; }
    inFlight = true;
    try {
      await pollFn();
    } catch {
      // pollFn menangani errornya sendiri; penjadwal tidak boleh mati.
    } finally {
      inFlight = false;
      if (stopped) return;
      if (pendingNow) {
        pendingNow = false;
        run();
      } else {
        clearT(timer);
        const ms = typeof intervalMs === 'function' ? intervalMs() : intervalMs;
        timer = setT(run, ms);
      }
    }
  }

  return {
    start() { stopped = false; run(); },
    // Minta poll sekarang (tab kembali terlihat, fokus, online).
    // Bila satu poll sedang jalan, poll susulan jalan segera setelahnya
    // — tidak paralel, jadi respons tidak bisa datang terbalik urutan.
    triggerNow() {
      if (stopped) return;
      clearT(timer);
      run();
    },
    stop() {
      stopped = true;
      clearT(timer);
    },
    get inFlight() { return inFlight; },
  };
}

// --- Transisi pergantian lagu (splash) --------------------------------
// Saat URI berubah, splash judul+artis lagu baru tampil ~1,2 dtk lalu
// masuk lirik/intro. Splash tidak boleh menunda lirik: bila posisi
// sudah mencapai/melewati baris pertama (lagu dibuka di tengah, atau
// intro sangat pendek), splash dipersingkat/dilewati seketika.
export const SPLASH_MS = 1200;
export function shouldShowSplash({ nowMs, splashUntilMs, positionMs, firstLineStartMs, lyricsReady }) {
  if (!Number.isFinite(splashUntilMs) || nowMs >= splashUntilMs) return false;
  if (Number.isFinite(firstLineStartMs) && Number.isFinite(positionMs)) {
    if (positionMs >= firstLineStartMs - 150) return false;
    // Splash tidak menahan countdown intro: begitu lirik siap dan
    // baris pertama masih >2 dtk lagi (fase countdown), splash lepas
    // dan angka hitung mundur tampil bergerak.
    if (lyricsReady && firstLineStartMs - positionMs > 2000) return false;
  }
  return true;
}

export class TrackController {
  // deps.fetchLyricsFn / prepareFn / timers bisa diinjeksi untuk tes.
  constructor(deps = {}) {
    this.fetchLyricsFn = deps.fetchLyricsFn || fetchLyrics;
    this.prepareFn = deps.prepareFn || prepareLines;
    this.setT = deps.setTimeout || setTimeout;
    this.clearT = deps.clearTimeout || clearTimeout;
    this.onTrackChanged = deps.onTrackChanged || (() => {});
    // Dipanggil sinkron begitu lirik lagu tampil siap (cache/fetch),
    // supaya render langsung menggambar di posisi saat ini — tidak
    // menunggu poll berikutnya (laporan: pembaruan lirik delay).
    this.onLyricsReady = deps.onLyricsReady || (() => {});
    this.nowFn = deps.nowFn || (() => Date.now());
    this.lastLyricsLatencyMs = null; // ganti lagu -> lirik siap
    this.cache = new Map(); // uri -> { lines, wordSync, plain } (hanya berhasil)
    this.currentTrack = null;
    this.currentLines = null;
    this.lyricsStatus = 'idle'; // idle | loading | ready | missing
    this.fetchSeq = 0;
    this.retryTimer = null;
  }

  // Snapshot kosong: tidak ada lagu. Identitas direset penuh supaya
  // snapshot berikutnya — lagu apa pun, termasuk yang sama — selalu
  // diperlakukan sebagai pergantian dan lirik dimuat ulang.
  handleNoTrack() {
    const had = !!this.currentTrack;
    // Tidak ada screen penutup: snapshot kosong = screen menunggu,
    // identitas direset penuh supaya lagu berikutnya selalu dimuat.
    this.currentTrack = null;
    this.currentLines = null;
    this.lyricsStatus = 'idle';
    this.fetchSeq++; // batalkan fetch yang sedang jalan
    this.clearT(this.retryTimer);
    return had;
  }

  // Mengembalikan true bila lagu berganti (URI beda dari yang tampil,
  // termasuk dari keadaan kosong, termasuk saat pause).
  handleSnapshot(snap) {
    // Iklan / item non-musik (episode, unknown): jangan hapus atau
    // timpa lagu yang tampil; lagu berikutnya sesudah iklan
    // menggantinya lewat URI baru.
    if (snap && (snap.isAd || snap.nonMusic)) return false;
    if (!snap || !snap.uri) return this.handleNoTrack();
    const changed = !this.currentTrack || this.currentTrack.uri !== snap.uri;
    if (changed) {
      // Lirik lama hilang seketika, bukan menunggu fetch lagu baru.
      this.currentTrack = snap;
      this.currentLines = null;
      this.lyricsStatus = 'loading';
      this.clearT(this.retryTimer);
      this.lyricsRequestedAtMs = this.nowFn();
      this.onTrackChanged(snap);
      this.loadLyrics(snap);
    } else {
      this.currentTrack = { ...this.currentTrack, ...snap };
    }
    return changed;
  }

  async loadLyrics(track, attempt = 0) {
    const seq = ++this.fetchSeq;
    this.clearT(this.retryTimer);
    if (this.cache.has(track.uri)) {
      // Cache hanya diterapkan bila lagu ini masih yang tampil.
      if (this.currentTrack && this.currentTrack.uri === track.uri) {
        this.applyLyrics(this.cache.get(track.uri));
      }
      return;
    }
    this.lyricsStatus = 'loading';
    this.currentLines = null;
    let prepared = null;
    try {
      const result = await this.fetchLyricsFn(track);
      prepared = result
        ? { lines: this.prepareFn(result.lines), wordSync: result.wordSync, plain: !!result.plain }
        : null;
    } catch {
      prepared = null; // jaringan gagal: jangan cache, coba lagi
    }
    // Respons terlambat untuk lagu yang sudah dilewati dibuang, walau
    // fetch-nya baru selesai setelah lagu baru tampil.
    if (seq !== this.fetchSeq || !this.currentTrack ||
        this.currentTrack.uri !== track.uri) return;
    if (shouldCacheLyrics(prepared)) {
      this.cache.set(track.uri, prepared);
      this.applyLyrics(prepared);
      return;
    }
    this.lyricsStatus = 'missing';
    this.currentLines = null;
    this.retryTimer = this.setT(() => {
      if (this.currentTrack && this.currentTrack.uri === track.uri) {
        this.loadLyrics(track, attempt + 1);
      }
    }, lyricsRetryDelayMs(attempt));
  }

  applyLyrics(prepared) {
    if (prepared && prepared.lines.length) {
      this.currentLines = prepared.lines;
      this.lyricsStatus = 'ready';
      if (Number.isFinite(this.lyricsRequestedAtMs)) {
        this.lastLyricsLatencyMs = this.nowFn() - this.lyricsRequestedAtMs;
      }
      // Render segera di frame ini juga (pemanggil mereset kunci
      // render + melepas splash bila countdown/lirik sudah jalan).
      this.onLyricsReady(this.currentTrack);
    } else {
      this.currentLines = null;
      this.lyricsStatus = 'missing';
    }
  }
}
