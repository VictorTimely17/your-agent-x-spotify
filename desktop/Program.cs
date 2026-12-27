// Victor Desktop — app desktop Windows untuk Your agent x Spotify.
//
// Shell WPF + WebView2: frontend visualizer yang sama dengan versi
// web (32 style, edge glow, moving wallpaper, satu play/pause),
// dibaca dari server companion tertanam yang mengambil lagu dari
// Windows Media Session (Spotify/Apple Music/browser/dll).
//
// Mode jendela:
// - Normal: jendela biasa, bisa digeser/ditutup.
// - Wallpaper click-through (Ctrl+Alt+L atau menu tray): transparan,
//   klik menembus ke desktop/app di bawahnya, selalu di belakang
//   (always-on-bottom) seperti lapisan wallpaper lirik.
// - Di atas (Ctrl+Alt+T): always-on-top untuk nonton lirik sambil
//   kerja. Tray icon untuk ganti mode/keluar; autostart opsional
//   lewat menu tray (registry Run pengguna sendiri).
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Interop;
using Microsoft.Web.WebView2.Wpf;
using Microsoft.Win32;

namespace VictorDesktop;

public sealed class App : Application
{
    [STAThread]
    public static void Main()
    {
        var app = new App();
        app.Run(new MainWindow());
    }
}

public sealed class MainWindow : Window
{
    private readonly WebView2 _web = new();
    private readonly System.Windows.Forms.NotifyIcon _tray = new();
    private bool _clickThrough;
    private bool _onTop;

    public MainWindow()
    {
        Title = "Your agent x Spotify";
        Width = 1100;
        Height = 700;
        WindowStartupLocation = WindowStartupLocation.CenterScreen;
        // Transparansi WPF harus ditetapkan sebelum jendela tampil;
        // mode normal tetap berlatar hitam pekat dari Background.
        AllowsTransparency = true;
        WindowStyle = WindowStyle.None;
        ResizeMode = ResizeMode.CanResizeWithGrip;
        Background = System.Windows.Media.Brushes.Black;
        Content = _web;

        new MediaServer().Start();
        Loaded += async (_, _) =>
        {
            await _web.EnsureCoreWebView2Async();
            _web.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;
            _web.Source = new Uri(
                $"http://127.0.0.1:{MediaServer.Port}/?mode=companion");
        };
        SetupTray();
        KeyDown += (_, e) =>
        {
            if (e.KeyboardDevice.Modifiers == ModifierKeys.Control &&
                e.Key == System.Windows.Input.Key.L) ToggleClickThrough();
        };
    }

    private void SetupTray()
    {
        _tray.Icon = System.Drawing.SystemIcons.Application;
        _tray.Text = "Your agent x Spotify";
        _tray.Visible = true;
        var menu = new System.Windows.Forms.ContextMenuStrip();
        menu.Items.Add("Mode wallpaper (click-through)  Ctrl+Alt+L", null,
            (_, _) => Dispatcher.Invoke(ToggleClickThrough));
        menu.Items.Add("Selalu di atas", null,
            (_, _) => Dispatcher.Invoke(ToggleOnTop));
        menu.Items.Add("Jalankan saat Windows mulai", null,
            (_, _) => ToggleAutostart());
        menu.Items.Add(new System.Windows.Forms.ToolStripSeparator());
        menu.Items.Add("Keluar", null, (_, _) => Dispatcher.Invoke(Close));
        _tray.ContextMenuStrip = menu;
        _tray.DoubleClick += (_, _) => Dispatcher.Invoke(() =>
        {
            Show();
            WindowState = WindowState.Normal;
            Activate();
        });
    }

    private void ToggleOnTop()
    {
        _onTop = !_onTop;
        Topmost = _onTop;
    }

    private void ToggleClickThrough()
    {
        _clickThrough = !_clickThrough;
        var hwnd = new WindowInteropHelper(this).Handle;
        int ex = GetWindowLong(hwnd, GWL_EXSTYLE);
        if (_clickThrough)
        {
            // Transparan + klik menembus + tanpa border, memenuhi
            // layar kerja, selalu di belakang jendela lain.
            Background = System.Windows.Media.Brushes.Transparent;
            WindowState = WindowState.Maximized;
            SetWindowLong(hwnd, GWL_EXSTYLE, ex | WS_EX_TRANSPARENT | WS_EX_LAYERED);
            SetWindowPos(hwnd, HWND_BOTTOM, 0, 0, 0, 0,
                SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
            Topmost = false;
        }
        else
        {
            SetWindowLong(hwnd, GWL_EXSTYLE, ex & ~WS_EX_TRANSPARENT);
            Background = System.Windows.Media.Brushes.Black;
            WindowState = WindowState.Normal;
        }
    }

    private static void ToggleAutostart()
    {
        using var key = Registry.CurrentUser.OpenSubKey(
            @"Software\Microsoft\Windows\CurrentVersion\Run", writable: true);
        if (key == null) return;
        if (key.GetValue("VictorDesktop") == null)
            key.SetValue("VictorDesktop", $"\"{Environment.ProcessPath}\"");
        else
            key.DeleteValue("VictorDesktop", throwOnMissingValue: false);
    }

    protected override void OnClosed(EventArgs e)
    {
        _tray.Visible = false;
        _tray.Dispose();
        base.OnClosed(e);
    }

    private const int GWL_EXSTYLE = -20;
    private const int WS_EX_TRANSPARENT = 0x20;
    private const int WS_EX_LAYERED = 0x80000;
    private const uint SWP_NOMOVE = 0x2;
    private const uint SWP_NOSIZE = 0x1;
    private const uint SWP_NOACTIVATE = 0x10;
    private static readonly IntPtr HWND_BOTTOM = new(1);

    [DllImport("user32.dll")]
    private static extern int GetWindowLong(IntPtr hWnd, int nIndex);
    [DllImport("user32.dll")]
    private static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);
    [DllImport("user32.dll")]
    private static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter,
        int x, int y, int cx, int cy, uint uFlags);
}
