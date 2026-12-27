// Mode Companion (multi-app): visualizer membaca snapshot lagu dari
// companion lokal di laptop (Windows Media Session: Spotify desktop,
// Apple Music, browser/YouTube Music, app lain) lewat HTTP localhost,
// tanpa Client ID dan tanpa Premium. Bentuk snapshot dinormalisasi
// sama seperti yang dimakan SyncClock/TrackController dari Spotify,
// jadi aturan sync/held-word tidak berubah.
//
// Companion: companion/windows/ (C#/.NET, GlobalSystemMediaTransport-
// ControlsSessionManager) + extension/ (Chrome/Edge untuk posisi
// persis dari tab YouTube/YouTube Music/dll).

export const COMPANION_DEFAULT_URL = 'http://127.0.0.1:17321';
export const COMPANION_TIMEOUT_MS = 4000;

// Nama sumber yang ramah dari source app id Windows / extension.
export function friendlySource(sourceAppId) {
  const id = String(sourceAppId || '').toLowerCase();
  if (!id) return 'companion';
  if (id.includes('spotify')) return 'spotify';
  if (id.includes('applemusic') || id.includes('apple music') ||
      id.includes('itunes')) return 'apple-music';
  if (id.includes('youtube-music') || id.includes('music.youtube')) {
    return 'youtube-music';
  }
  if (id.includes('youtube')) return 'youtube';
  if (id.includes('soundcloud')) return 'soundcloud';
  if (id.includes('chrome')) return 'chrome';
  if (id.includes('msedge') || id.includes('edge')) return 'edge';
  if (id.includes('firefox')) return 'firefox';
  return id.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'companion';
}

// Identitas lagu stabil per sumber+judul+artis+durasi: ganti app
// dengan lagu sama = identitas beda (epoch baru, benar), poll
// berulang lagu sama = identitas sama (tidak reset lirik).
export function companionUri({ source, name, artist, durationMs }) {
  const key = [source, name, artist, Math.round((durationMs || 0) / 1000)]
    .map(v => String(v ?? '').trim().toLowerCase()).join('|');
  let h = 5381;
  for (let i = 0; i < key.length; i++) h = ((h << 5) + h + key.charCodeAt(i)) >>> 0;
  return `companion:${source}:${h.toString(36)}`;
}

// Normalisasi snapshot mentah companion/extension menjadi bentuk
// SyncClock. Mengembalikan null bila tidak ada lagu (idle/berhenti
// total), atau snapshot nonMusic untuk iklan/video tanpa artis bila
// ditandai. Posisi basi: timestampMs = waktu posisi itu benar
// (LastUpdatedTime Windows / waktu kirim extension), jadi epoch
// clock mengekstrapolasi persis seperti snapshot Spotify.
export function normalizeCompanionSnapshot(raw, nowMs = Date.now()) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.nonMusic || raw.isAd) {
    return {
      uri: null, isAd: !!raw.isAd, nonMusic: true,
      playingType: raw.playingType || 'ad',
      isPlaying: !!raw.isPlaying,
      progressMs: Math.max(0, raw.progressMs ?? 0),
      timestampMs: raw.timestampMs ?? nowMs,
      source: friendlySource(raw.source || raw.sourceAppId),
    };
  }
  const name = String(raw.name || raw.title || '').trim();
  if (!name) return null;
  const artist = String(raw.artist || '').trim();
  const durationMs = Math.max(0, Math.round(raw.durationMs ?? 0));
  const progressMs = Math.max(0, Math.round(raw.progressMs ?? 0));
  const source = friendlySource(raw.source || raw.sourceAppId);
  const timestampMs = Number.isFinite(raw.timestampMs) ? raw.timestampMs : nowMs;
  return {
    uri: raw.uri && String(raw.uri).startsWith('companion:')
      ? raw.uri
      : companionUri({ source, name, artist, durationMs }),
    name,
    artist,
    album: raw.album ? String(raw.album) : null,
    durationMs,
    progressMs: durationMs > 0 ? Math.min(progressMs, durationMs) : progressMs,
    timestampMs,
    sentAtMs: raw.sentAtMs,
    receivedAtMs: raw.receivedAtMs,
    serverNowMs: raw.serverNowMs ?? nowMs,
    isPlaying: !!raw.isPlaying,
    source,
    artworkUrl: typeof raw.artworkUrl === 'string' &&
      /^(https:\/\/|data:image\/)/.test(raw.artworkUrl)
      ? raw.artworkUrl : null,
  };
}

async function fetchJson(url, options = {}) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), COMPANION_TIMEOUT_MS) : null;
  try {
    const res = await fetch(url, { ...options, signal: ctrl ? ctrl.signal : undefined });
    return res;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function companionBase(url) {
  return String(url || COMPANION_DEFAULT_URL).trim().replace(/\/+$/, '');
}

// Snapshot lagu dari companion lokal, atau null bila tidak ada lagu.
// Melempar Error jujur bila companion tidak jalan/tidak menjawab.
export async function companionNowPlaying(baseUrl) {
  const base = companionBase(baseUrl);
  const sentAtMs = Date.now();
  let res;
  try {
    res = await fetchJson(base + '/now-playing');
  } catch {
    throw new Error('Companion tidak menjawab di ' + base +
      '. Jalankan Victor Companion di laptop dulu, lalu coba lagi.');
  }
  const receivedAtMs = Date.now();
  if (res.status === 204) return null;
  if (!res.ok) throw new Error('Companion gagal (' + res.status + ').');
  const raw = await res.json().catch(() => null);
  if (!raw) return null;
  return normalizeCompanionSnapshot(
    { ...raw, sentAtMs, receivedAtMs, serverNowMs: raw.serverNowMs ?? receivedAtMs },
    receivedAtMs);
}

// Play/pause diteruskan companion ke sesi media Windows/extension.
export async function companionSetPlaying(baseUrl, play) {
  const base = companionBase(baseUrl);
  let res;
  try {
    res = await fetchJson(base + '/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ play: !!play }),
    });
  } catch {
    throw new Error('Companion tidak menjawab di ' + base + '.');
  }
  if (!res.ok) {
    throw new Error('App musik ini tidak menerima perintah play/pause (' +
      res.status + '). Kontrol langsung dari app-nya ya.');
  }
  return true;
}

export async function companionHealth(baseUrl) {
  const base = companionBase(baseUrl);
  const res = await fetchJson(base + '/health');
  if (!res.ok) throw new Error('Companion gagal (' + res.status + ').');
  return res.json().catch(() => ({ ok: true }));
}
