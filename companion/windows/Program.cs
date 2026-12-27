// Victor Companion — jembatan multi-app untuk Your agent x Spotify.
//
// Membaca Windows System Media Transport Controls (sesi media yang
// sama dengan panel volume Windows): Spotify desktop, Apple Music
// Windows, Chrome/Edge (YouTube, YouTube Music), dan app lain yang
// mengekspos media session. Menyajikan snapshot lagu ke visualizer
// lewat HTTP localhost saja (127.0.0.1), bentuknya sama seperti
// snapshot Spotify yang dimakan SyncClock. Tanpa akun, tanpa
// Premium, tanpa mikrofon, tanpa data keluar laptop.
//
// Extension browser (folder extension/) boleh mengirim posisi persis
// dari tab musik ke POST /extension/now-playing; data extension yang
// masih segar (<3 dtk) didahulukan karena posisinya paling tepat.

using System.Net;
using System.Text;
using System.Text.Json;
using Windows.Media.Control;
using Windows.Storage.Streams;

const int Port = 17321;
var listener = new HttpListener();
listener.Prefixes.Add($"http://127.0.0.1:{Port}/");
listener.Start();
Console.WriteLine($"Victor Companion jalan di http://127.0.0.1:{Port}/");
Console.WriteLine("Buka visualizer, pilih mode Companion, lalu putar lagu di app musik apa pun.");
Console.WriteLine("Tutup jendela ini untuk berhenti.");

string? extensionJson = null;
DateTimeOffset extensionAt = DateTimeOffset.MinValue;
string? thumbCacheKey = null;
string? thumbCacheUrl = null;

while (true)
{
    var ctx = await listener.GetContextAsync();
    _ = Task.Run(async () =>
    {
        try { await Handle(ctx); }
        catch (Exception ex)
        {
            Console.WriteLine("Error: " + ex.Message);
            try { Respond(ctx, 500, "{\"error\":\"companion error\"}"); } catch { }
        }
    });
}

async Task Handle(HttpListenerContext ctx)
{
    var req = ctx.Request;
    var path = req.Url?.AbsolutePath ?? "/";
    if (req.HttpMethod == "OPTIONS")
    {
        Respond(ctx, 204, "");
        return;
    }
    if (path == "/health")
    {
        Respond(ctx, 200, "{\"ok\":true,\"app\":\"victor-companion\"}");
        return;
    }
    if (path == "/extension/now-playing" && req.HttpMethod == "POST")
    {
        using var reader = new StreamReader(req.InputStream, Encoding.UTF8);
        extensionJson = await reader.ReadToEndAsync();
        extensionAt = DateTimeOffset.UtcNow;
        Respond(ctx, 200, "{\"ok\":true}");
        return;
    }
    if (path == "/now-playing")
    {
        // Data extension segar = posisi tab paling persis.
        if (extensionJson != null &&
            DateTimeOffset.UtcNow - extensionAt < TimeSpan.FromSeconds(3))
        {
            Respond(ctx, 200, extensionJson);
            return;
        }
        var snap = await ReadWindowsSession();
        if (snap == null) { Respond(ctx, 204, ""); return; }
        Respond(ctx, 200, snap);
        return;
    }
    if (path == "/toggle" && req.HttpMethod == "POST")
    {
        using var reader = new StreamReader(req.InputStream, Encoding.UTF8);
        var body = await reader.ReadToEndAsync();
        bool play = body.Contains("\"play\":true") || body.Contains("\"play\": true");
        var session = await PickSession();
        if (session == null) { Respond(ctx, 404, "{\"error\":\"no session\"}"); return; }
        bool ok = play ? await session.TryPlayAsync() : await session.TryPauseAsync();
        Respond(ctx, ok ? 200 : 403, ok ? "{\"ok\":true}" : "{\"error\":\"rejected\"}");
        return;
    }
    Respond(ctx, 404, "{\"error\":\"not found\"}");
}

async Task<GlobalSystemMediaTransportControlsSession?> PickSession()
{
    var manager = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
    var sessions = manager.GetSessions();
    // Dahulukan sesi yang sedang playing; kalau tidak ada, sesi aktif
    // Windows (yang tampil di panel volume).
    foreach (var s in sessions)
    {
        try
        {
            if (s.GetPlaybackInfo().PlaybackStatus ==
                GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing)
                return s;
        }
        catch { /* sesi hilang di tengah jalan, lewati */ }
    }
    return manager.GetCurrentSession();
}

async Task<string?> ReadWindowsSession()
{
    var session = await PickSession();
    if (session == null) return null;
    var props = await session.TryGetMediaPropertiesAsync();
    if (props == null || string.IsNullOrWhiteSpace(props.Title)) return null;
    var playback = session.GetPlaybackInfo();
    var timeline = session.GetTimelineProperties();
    bool playing = playback.PlaybackStatus ==
        GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing;
    long durationMs = (long)timeline.EndTime.TotalMilliseconds;
    long progressMs = (long)timeline.Position.TotalMilliseconds;
    // LastUpdatedTime = waktu posisi itu benar; visualizer
    // mengekstrapolasi epoch dari sini, persis snapshot Spotify.
    long timestampMs = timeline.LastUpdatedTime.ToUnixTimeMilliseconds();
    if (timestampMs <= 0) timestampMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

    string? artwork = null;
    var cacheKey = props.Title + "|" + props.Artist;
    if (cacheKey == thumbCacheKey) artwork = thumbCacheUrl;
    else if (props.Thumbnail != null)
    {
        try
        {
            using var stream = await props.Thumbnail.OpenReadAsync();
            if (stream.Size > 0 && stream.Size <= 512 * 1024)
            {
                var buffer = new Windows.Storage.Streams.Buffer((uint)stream.Size);
                await stream.ReadAsync(buffer, (uint)stream.Size, InputStreamOptions.None);
                var bytes = new byte[buffer.Length];
                using var dataReader = DataReader.FromBuffer(buffer);
                dataReader.ReadBytes(bytes);
                artwork = "data:image/jpeg;base64," + Convert.ToBase64String(bytes);
            }
        }
        catch { artwork = null; }
        thumbCacheKey = cacheKey;
        thumbCacheUrl = artwork;
    }

    var payload = new Dictionary<string, object?>
    {
        ["name"] = props.Title,
        ["artist"] = props.Artist ?? "",
        ["album"] = props.AlbumTitle,
        ["durationMs"] = durationMs,
        ["progressMs"] = progressMs,
        ["timestampMs"] = timestampMs,
        ["serverNowMs"] = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
        ["isPlaying"] = playing,
        ["sourceAppId"] = session.SourceAppUserModelId,
        ["artworkUrl"] = artwork,
    };
    return JsonSerializer.Serialize(payload);
}

void Respond(HttpListenerContext ctx, int status, string body)
{
    var res = ctx.Response;
    res.StatusCode = status;
    // Visualizer boleh dari GitHub Pages atau file lokal; companion
    // hanya mendengar di 127.0.0.1, jadi CORS longgar aman di sini.
    res.Headers["Access-Control-Allow-Origin"] = "*";
    res.Headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    res.Headers["Access-Control-Allow-Headers"] = "Content-Type";
    res.Headers["Cache-Control"] = "no-store";
    if (body.Length > 0)
    {
        var bytes = Encoding.UTF8.GetBytes(body);
        res.ContentType = "application/json";
        res.ContentLength64 = bytes.Length;
        res.OutputStream.Write(bytes, 0, bytes.Length);
    }
    res.Close();
}
