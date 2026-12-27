// Server companion tertanam di app desktop: membaca Windows System
// Media Transport Controls (Spotify, Apple Music, browser/YouTube
// Music, app lain) dan menyajikan snapshot + frontend visualizer di
// http://127.0.0.1:17321/ — alamat yang sama dengan companion
// standalone, jadi extension browser tetap bekerja apa adanya.
using System.IO;
using System.Net;
using System.Text;
using System.Text.Json;
using Windows.Media.Control;
using Windows.Storage.Streams;

namespace VictorDesktop;

public sealed class MediaServer
{
    public const int Port = 17321;
    private readonly HttpListener _listener = new();
    private string? _extensionJson;
    private DateTimeOffset _extensionAt = DateTimeOffset.MinValue;
    private string? _thumbKey;
    private string? _thumbUrl;

    public void Start()
    {
        _listener.Prefixes.Add($"http://127.0.0.1:{Port}/");
        _listener.Start();
        _ = Task.Run(Loop);
    }

    private async Task Loop()
    {
        while (_listener.IsListening)
        {
            HttpListenerContext ctx;
            try { ctx = await _listener.GetContextAsync(); }
            catch { break; }
            _ = Task.Run(async () =>
            {
                try { await Handle(ctx); }
                catch { try { Respond(ctx, 500, "{}"); } catch { } }
            });
        }
    }

    private async Task Handle(HttpListenerContext ctx)
    {
        var req = ctx.Request;
        var path = req.Url?.AbsolutePath ?? "/";
        if (req.HttpMethod == "OPTIONS") { Respond(ctx, 204, ""); return; }
        switch (path)
        {
            case "/health":
                Respond(ctx, 200, "{\"ok\":true,\"app\":\"victor-desktop\"}");
                return;
            case "/extension/now-playing" when req.HttpMethod == "POST":
                using (var reader = new StreamReader(req.InputStream, Encoding.UTF8))
                    _extensionJson = await reader.ReadToEndAsync();
                _extensionAt = DateTimeOffset.UtcNow;
                Respond(ctx, 200, "{\"ok\":true}");
                return;
            case "/now-playing":
                if (_extensionJson != null &&
                    DateTimeOffset.UtcNow - _extensionAt < TimeSpan.FromSeconds(3))
                {
                    Respond(ctx, 200, _extensionJson);
                    return;
                }
                var snap = await ReadWindowsSession();
                if (snap == null) Respond(ctx, 204, "");
                else Respond(ctx, 200, snap);
                return;
            case "/toggle" when req.HttpMethod == "POST":
                string body;
                using (var reader = new StreamReader(req.InputStream, Encoding.UTF8))
                    body = await reader.ReadToEndAsync();
                bool play = body.Contains("\"play\":true") || body.Contains("\"play\": true");
                var session = await PickSession();
                if (session == null) { Respond(ctx, 404, "{}"); return; }
                bool ok = play ? await session.TryPlayAsync() : await session.TryPauseAsync();
                Respond(ctx, ok ? 200 : 403, ok ? "{\"ok\":true}" : "{}");
                return;
            default:
                ServeFrontend(ctx, path);
                return;
        }
    }

    // Frontend visualizer yang sama dengan versi web, disalin build
    // script ke wwwroot/ di samping exe. Tanpa duplikasi logika sync.
    private static void ServeFrontend(HttpListenerContext ctx, string path)
    {
        var root = Path.Combine(AppContext.BaseDirectory, "wwwroot");
        var rel = path == "/" ? "index.html" : path.TrimStart('/');
        var file = Path.GetFullPath(Path.Combine(root, rel));
        if (!file.StartsWith(Path.GetFullPath(root)) || !File.Exists(file))
        {
            Respond(ctx, 404, "{}");
            return;
        }
        var bytes = File.ReadAllBytes(file);
        ctx.Response.ContentType = Path.GetExtension(file) switch
        {
            ".html" => "text/html; charset=utf-8",
            ".css" => "text/css",
            ".js" => "text/javascript",
            ".svg" => "image/svg+xml",
            ".png" => "image/png",
            ".ico" => "image/x-icon",
            ".webmanifest" => "application/manifest+json",
            _ => "application/octet-stream",
        };
        ctx.Response.Headers["Cache-Control"] = "no-store";
        ctx.Response.ContentLength64 = bytes.Length;
        ctx.Response.OutputStream.Write(bytes, 0, bytes.Length);
        ctx.Response.Close();
    }

    private static async Task<GlobalSystemMediaTransportControlsSession?> PickSession()
    {
        var manager = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
        foreach (var s in manager.GetSessions())
        {
            try
            {
                if (s.GetPlaybackInfo().PlaybackStatus ==
                    GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing)
                    return s;
            }
            catch { }
        }
        return manager.GetCurrentSession();
    }

    private async Task<string?> ReadWindowsSession()
    {
        var session = await PickSession();
        if (session == null) return null;
        var props = await session.TryGetMediaPropertiesAsync();
        if (props == null || string.IsNullOrWhiteSpace(props.Title)) return null;
        var timeline = session.GetTimelineProperties();
        bool playing = session.GetPlaybackInfo().PlaybackStatus ==
            GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing;
        long timestampMs = timeline.LastUpdatedTime.ToUnixTimeMilliseconds();
        if (timestampMs <= 0)
            timestampMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

        string? artwork = null;
        var key = props.Title + "|" + props.Artist;
        if (key == _thumbKey) artwork = _thumbUrl;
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
                    using var reader = DataReader.FromBuffer(buffer);
                    reader.ReadBytes(bytes);
                    artwork = "data:image/jpeg;base64," + Convert.ToBase64String(bytes);
                }
            }
            catch { artwork = null; }
            _thumbKey = key;
            _thumbUrl = artwork;
        }

        return JsonSerializer.Serialize(new Dictionary<string, object?>
        {
            ["name"] = props.Title,
            ["artist"] = props.Artist ?? "",
            ["album"] = props.AlbumTitle,
            ["durationMs"] = (long)timeline.EndTime.TotalMilliseconds,
            ["progressMs"] = (long)timeline.Position.TotalMilliseconds,
            ["timestampMs"] = timestampMs,
            ["serverNowMs"] = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            ["isPlaying"] = playing,
            ["sourceAppId"] = session.SourceAppUserModelId,
            ["artworkUrl"] = artwork,
        });
    }

    private static void Respond(HttpListenerContext ctx, int status, string body)
    {
        var res = ctx.Response;
        res.StatusCode = status;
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
}
