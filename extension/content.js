// Companion extension: baca metadata Media Session + posisi elemen
// media di tab musik ini, kirim ke Victor Companion lokal tiap
// 500 ms. Hanya judul/artis/album/posisi/status/artwork lagu yang
// sedang diputar; tidak ada data lain, tidak ada server luar.
(() => {
  const ENDPOINT = 'http://127.0.0.1:17321/extension/now-playing';
  const host = location.hostname;
  const source = host === 'music.youtube.com' ? 'youtube-music'
    : host.endsWith('youtube.com') ? 'youtube'
    : host === 'open.spotify.com' ? 'spotify'
    : host === 'music.apple.com' ? 'apple-music'
    : host.endsWith('soundcloud.com') ? 'soundcloud' : host;
  let lastKey = '';
  async function tick() {
    try {
      const media = document.querySelector('video, audio');
      const meta = navigator.mediaSession && navigator.mediaSession.metadata;
      const title = (meta && meta.title) || '';
      if (!title || !media) return;
      const durationMs = Number.isFinite(media.duration)
        ? Math.round(media.duration * 1000) : 0;
      const progressMs = Math.round((media.currentTime || 0) * 1000);
      const artwork = meta && meta.artwork && meta.artwork.length
        ? meta.artwork[meta.artwork.length - 1].src : null;
      const payload = {
        name: title,
        artist: (meta && meta.artist) || '',
        album: (meta && meta.album) || null,
        durationMs,
        progressMs,
        // Waktu posisi ini benar = sekarang; seek/pause terbaca
        // pada tick berikutnya (<=500 ms).
        timestampMs: Date.now(),
        serverNowMs: Date.now(),
        isPlaying: !media.paused && !media.ended,
        source,
        artworkUrl: artwork,
      };
      const key = [payload.name, payload.artist, payload.isPlaying,
        Math.round(progressMs / 500)].join('|');
      if (key === lastKey) return;
      lastKey = key;
      await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => { /* companion belum jalan: diam saja */ });
    } catch { /* halaman berubah: tick berikutnya coba lagi */ }
  }
  setInterval(tick, 500);
  tick();
})();
