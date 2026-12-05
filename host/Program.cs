using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace GebalisImageViewer
{
    static class Program
    {
        const string Title = "Gebalis Image Viewer";
        const string Build = "b2026-12-04-15";
        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        static extern IntPtr FindWindow(string cls, string title);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        static extern IntPtr SendMessage(IntPtr h, int msg, IntPtr w, ref COPYDATA l);
        [DllImport("user32.dll")]
        static extern bool SetForegroundWindow(IntPtr h);
        [StructLayout(LayoutKind.Sequential)]
        struct COPYDATA { public IntPtr dwData; public int cbData; public IntPtr lpData; }

        [STAThread]
        static void Main(string[] args)
        {
            string path = null;
            foreach (var a in args) { try { if (File.Exists(a) || Directory.Exists(a)) { path = Path.GetFullPath(a); break; } } catch { } }
            bool created;
            using (var mtx = new Mutex(true, "GebalisImageViewer.SingleInstance.v1", out created))
            {
                if (!created)
                {
                    try
                    {
                        IntPtr h = IntPtr.Zero;
                        for (int i = 0; i < 60 && h == IntPtr.Zero; i++) { h = FindWindow(null, Title); if (h == IntPtr.Zero) Thread.Sleep(50); }
                        if (h != IntPtr.Zero)
                        {
                            if (path != null)
                            {
                                IntPtr p = Marshal.StringToHGlobalUni(path);
                                var cd = new COPYDATA { dwData = (IntPtr)0x4749, cbData = (path.Length + 1) * 2, lpData = p };
                                SendMessage(h, 0x004A, IntPtr.Zero, ref cd);
                                Marshal.FreeHGlobal(p);
                            }
                            SetForegroundWindow(h);
                        }
                    }
                    catch { }
                    return;
                }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new MainForm(path));
            }
        }
    }

    class MainForm : Form
    {
        const string Build = "b2026-12-04-15";
        [DllImport("dwmapi.dll")]
        static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);
        [DllImport("shlwapi.dll", CharSet = CharSet.Unicode)]
        static extern int StrCmpLogicalW(string a, string b);
        [StructLayout(LayoutKind.Sequential)]
        struct COPYDATA { public IntPtr dwData; public int cbData; public IntPtr lpData; }

        static readonly HashSet<string> Exts = new HashSet<string>(new[] { "jpg", "jpeg", "jpe", "jfif", "png", "apng", "gif", "webp", "bmp", "dib", "tif", "tiff", "heic", "heif", "hif", "avif", "ico", "jxl", "jxr", "wdp" });
        static readonly HashSet<string> PngThumb = new HashSet<string>(new[] { "png", "apng", "gif", "webp", "avif", "ico", "heic", "heif", "hif", "tif", "tiff", "bmp", "dib" });
        static readonly System.Drawing.Color Back = System.Drawing.Color.FromArgb(24, 28, 44);

        readonly WebView2 web;
        string pendingOpen;
        bool pageReady;
        volatile int gen;
        volatile List<FileInfo> files = new List<FileInfo>();
        readonly Dictionary<string, byte[]> cache = new Dictionary<string, byte[]>();
        readonly Queue<string> cacheOrder = new Queue<string>();
        static readonly SemaphoreSlim sem = new SemaphoreSlim(4);
        bool fullscreen; FormBorderStyle savedBorder; Rectangle savedBounds; FormWindowState savedState;

        static string DataDir { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "GebalisImageViewer"); } }

        static string B64Url(string s)
        {
            try { return Convert.ToBase64String(Encoding.UTF8.GetBytes(s)).TrimEnd('=').Replace('+', '-').Replace('/', '_'); }
            catch { return ""; }
        }

        static string Js(string s)
        {
            var sb = new StringBuilder("\"");
            foreach (char ch in s)
            {
                if (ch == '\\' || ch == '"') sb.Append('\\').Append(ch);
                else if (ch < 32 || ch == '<' || ch == '>' || ch == '&' || ch > 126) sb.Append("\\u").Append(((int)ch).ToString("x4"));
                else sb.Append(ch);
            }
            return sb.Append('"').ToString();
        }

        // Hidden attribute: the bits a file had before we marked it hidden, so Unhide can put
        // them back exactly. Kept in its own file next to settings.json, because the page rewrites
        // settings.json on every preference change and would drop anything stored there.
        static readonly object hidLock = new object();
        static Dictionary<string, int> hidAttrMap;
        static string HidAttrFile { get { return Path.Combine(DataDir, "hiddenattr.txt"); } }

        static Dictionary<string, int> HidAttr()
        {
            lock (hidLock)
            {
                if (hidAttrMap != null) return hidAttrMap;
                var m = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
                try
                {
                    if (File.Exists(HidAttrFile))
                        foreach (var line in File.ReadAllLines(HidAttrFile, Encoding.UTF8))
                        {
                            int t = line.IndexOf('\t');
                            if (t <= 0) continue;
                            int v;
                            if (int.TryParse(line.Substring(0, t), out v)) m[line.Substring(t + 1)] = v;
                        }
                }
                catch { }
                hidAttrMap = m;
                return m;
            }
        }

        static void HidAttrSave()
        {
            lock (hidLock)
            {
                try
                {
                    if (hidAttrMap == null) return;
                    Directory.CreateDirectory(DataDir);
                    var sb = new StringBuilder();
                    foreach (var kv in hidAttrMap) sb.Append(kv.Value.ToString()).Append('\t').Append(kv.Key).Append('\n');
                    string tmp = HidAttrFile + ".tmp";
                    File.WriteAllText(tmp, sb.ToString(), new UTF8Encoding(false));
                    if (File.Exists(HidAttrFile)) File.Delete(HidAttrFile);
                    File.Move(tmp, HidAttrFile);
                }
                catch { }
            }
        }

        void HidSendList()
        {
            try
            {
                var m = HidAttr();
                var sb = new StringBuilder("[");
                int i = 0;
                lock (hidLock) { foreach (var k in m.Keys) { if (i++ > 0) sb.Append(','); sb.Append(Js(k)); } }
                sb.Append(']');
                if (web != null && web.CoreWebView2 != null) web.CoreWebView2.ExecuteScriptAsync("window.__hidlist&&window.__hidlist(" + sb + ")");
            }
            catch { }
        }

        void HidReply(string ok, string path, string why)
        {
            try { if (web != null && web.CoreWebView2 != null) web.CoreWebView2.ExecuteScriptAsync("window.__hidattr&&window.__hidattr(" + Js(ok) + "," + Js(path ?? "") + "," + Js(why ?? "") + ")"); } catch { }
        }

        // Mark the file hidden in Windows. Remembers the original bits first, so a failure later
        // can never leave us with a file whose attributes we cannot put back.
        void HidAttrAdd(string path)
        {
            try
            {
                if (string.IsNullOrEmpty(path)) return;
                var fi = new FileInfo(path);
                if (!fi.Exists) { HidReply("missing", path, ""); return; }
                int cur = (int)fi.Attributes;
                var m = HidAttr();
                lock (hidLock) m[path] = cur;
                HidAttrSave();
                if ((cur & (int)FileAttributes.Hidden) == 0) fi.Attributes = (FileAttributes)(cur | (int)FileAttributes.Hidden);
                Diag("hidattr add " + cur + " -> " + (int)fi.Attributes + " " + path);
                HidReply("ok", path, "");
            }
            catch (Exception ex) { Diag("hidattr add failed " + ex.Message + " " + path); HidReply("fail", path, ex.Message); }
        }

        void HidAttrDel(string path)
        {
            try
            {
                if (string.IsNullOrEmpty(path)) return;
                var fi = new FileInfo(path);
                var m = HidAttr();
                int target;
                lock (hidLock) { if (!m.TryGetValue(path, out target)) target = -1; else m.Remove(path); }
                HidAttrSave();
                if (!fi.Exists) { HidReply("missing", path, ""); return; }
                int cur = (int)fi.Attributes;
                if (target < 0) target = cur & ~(int)FileAttributes.Hidden;
                if (target != cur) fi.Attributes = (FileAttributes)target;
                HidReply("ok", path, "");
            }
            catch (Exception ex) { Diag("hidattr del failed " + ex.Message + " " + path); HidReply("fail", path, ex.Message); }
        }

        // Restore every file we hid (used when the Hidden password is removed and the user asks
        // for the photos to be visible again).
        void HidAttrClear()
        {
            var m = HidAttr();
            Dictionary<string, int> copy;
            lock (hidLock) { copy = new Dictionary<string, int>(m, StringComparer.OrdinalIgnoreCase); m.Clear(); }
            HidAttrSave();
            foreach (var kv in copy)
            {
                try
                {
                    var fi = new FileInfo(kv.Key);
                    if (!fi.Exists) continue;
                    if ((int)fi.Attributes != kv.Value) fi.Attributes = (FileAttributes)kv.Value;
                }
                catch { }
            }
            HidReply("ok", "", "");
        }

        public MainForm(string startPath)
        {
            pendingOpen = startPath;
            Text = "Gebalis Image Viewer";
            BackColor = Back;
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(1180, 780);
            MinimumSize = new Size(640, 460);
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
            web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Back };
            Controls.Add(web);
            Shown += async (s, e) => await StartWeb();
        }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            try
            {
                int on = 1;
                if (DwmSetWindowAttribute(Handle, 20, ref on, 4) != 0) DwmSetWindowAttribute(Handle, 19, ref on, 4);
            }
            catch { }
        }

        [DllImport("user32.dll")] static extern bool ReleaseCapture();
        [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h, int msg, IntPtr w, IntPtr l);
        const int Edge = 5;
        bool glassChrome, barConfirmed;
        FormBorderStyle savedBorderGlass = FormBorderStyle.Sizable;

        void LayoutWeb()
        {
            try
            {
                if (web == null) return;
                if (glassChrome)
                {
                    web.Dock = DockStyle.None;
                    web.Bounds = new Rectangle(Edge, Edge, Math.Max(10, ClientSize.Width - Edge * 2), Math.Max(10, ClientSize.Height - Edge * 2));
                }
            }
            catch { }
        }

        protected override void OnResize(EventArgs e) { base.OnResize(e); if (glassChrome) LayoutWeb(); }

        // Frameless window for the in-page glass title bar. Everything is guarded: if any step
        // fails, or the page never confirms its bar is usable, the window goes back to the normal
        // frame with the fixed native caption, so it can never end up black or undraggable.
        void SetGlassChrome(bool on)
        {
            try
            {
                if (on == glassChrome) return;
                if (on)
                {
                    savedBorderGlass = FormBorderStyle;
                    FormBorderStyle = FormBorderStyle.None;
                    glassChrome = true;
                    barConfirmed = false;
                    LayoutWeb();
                    ThemeBar("glass");
                    Diag("glass chrome ON, waiting for page bar");
                    try { if (web != null && web.CoreWebView2 != null) web.CoreWebView2.ExecuteScriptAsync("window.__chrome&&window.__chrome('glass')"); } catch (Exception ex) { Diag("script call failed: " + ex.Message); }
                    var t = new System.Windows.Forms.Timer { Interval = 4000 };
                    t.Tick += (s, e) =>
                    {
                        t.Stop(); t.Dispose();
                        if (glassChrome && !barConfirmed)
                        {
                            Diag("page never confirmed bar within 4s, reverting to native");
                            SetGlassChrome(false);
                            try { if (web != null && web.CoreWebView2 != null) web.CoreWebView2.ExecuteScriptAsync("window.__chrome&&window.__chrome('native')"); } catch { }
                        }
                    };
                    t.Start();
                }
                else
                {
                    glassChrome = false;
                    barConfirmed = false;
                    FormBorderStyle = savedBorderGlass == FormBorderStyle.None ? FormBorderStyle.Sizable : savedBorderGlass;
                    try { if (web != null) { web.Dock = DockStyle.Fill; } } catch { }
                    ThemeBar("glass");
                }
            }
            catch
            {
                try { glassChrome = false; FormBorderStyle = FormBorderStyle.Sizable; if (web != null) web.Dock = DockStyle.Fill; } catch { }
                try { ThemeBar("glass"); } catch { }
            }
        }

        void Diag(string s)
        {
            try { Directory.CreateDirectory(DataDir); File.AppendAllText(Path.Combine(DataDir, "diagnostics.log"), DateTime.Now.ToString("s") + " [" + Build + "] " + s + "\r\n"); } catch { }
        }

        void DragWindow()
        {
            try { ReleaseCapture(); SendMessage(Handle, 0x00A1, (IntPtr)0x2, IntPtr.Zero); }
            catch { }
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == 0x0084 && glassChrome)
            {
                try
                {
                    int sx = (short)((long)m.LParam & 0xFFFF), sy = (short)(((long)m.LParam >> 16) & 0xFFFF);
                    var pt = PointToClient(new Point(sx, sy));
                    bool l = pt.X < Edge, r = pt.X > ClientSize.Width - Edge, t = pt.Y < Edge, b = pt.Y > ClientSize.Height - Edge;
                    int hit = 0;
                    if (t && l) hit = 13; else if (t && r) hit = 14; else if (b && l) hit = 16; else if (b && r) hit = 17;
                    else if (t) hit = 12; else if (b) hit = 15; else if (l) hit = 10; else if (r) hit = 11;
                    if (hit != 0) { m.Result = (IntPtr)hit; return; }
                }
                catch { }
            }
            if (m.Msg == 0x004A)
            {
                try
                {
                    var cd = (COPYDATA)Marshal.PtrToStructure(m.LParam, typeof(COPYDATA));
                    if ((long)cd.dwData == 0x4749) { string fp = Marshal.PtrToStringUni(cd.lpData); try { if (fp != null && pageReady && web != null && web.CoreWebView2 != null) web.CoreWebView2.ExecuteScriptAsync("window.__fastopen&&window.__fastopen(" + Js(fp) + ")"); } catch { } OpenPath(fp); }
                    if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
                    Activate();
                }
                catch { }
                m.Result = (IntPtr)1;
                return;
            }
            base.WndProc(ref m);
        }

        int capR = 24, capG = 28, capB = 44;
        bool glassBar;

        // The native caption is a fixed colour now: it no longer follows the photo, so the bar
        // looks the same for every image. Kept as a no-op entry point because the page still
        // reports the photo colour for other uses.
        void ApplyCaption(int r, int g, int b)
        {
            RenderCaption();
        }

        // A normal window cannot have a truly transparent title bar: DWM takes a solid colour and
        // ignores alpha, so the closest match to the glass theme is the same photo-average tint the
        // app already uses, lifted toward white so it reads like frosted glass. Mica
        // (DWMWA_SYSTEMBACKDROP_TYPE) is requested too, but it paints behind the window content and
        // this content is opaque, so on Windows 11 it changes little; on Windows 10 the call fails and
        // is ignored. Every call is guarded so the bar can never go black.
        void RenderCaption()
        {
            try
            {
                int r = glassBar ? 27 : 24;
                int g = glassBar ? 32 : 28;
                int b = glassBar ? 48 : 44;
                int cap = r | (g << 8) | (b << 16);
                double lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255.0;
                int txt = lum > 0.55 ? 0x101010 : 0xFFFFFF;
                int border = Math.Min(255, r + 18) | (Math.Min(255, g + 18) << 8) | (Math.Min(255, b + 18) << 16);
                DwmSetWindowAttribute(Handle, 35, ref cap, 4);
                DwmSetWindowAttribute(Handle, 36, ref txt, 4);
                DwmSetWindowAttribute(Handle, 34, ref border, 4);
                int backdrop = glassBar ? 2 : 1;   // 2 = Mica, 1 = none; ignored on Windows 10
                DwmSetWindowAttribute(Handle, 38, ref backdrop, 4);
                try { Invalidate(); } catch { }
            }
            catch { }
        }

        void ThemeBar(string arg)
        {
            try
            {
                glassBar = arg != null && arg.StartsWith("glass", StringComparison.OrdinalIgnoreCase);
                RenderCaption();
            }
            catch { }
        }

        static int Mix(int c) { return Math.Max(0, Math.Min(255, (int)Math.Round(c * 0.72 + 255 * 0.28))); }

        void SetFullscreen(bool on)
        {
            try
            {
                if (on == fullscreen) return;
                fullscreen = on;
                if (on)
                {
                    savedBorder = FormBorderStyle; savedState = WindowState; savedBounds = Bounds;
                    if (WindowState != FormWindowState.Normal) WindowState = FormWindowState.Normal;
                    FormBorderStyle = FormBorderStyle.None;
                    Bounds = Screen.FromControl(this).Bounds;
                }
                else
                {
                    FormBorderStyle = savedBorder;
                    Bounds = savedBounds;
                    if (savedState == FormWindowState.Maximized) WindowState = FormWindowState.Maximized;
                }
            }
            catch { }
        }

        // ---------- folder handling ----------
        void OpenPath(string path)
        {
            if (string.IsNullOrEmpty(path)) return;
            if (!pageReady) { pendingOpen = path; return; }
            try
            {
                if (Directory.Exists(path)) LoadFolder(path, null);
                else if (File.Exists(path)) LoadFolder(Path.GetDirectoryName(path), path);
            }
            catch { }
        }

        async void LoadFolder(string dir, string selFile)
        {
            try
            {
                var list = await Task.Run(() =>
                {
                    var l = new List<FileInfo>();
                    foreach (var f in new DirectoryInfo(dir).EnumerateFiles())
                    {
                        string x = f.Extension.TrimStart('.').ToLowerInvariant();
                        if (Exts.Contains(x)) l.Add(f);
                    }
                    l.Sort((a, b) => StrCmpLogicalW(a.Name, b.Name));
                    return l;
                });
                gen++;
                files = list;
                lock (cache) { cache.Clear(); cacheOrder.Clear(); }
                int sel = -1;
                if (selFile != null) sel = list.FindIndex(f => string.Equals(f.FullName, selFile, StringComparison.OrdinalIgnoreCase));
                string name = new DirectoryInfo(dir).Name;
                if (string.IsNullOrEmpty(name)) name = dir;
                var sb = new StringBuilder();
                sb.Append("{\"gen\":").Append(gen).Append(",\"dir\":").Append(Js(dir)).Append(",\"name\":").Append(Js(name)).Append(",\"sel\":").Append(sel).Append(",\"items\":[");
                for (int i = 0; i < list.Count; i++)
                {
                    if (i > 0) sb.Append(',');
                    sb.Append("{\"n\":").Append(Js(list[i].Name)).Append(",\"e\":").Append(Js(list[i].Extension.TrimStart('.').ToLowerInvariant())).Append(",\"s\":").Append(list[i].Length).Append('}');
                }
                sb.Append("]}");
                if (web != null && web.CoreWebView2 != null) await web.CoreWebView2.ExecuteScriptAsync("window.__folder(" + sb + ")");
            }
            catch (Exception ex)
            {
                try { if (web != null && web.CoreWebView2 != null) await web.CoreWebView2.ExecuteScriptAsync("window.__err&&window.__err(" + Js(ex.Message) + ")"); } catch { }
            }
        }

        void PickFolder()
        {
            try
            {
                using (var d = new FolderBrowserDialog())
                {
                    d.Description = "Choose a folder with images";
                    if (d.ShowDialog(this) == DialogResult.OK) LoadFolder(d.SelectedPath, null);
                }
            }
            catch { }
        }

        void PickFile()
        {
            try
            {
                using (var d = new OpenFileDialog())
                {
                    d.Filter = "Images|" + string.Join(";", Exts.Select(x => "*." + x)) + "|All files|*.*";
                    if (d.ShowDialog(this) == DialogResult.OK) LoadFolder(Path.GetDirectoryName(d.FileName), d.FileName);
                }
            }
            catch { }
        }

        // ---------- image decoding (WIC, so jpg/png/gif/bmp/tiff + heic/avif/webp when Windows codecs exist) ----------
        static byte[] Decode(string path, int maxW, bool png)
        {
            using (var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
            {
                int pw = 0, ori = 1;
                try
                {
                    var dec = BitmapDecoder.Create(fs, BitmapCreateOptions.DelayCreation, BitmapCacheOption.None);
                    var fr = dec.Frames[0];
                    pw = fr.PixelWidth;
                    try
                    {
                        var md = fr.Metadata as BitmapMetadata;
                        if (md != null) { object o = md.GetQuery("System.Photo.Orientation"); if (o is ushort) ori = (ushort)o; }
                    }
                    catch { }
                }
                catch { }
                fs.Position = 0;
                var bi = new BitmapImage();
                bi.BeginInit();
                bi.CacheOption = BitmapCacheOption.OnLoad;
                if (maxW > 0 && (pw == 0 || pw > maxW)) bi.DecodePixelWidth = maxW;
                bi.StreamSource = fs;
                bi.EndInit();
                bi.Freeze();
                BitmapSource src = bi;
                Transform tr = null;
                switch (ori)
                {
                    case 2: tr = new ScaleTransform(-1, 1); break;
                    case 3: tr = new RotateTransform(180); break;
                    case 4: tr = new ScaleTransform(1, -1); break;
                    case 5: { var g = new TransformGroup(); g.Children.Add(new RotateTransform(90)); g.Children.Add(new ScaleTransform(-1, 1)); tr = g; break; }
                    case 6: tr = new RotateTransform(90); break;
                    case 7: { var g = new TransformGroup(); g.Children.Add(new RotateTransform(270)); g.Children.Add(new ScaleTransform(-1, 1)); tr = g; break; }
                    case 8: tr = new RotateTransform(270); break;
                }
                if (tr != null) { var tb = new TransformedBitmap(src, tr); tb.Freeze(); src = tb; }
                BitmapEncoder enc;
                if (png) enc = new PngBitmapEncoder();
                else
                {
                    var fc = new FormatConvertedBitmap(src, PixelFormats.Bgr24, null, 0);
                    fc.Freeze(); src = fc;
                    enc = new JpegBitmapEncoder { QualityLevel = 82 };
                }
                enc.Frames.Add(BitmapFrame.Create(src));
                using (var ms = new MemoryStream()) { enc.Save(ms); return ms.ToArray(); }
            }
        }

        static string FromB64(string s)
        {
            s = s.Replace('-', '+').Replace('_', '/');
            while (s.Length % 4 != 0) s += "=";
            return Encoding.UTF8.GetString(Convert.FromBase64String(s));
        }
        // Tolerant base64 for anything the page sends: accepts a data: URL prefix,
        // whitespace/newlines, URL-safe characters and missing padding.
        static byte[] B64(string s)
        {
            if (s == null) throw new FormatException("Empty image data (nothing arrived). Build " + Build + ".");
            int c = s.IndexOf("base64,", StringComparison.OrdinalIgnoreCase);
            if (c >= 0) s = s.Substring(c + 7);
            else if (s.StartsWith("data:", StringComparison.OrdinalIgnoreCase)) { int cm = s.IndexOf(','); if (cm >= 0) s = s.Substring(cm + 1); }
            var sb = new StringBuilder(s.Length);
            foreach (char ch in s)
            {
                if (ch == '-') sb.Append('+');
                else if (ch == '_') sb.Append('/');
                else if ((ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9') || ch == '+' || ch == '/' || ch == '=') sb.Append(ch);
            }
            string t = sb.ToString().TrimEnd('=');
            if (t.Length == 0) throw new FormatException("Empty image data (0 base64 characters arrived). Build " + Build + ".");
            while (t.Length % 4 != 0) t += "=";
            return Convert.FromBase64String(t);
        }


        // journal pages reference images by path: /j/<b64 path> = full image, /jt/<b64 path>?w=N = thumbnail
        async System.Threading.Tasks.Task ServePath(CoreWebView2 core, CoreWebView2WebResourceRequestedEventArgs e, string b64, Uri uri, bool thumb, bool forceConv = false)
        {
            const string cors = "Access-Control-Allow-Origin: *";
            string path = null;
            try { path = FromB64(b64); } catch { }
            string ext = path == null ? "" : Path.GetExtension(path).TrimStart('.').ToLowerInvariant();
            if (path == null || !Exts.Contains(ext) || !File.Exists(path))
            {
                e.Response = core.Environment.CreateWebResourceResponse(new MemoryStream(new byte[0]), 404, "Not Found", cors);
                return;
            }
            int w = 0;
            if (thumb)
            {
                w = 900;
                string q = uri.Query; int k = q.IndexOf("w=");
                if (k >= 0) { int.TryParse(q.Substring(k + 2).Split('&')[0], out w); if (w < 16 || w > 4096) w = 900; }
            }
            if (!thumb && !forceConv && NativeExt(ext))
            {
                e.Response = core.Environment.CreateWebResourceResponse(new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite), 200, "OK", "Content-Type: " + Mime(ext) + "\r\n" + cors);
                return;
            }
            bool png = !thumb || PngThumb.Contains(ext);
            string key = "j" + (forceConv ? "c" : "") + w + "|" + path;
            byte[] bytes = null;
            lock (cache) cache.TryGetValue(key, out bytes);
            if (bytes == null)
            {
                string dp = thumb ? ThumbDiskPath(path, w, png) : null;
                if (dp != null) { try { if (File.Exists(dp)) bytes = File.ReadAllBytes(dp); } catch { } }
                if (bytes == null)
                {
                    await sem.WaitAsync();
                    try { bytes = await Task.Run(() => { try { return Decode(path, w, png); } catch { return null; } }); }
                    finally { sem.Release(); }
                    if (bytes != null && dp != null) { try { Directory.CreateDirectory(Path.GetDirectoryName(dp)); File.WriteAllBytes(dp, bytes); } catch { } }
                }
                if (bytes != null && thumb)
                    lock (cache) { cache[key] = bytes; cacheOrder.Enqueue(key); while (cacheOrder.Count > 600) cache.Remove(cacheOrder.Dequeue()); }
            }
            if (bytes == null) e.Response = core.Environment.CreateWebResourceResponse(new MemoryStream(new byte[0]), 404, "Not Found", cors);
            else e.Response = core.Environment.CreateWebResourceResponse(new MemoryStream(bytes), 200, "OK", "Content-Type: " + (png ? "image/png" : "image/jpeg") + "\r\nCache-Control: max-age=3600\r\n" + cors);
        }

        static bool NativeExt(string ext)
        {
            switch (ext) { case "jpg": case "jpeg": case "jpe": case "jfif": case "png": case "apng": case "gif": case "webp": case "bmp": case "avif": case "ico": return true; }
            return false;
        }

        static string JournalFile { get { return Path.Combine(DataDir, "journal.json"); } }

        // Settings (favorites, library folders, drives, language, speed, favorites password) are
        // kept in a real file next to the rest of the app data, not only in the WebView2 profile:
        // a file write on every change survives a hard close, a profile reset or a new build.
        static string CfgFile { get { return Path.Combine(DataDir, "settings.json"); } }

        void CfgSave(string json)
        {
            try
            {
                if (string.IsNullOrEmpty(json)) return;
                Directory.CreateDirectory(DataDir);
                string tmp = CfgFile + ".tmp";
                File.WriteAllText(tmp, json, new UTF8Encoding(false));
                if (File.Exists(CfgFile)) { try { File.Copy(CfgFile, CfgFile + ".bak", true); } catch { } }
                if (File.Exists(CfgFile)) File.Delete(CfgFile);
                File.Move(tmp, CfgFile);
            }
            catch { }
        }

        void CfgLoad()
        {
            string json = "";
            try
            {
                if (File.Exists(CfgFile)) json = File.ReadAllText(CfgFile, Encoding.UTF8);
                else if (File.Exists(CfgFile + ".bak")) json = File.ReadAllText(CfgFile + ".bak", Encoding.UTF8);
            }
            catch { }
            try { web.CoreWebView2.ExecuteScriptAsync("window.__cfg&&window.__cfg(" + Js(json) + ")"); } catch { }
        }
        void SendJournal()
        {
            try
            {
                if (!File.Exists(JournalFile)) return;
                string t = File.ReadAllText(JournalFile, Encoding.UTF8).Trim();
                if (t.StartsWith("{") && web.CoreWebView2 != null) web.CoreWebView2.ExecuteScriptAsync("window.__journal(" + t + ")");
            }
            catch { }
        }
        void SaveJournal(string json)
        {
            try
            {
                Directory.CreateDirectory(DataDir);
                string tmp = JournalFile + ".tmp";
                File.WriteAllText(tmp, json, new UTF8Encoding(false));
                if (File.Exists(JournalFile)) { try { File.Copy(JournalFile, JournalFile + ".bak", true); } catch { } File.Delete(JournalFile); }
                File.Move(tmp, JournalFile);
            }
            catch { }
        }

        void PickImages()
        {
            try
            {
                using (var d = new OpenFileDialog())
                {
                    d.Multiselect = true;
                    d.Filter = "Images|" + string.Join(";", Exts.Select(x => "*." + x)) + "|All files|*.*";
                    if (d.ShowDialog(this) == DialogResult.OK)
                    {
                        var sb = new StringBuilder("[");
                        for (int i = 0; i < d.FileNames.Length; i++) { if (i > 0) sb.Append(','); sb.Append(Js(d.FileNames[i])); }
                        sb.Append(']');
                        if (web.CoreWebView2 != null) web.CoreWebView2.ExecuteScriptAsync("window.__picked(" + sb + ")");
                    }
                }
            }
            catch { }
        }

        void SavePng(string arg)
        {
            try
            {
                int k = arg.IndexOf('|');
                string name = arg.Substring(0, k);
                string b64s = arg.Substring(k + 1);
                byte[] data = B64(b64s);
                if (data.Length < 16) throw new InvalidDataException("The image data did not arrive: " + data.Length + " bytes decoded from " + b64s.Length + " characters. Build " + Build + ".");
                foreach (char c in Path.GetInvalidFileNameChars()) name = name.Replace(c, '_');
                using (var d = new SaveFileDialog())
                {
                    d.Filter = "PNG image|*.png"; d.FileName = name + ".png"; d.OverwritePrompt = true;
                    if (d.ShowDialog(this) == DialogResult.OK)
                    {
                        File.WriteAllBytes(d.FileName, data);
                        if (web.CoreWebView2 != null) web.CoreWebView2.ExecuteScriptAsync("window.__saved&&window.__saved(" + Js(d.FileName) + ")");
                    }
                }
            }
            catch (Exception ex) { try { web.CoreWebView2.ExecuteScriptAsync("window.__err&&window.__err(" + Js(ex.Message + " [" + Build + "]") + ")"); } catch { } }
        }

        void HandleDrop(bool editing, List<string> paths)
        {
            try
            {
                paths = paths.Where(x => !string.IsNullOrEmpty(x)).ToList();
                if (paths.Count == 0) return;
                if (editing)
                {
                    var sb = new StringBuilder("[");
                    var imgs = paths.Where(x => File.Exists(x) && Exts.Contains(Path.GetExtension(x).TrimStart('.').ToLowerInvariant())).ToList();
                    for (int i = 0; i < imgs.Count; i++) { if (i > 0) sb.Append(','); sb.Append(Js(imgs[i])); }
                    sb.Append(']');
                    web.CoreWebView2.ExecuteScriptAsync("window.__picked(" + sb + ")");
                    return;
                }
                OpenPath(paths[0]);
            }
            catch { }
        }


        // ---------------- library: background index, cache, watchers ----------------
        CancellationTokenSource libCts;
        readonly List<FileSystemWatcher> libWatchers = new List<FileSystemWatcher>();
        System.Windows.Forms.Timer libDebounce;
        List<string> libRoots = new List<string>();
        static string LibCacheFile { get { return Path.Combine(DataDir, "library-index.tsv"); } }
        static readonly HashSet<string> SkipDirs = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "$RECYCLE.BIN", "System Volume Information", "node_modules", ".git", "AppData", "Windows", "Program Files", "Program Files (x86)", "ProgramData", "$Recycle.Bin", "Recovery" };

        void LibDefaults()
        {
            try
            {
                string pics = Environment.GetFolderPath(Environment.SpecialFolder.MyPictures);
                string desk = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                string down = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Downloads");
                var sb = new StringBuilder("[");
                var list = new[] { new[] { "pictures", pics }, new[] { "desktop", desk }, new[] { "downloads", down } };
                bool first = true;
                foreach (var r in list)
                {
                    if (string.IsNullOrEmpty(r[1]) || !Directory.Exists(r[1])) continue;
                    if (!first) sb.Append(','); first = false;
                    sb.Append("[" + Js(r[0]) + "," + Js(r[1]) + "]");
                }
                sb.Append(']');
                web.CoreWebView2.ExecuteScriptAsync("window.__defroots(" + sb + ")");
                var db = new StringBuilder("[");
                string sysRoot = Path.GetPathRoot(Environment.GetFolderPath(Environment.SpecialFolder.System));
                bool df = true;
                foreach (var d in DriveInfo.GetDrives())
                {
                    try
                    {
                        if (!d.IsReady || (d.DriveType != DriveType.Fixed && d.DriveType != DriveType.Removable)) continue;
                        string label = ""; try { label = d.VolumeLabel; } catch { }
                        if (!df) db.Append(','); df = false;
                        db.Append("[" + Js(d.RootDirectory.FullName) + "," + Js(label) + "," + Js(d.DriveType == DriveType.Removable ? "removable" : "fixed") + "," + (string.Equals(d.RootDirectory.FullName, sysRoot, StringComparison.OrdinalIgnoreCase) ? "1" : "0") + "]");
                    }
                    catch { }
                }
                db.Append(']');
                web.CoreWebView2.ExecuteScriptAsync("window.__drives(" + db + ")");
            }
            catch { }
        }

        // sends the cached index in chunks; page shows it instantly while a rescan runs
        void LibSendCache()
        {
            try
            {
                if (!File.Exists(LibCacheFile)) { web.CoreWebView2.ExecuteScriptAsync("window.__libCache([],'',true)"); return; }
                var lines = File.ReadAllLines(LibCacheFile, Encoding.UTF8);
                string roots = lines.Length > 0 && lines[0].StartsWith("#roots\t") ? lines[0].Substring(7) : "";
                var sb = new StringBuilder("[");
                int n = 0, total = 0;
                foreach (var l in lines)
                {
                    if (l.StartsWith("#")) continue;
                    var p = l.Split('\t'); if (p.Length < 3) continue;
                    if (n > 0) sb.Append(',');
                    sb.Append("[" + Js(p[0]) + "," + p[1] + "," + p[2] + "]"); n++; total++;
                    if (n >= 3000) { sb.Append(']'); web.CoreWebView2.ExecuteScriptAsync("window.__libCache(" + sb + "," + Js(roots) + ",false)"); sb.Clear(); sb.Append('['); n = 0; }
                }
                sb.Append(']');
                web.CoreWebView2.ExecuteScriptAsync("window.__libCache(" + sb + "," + Js(roots) + ",true)");
            }
            catch { }
        }

        void LibScan(List<string> roots)
        {
            var driveRoots = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            roots = roots.Select(r => { if (r.StartsWith("\u0001")) { r = r.Substring(1); driveRoots.Add(r); } return r; }).ToList();
            libRoots = roots;
            if (libCts != null) libCts.Cancel();
            var cts = new CancellationTokenSource(); libCts = cts;
            var tok = cts.Token;
            SetupWatchers(roots);
            Task.Run(() =>
            {
                var all = new List<string>();
                var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                var chunk = new StringBuilder("[");
                int cn = 0, total = 0;
                Action flush = () =>
                {
                    chunk.Append(']');
                    string js = "window.__libChunk(" + chunk + "," + total + ")";
                    chunk.Clear(); chunk.Append('['); cn = 0;
                    try { BeginInvoke((Action)(() => { if (!tok.IsCancellationRequested) try { web.CoreWebView2.ExecuteScriptAsync(js); } catch { } })); } catch { }
                };
                try
                {
                    var stack = new Stack<KeyValuePair<string, bool>>();
                    foreach (var r in roots) if (Directory.Exists(r)) stack.Push(new KeyValuePair<string, bool>(r, driveRoots.Contains(r)));
                    while (stack.Count > 0)
                    {
                        if (tok.IsCancellationRequested) return;
                        var top = stack.Pop(); string dir = top.Key; bool isDrv = top.Value;
                        IEnumerable<FileSystemInfo> en;
                        try { en = new DirectoryInfo(dir).EnumerateFileSystemInfos().ToList(); } catch { continue; }
                        foreach (var fi in en)
                        {
                            try
                            {
                                var at = fi.Attributes;
                                if ((at & (FileAttributes.Hidden | FileAttributes.System)) != 0 && !HidAttr().ContainsKey(fi.FullName)) continue;
                                if ((at & FileAttributes.Directory) != 0)
                                {
                                    if ((at & FileAttributes.ReparsePoint) != 0) continue;
                                    if (SkipDirs.Contains(fi.Name) || fi.Name.StartsWith(".")) continue;
                                    stack.Push(new KeyValuePair<string, bool>(fi.FullName, isDrv));
                                    continue;
                                }
                                string ext = fi.Extension.TrimStart('.').ToLowerInvariant();
                                if (!Exts.Contains(ext)) continue;
                                if (!seen.Add(fi.FullName)) continue;
                                long size = ((FileInfo)fi).Length;
                                if (isDrv && size < 10240) continue; // whole-drive scans skip tiny icons and assets
                                long m = new DateTimeOffset(fi.LastWriteTimeUtc).ToUnixTimeSeconds();
                                all.Add(fi.FullName + "\t" + size + "\t" + m);
                                if (cn > 0) chunk.Append(',');
                                chunk.Append("[" + Js(fi.FullName) + "," + size + "," + m + "]"); cn++; total++;
                                if (cn >= 1500) flush();
                            }
                            catch { }
                        }
                    }
                    if (cn > 0) flush();
                    if (tok.IsCancellationRequested) return;
                    try
                    {
                        Directory.CreateDirectory(DataDir);
                        var lines = new List<string>(); lines.Add("#roots\t" + string.Join("|", roots)); lines.AddRange(all);
                        string tmp = LibCacheFile + ".tmp";
                        File.WriteAllLines(tmp, lines, new UTF8Encoding(false));
                        if (File.Exists(LibCacheFile)) File.Delete(LibCacheFile);
                        File.Move(tmp, LibCacheFile);
                    }
                    catch { }
                    int fin = total;
                    try { BeginInvoke((Action)(() => { if (!tok.IsCancellationRequested) try { web.CoreWebView2.ExecuteScriptAsync("window.__libDone(" + fin + ")"); } catch { } })); } catch { }
                }
                catch { }
            });
        }

        void SetupWatchers(List<string> roots)
        {
            foreach (var w in libWatchers) { try { w.EnableRaisingEvents = false; w.Dispose(); } catch { } }
            libWatchers.Clear();
            if (libDebounce == null)
            {
                libDebounce = new System.Windows.Forms.Timer { Interval = 3000 };
                libDebounce.Tick += (s, e) => { libDebounce.Stop(); try { web.CoreWebView2.ExecuteScriptAsync("window.__libChanged()"); } catch { } };
            }
            foreach (var r in roots)
            {
                try
                {
                    if (!Directory.Exists(r)) continue;
                    var w = new FileSystemWatcher(r) { IncludeSubdirectories = true, NotifyFilter = NotifyFilters.FileName | NotifyFilters.DirectoryName | NotifyFilters.LastWrite, InternalBufferSize = 32768 };
                    FileSystemEventHandler h = (s, e) => { string x = Path.GetExtension(e.FullPath).TrimStart('.').ToLowerInvariant(); if (x.Length > 0 && !Exts.Contains(x)) return; try { BeginInvoke((Action)(() => { libDebounce.Stop(); libDebounce.Start(); })); } catch { } };
                    w.Created += h; w.Deleted += h; w.Changed += h; w.Renamed += (s, e) => h(s, e);
                    w.EnableRaisingEvents = true;
                    libWatchers.Add(w);
                }
                catch { }
            }
        }

        void PickLibFolder()
        {
            try
            {
                using (var d = new FolderBrowserDialog())
                {
                    d.Description = "Add a folder to the library";
                    if (d.ShowDialog(this) == DialogResult.OK) web.CoreWebView2.ExecuteScriptAsync("window.__addroot(" + Js(d.SelectedPath) + ")");
                }
            }
            catch { }
        }

        static string FacesFile { get { return Path.Combine(DataDir, "faces.json"); } }

        void FacesLoad()
        {
            string j = "";
            try { if (File.Exists(FacesFile)) j = File.ReadAllText(FacesFile); } catch { }
            try { BeginInvoke((Action)(() => { try { web.CoreWebView2.ExecuteScriptAsync("window.__facesData&&window.__facesData(" + Js(j.Length > 0 ? j : "{}") + ")"); } catch { } })); } catch { }
        }

        void FacesSave(string json)
        {
            try { Directory.CreateDirectory(DataDir); File.WriteAllText(FacesFile, json); } catch { }
        }

        void ShowInExplorer(string p)
        {
            try { if (File.Exists(p)) Process.Start("explorer.exe", "/select,\"" + p + "\""); } catch { }
        }

        // share:<path>   opens the Windows share sheet for one image (falls back to Explorer with the file selected)
        void ShareFile(string p)
        {
            var th = new System.Threading.Thread(() =>
            {
                bool ok = false; bool copied = false;
                try
                {
                    if (File.Exists(p))
                    {
                        Type st = Type.GetTypeFromProgID("Shell.Application");
                        if (st != null)
                        {
                            object shell = Activator.CreateInstance(st);
                            object folder = st.InvokeMember("NameSpace", System.Reflection.BindingFlags.InvokeMethod, null, shell, new object[] { Path.GetDirectoryName(p) });
                            object item = folder.GetType().InvokeMember("ParseName", System.Reflection.BindingFlags.InvokeMethod, null, folder, new object[] { Path.GetFileName(p) });
                            if (item != null)
                            {
                                item.GetType().InvokeMember("InvokeVerb", System.Reflection.BindingFlags.InvokeMethod, null, item, new object[] { "share" });
                                ok = true;
                            }
                        }
                    }
                }
                catch { ok = false; }
                if (!ok)
                {
                    try
                    {
                        var files = new System.Collections.Specialized.StringCollection();
                        files.Add(p);
                        Clipboard.SetFileDropList(files);
                        ok = true;
                        copied = true;
                    }
                    catch { }
                }
                try { BeginInvoke((Action)(() => { try { web.CoreWebView2.ExecuteScriptAsync("window.__shared&&window.__shared(" + (copied ? "2" : ok ? "true" : "false") + ")"); } catch { } })); } catch { }
            });
            th.SetApartmentState(System.Threading.ApartmentState.STA);
            th.IsBackground = true;
            th.Start();
        }

        static string ThumbDiskPath(string path, int w, bool png)
        {
            try
            {
                var fi = new FileInfo(path);
                string key = path.ToLowerInvariant() + "|" + fi.Length + "|" + fi.LastWriteTimeUtc.Ticks + "|" + w;
                using (var sha = System.Security.Cryptography.SHA1.Create())
                {
                    var h = BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(key))).Replace("-", "").ToLowerInvariant();
                    return Path.Combine(DataDir, "thumbs", h.Substring(0, 2), h + (png ? ".png" : ".jpg"));
                }
            }
            catch { return null; }
        }


        void DeleteToBin(string arg)
        {
            var done = new List<string>();
            foreach (var p in arg.Split(new[] { '\n' }, StringSplitOptions.RemoveEmptyEntries))
            {
                try
                {
                    if (!File.Exists(p)) { done.Add(p); continue; }
                    string ext = Path.GetExtension(p).TrimStart('.').ToLowerInvariant();
                    if (!Exts.Contains(ext)) continue; // only image files, never anything else
                    Microsoft.VisualBasic.FileIO.FileSystem.DeleteFile(p, Microsoft.VisualBasic.FileIO.UIOption.OnlyErrorDialogs, Microsoft.VisualBasic.FileIO.RecycleOption.SendToRecycleBin);
                    if (!File.Exists(p)) done.Add(p);
                }
                catch { }
            }
            if (done.Count == 0) return;
            var sb = new StringBuilder("[");
            for (int i = 0; i < done.Count; i++) { if (i > 0) sb.Append(','); sb.Append(Js(done[i])); }
            sb.Append(']');
            try { web.CoreWebView2.ExecuteScriptAsync("window.__deleted(" + sb + ")"); } catch { }
            lock (cache) { foreach (var k in cache.Keys.Where(k => done.Any(d => k.EndsWith("|" + d))).ToList()) cache.Remove(k); }
        }


        // ---------------- format conversion ----------------
        readonly SemaphoreSlim convSem = new SemaphoreSlim(1, 1);

        static BitmapSource LoadOriented(string path, double scaleLimitW, double scaleLimitH, out bool hadAlpha, out bool jpegSrc)
        {
            hadAlpha = false; jpegSrc = false;
            using (var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
            {
                int pw = 0, ph = 0, ori = 1;
                var dec = BitmapDecoder.Create(fs, BitmapCreateOptions.DelayCreation, BitmapCacheOption.None);
                var fr = dec.Frames[0];
                pw = fr.PixelWidth; ph = fr.PixelHeight;
                jpegSrc = dec.CodecInfo != null && dec.CodecInfo.FriendlyName != null && dec.CodecInfo.FriendlyName.ToLowerInvariant().Contains("jpeg");
                try
                {
                    var md = fr.Metadata as BitmapMetadata;
                    if (md != null) { object o = md.GetQuery("System.Photo.Orientation"); if (o is ushort) ori = (ushort)o; }
                }
                catch { }
                double ow = ori >= 5 ? ph : pw, oh = ori >= 5 ? pw : ph;
                double scale = 1;
                if (scaleLimitW > 0 || scaleLimitH > 0)
                {
                    double sw = scaleLimitW > 0 ? scaleLimitW / ow : 1e9, sh = scaleLimitH > 0 ? scaleLimitH / oh : 1e9;
                    scale = Math.Min(1, Math.Min(sw, sh));
                }
                fs.Position = 0;
                var bi = new BitmapImage();
                bi.BeginInit();
                bi.CacheOption = BitmapCacheOption.OnLoad;
                if (scale < 0.999) bi.DecodePixelWidth = Math.Max(1, (int)Math.Round(pw * scale));
                bi.StreamSource = fs;
                bi.EndInit();
                bi.Freeze();
                BitmapSource src = bi;
                hadAlpha = src.Format == PixelFormats.Bgra32 || src.Format == PixelFormats.Pbgra32 || src.Format == PixelFormats.Prgba64 || src.Format == PixelFormats.Rgba64 || src.Format == PixelFormats.Prgba128Float || src.Format == PixelFormats.Rgba128Float;
                Transform tr = null;
                switch (ori)
                {
                    case 2: tr = new ScaleTransform(-1, 1); break;
                    case 3: tr = new RotateTransform(180); break;
                    case 4: tr = new ScaleTransform(1, -1); break;
                    case 5: { var g = new TransformGroup(); g.Children.Add(new RotateTransform(90)); g.Children.Add(new ScaleTransform(-1, 1)); tr = g; break; }
                    case 6: tr = new RotateTransform(90); break;
                    case 7: { var g = new TransformGroup(); g.Children.Add(new RotateTransform(270)); g.Children.Add(new ScaleTransform(-1, 1)); tr = g; break; }
                    case 8: tr = new RotateTransform(270); break;
                }
                if (tr != null) { var tb = new TransformedBitmap(src, tr); tb.Freeze(); src = tb; }
                return src;
            }
        }

        static BitmapSource OnWhite(BitmapSource src)
        {
            var dv = new DrawingVisual();
            using (var dc = dv.RenderOpen())
            {
                dc.DrawRectangle(System.Windows.Media.Brushes.White, null, new System.Windows.Rect(0, 0, src.PixelWidth, src.PixelHeight));
                dc.DrawImage(src, new System.Windows.Rect(0, 0, src.PixelWidth, src.PixelHeight));
            }
            var rtb = new RenderTargetBitmap(src.PixelWidth, src.PixelHeight, 96, 96, PixelFormats.Pbgra32);
            rtb.Render(dv); rtb.Freeze();
            return rtb;
        }

        static string ExtFor(string fmt) { switch (fmt) { case "jpg": return ".jpg"; case "png": return ".png"; case "bmp": return ".bmp"; case "tiff": return ".tif"; case "gif": return ".gif"; case "webp": return ".webp"; } return ".png"; }

        // opts: fmt|quality|mode(keep/fit)|w|h
        static void EncodeTo(string srcPath, string outPath, string[] o, bool keepMeta)
        {
            string fmt = o[0]; int q = Math.Max(1, Math.Min(100, int.Parse(o[1])));
            double w = 0, h = 0;
            if (o[2] == "fit") { double.TryParse(o[3], out w); double.TryParse(o[4], out h); }
            bool alpha, jpegSrc;
            BitmapSource src = LoadOriented(srcPath, w, h, out alpha, out jpegSrc);
            if (alpha && (fmt == "jpg" || fmt == "bmp")) src = OnWhite(src);
            BitmapEncoder enc;
            switch (fmt)
            {
                case "jpg": { var je = new JpegBitmapEncoder { QualityLevel = q }; var fc = new FormatConvertedBitmap(src, PixelFormats.Bgr24, null, 0); fc.Freeze(); src = fc; enc = je; break; }
                case "png": enc = new PngBitmapEncoder(); break;
                case "bmp": enc = new BmpBitmapEncoder(); break;
                case "tiff": enc = new TiffBitmapEncoder { Compression = TiffCompressOption.Lzw }; break;
                case "gif": enc = new GifBitmapEncoder(); break;
                default: throw new InvalidOperationException("Unsupported format");
            }
            BitmapFrame frame = null;
            if (fmt == "jpg" && jpegSrc && keepMeta)
            {
                try
                {
                    using (var fs = new FileStream(srcPath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
                    {
                        var dec = BitmapDecoder.Create(fs, BitmapCreateOptions.PreservePixelFormat, BitmapCacheOption.OnLoad);
                        var md = dec.Frames[0].Metadata as BitmapMetadata;
                        if (md != null)
                        {
                            var c = md.Clone();
                            try { c.SetQuery("/app1/ifd/{ushort=274}", (ushort)1); } catch { }
                            frame = BitmapFrame.Create(src, null, c, null);
                            using (var t = new MemoryStream()) { var te = new JpegBitmapEncoder { QualityLevel = q }; te.Frames.Add(frame); te.Save(t); }
                        }
                    }
                }
                catch { frame = null; }
            }
            if (frame == null) frame = BitmapFrame.Create(src);
            enc.Frames.Add(frame);
            using (var ms = new MemoryStream()) { enc.Save(ms); File.WriteAllBytes(outPath, ms.ToArray()); }
        }

        static string UniquePath(string dir, string baseName, string ext, string srcPath)
        {
            string p = Path.Combine(dir, baseName + ext);
            if (!File.Exists(p) && !string.Equals(p, srcPath, StringComparison.OrdinalIgnoreCase)) return p;
            p = Path.Combine(dir, baseName + " (converted)" + ext);
            int i = 2;
            while (File.Exists(p)) { p = Path.Combine(dir, baseName + " (converted " + i + ")" + ext); i++; }
            return p;
        }

        void ConvRes(string id, string status, string info)
        {
            try { BeginInvoke((Action)(() => { try { web.CoreWebView2.ExecuteScriptAsync("window.__convRes(" + Js(id) + "," + Js(status) + "," + Js(info) + ")"); } catch { } })); } catch { }
        }

        // conv:one:<id>|fmt|q|mode|w|h|where|dir \n path
        void ConvOne(string arg)
        {
            int nl = arg.IndexOf('\n');
            string[] head = arg.Substring(0, nl).Split('|');
            string src = arg.Substring(nl + 1).Trim();
            string id = head[0];
            string[] o = new[] { head[1], head[2], head[3], head[4], head[5] };
            string where = head[6], dirOpt = head.Length > 7 ? head[7] : "";
            Task.Run(() =>
            {
                convSem.Wait();
                try
                {
                    if (!File.Exists(src)) throw new FileNotFoundException("File not found");
                    string dir = where == "dir" && dirOpt.Length > 0 ? dirOpt : Path.GetDirectoryName(src);
                    Directory.CreateDirectory(dir);
                    string outp = UniquePath(dir, Path.GetFileNameWithoutExtension(src), ExtFor(o[0]), src);
                    EncodeTo(src, outp, o, true);
                    ConvRes(id, "ok", outp);
                }
                catch (Exception ex) { ConvRes(id, "err", ex.Message); }
                finally { convSem.Release(); }
            });
        }

        readonly Dictionary<string, string[]> pendingSaveAs = new Dictionary<string, string[]>();
        // conv:saveas_go:<id>   (page confirmed replacing the existing file in its own dialog)
        void ConvSaveAsGo(string id)
        {
            string[] s; if (!pendingSaveAs.TryGetValue(id, out s)) return; pendingSaveAs.Remove(id);
            string src = s[0], target = s[1], fmt = s[2]; string[] o = new[] { fmt, s[3], s[4], s[5], s[6] };
            if (fmt == "webp") { ConvRes(id, "webp", target); return; }
            Task.Run(() => { convSem.Wait(); try { string tmp = target + ".gtmp"; EncodeTo(src, tmp, o, true); if (File.Exists(target)) File.Delete(target); File.Move(tmp, target); ConvRes(id, "ok", target); } catch (Exception ex) { ConvRes(id, "err", ex.Message); } finally { convSem.Release(); } });
        }

        // conv:saveas:<id>|fmt|q|mode|w|h \n path   (Save As dialog; user confirms any overwrite)
        void ConvSaveAs(string arg)
        {
            int nl = arg.IndexOf('\n');
            string[] head = arg.Substring(0, nl).Split('|');
            string src = arg.Substring(nl + 1).Trim();
            string id = head[0];
            string[] o = new[] { head[1], head[2], head[3], head[4], head[5] };
            string[] fmts = { "jpg", "png", "webp", "bmp", "tiff", "gif" };
            string[] labels = { "JPEG (*.jpg)|*.jpg", "PNG (*.png)|*.png", "WebP (*.webp)|*.webp", "BMP (*.bmp)|*.bmp", "TIFF (*.tif)|*.tif", "GIF (*.gif)|*.gif" };
            string chosen = null; string fmt = o[0];
            try
            {
                using (var d = new SaveFileDialog())
                {
                    d.Filter = string.Join("|", labels);
                    d.FilterIndex = Math.Max(1, Array.IndexOf(fmts, fmt) + 1);
                    d.AddExtension = true; d.OverwritePrompt = false;
                    d.InitialDirectory = Path.GetDirectoryName(src);
                    d.FileName = Path.GetFileNameWithoutExtension(src);
                    if (d.ShowDialog(this) != DialogResult.OK) { ConvRes(id, "cancel", ""); return; }
                    chosen = d.FileName;
                    string e = Path.GetExtension(chosen).TrimStart('.').ToLowerInvariant();
                    if (e == "jpeg") e = "jpg"; if (e == "tif") e = "tiff";
                    int fi = d.FilterIndex - 1;
                    fmt = Array.IndexOf(fmts, e) >= 0 ? e : fmts[Math.Max(0, Math.Min(fmts.Length - 1, fi))];
                    if (Array.IndexOf(fmts, e) < 0) chosen = chosen + ExtFor(fmt);
                }
            }
            catch (Exception ex) { ConvRes(id, "err", ex.Message); return; }
            if (File.Exists(chosen)) { pendingSaveAs[id] = new string[] { src, chosen, fmt, o[1], o[2], o[3], o[4] }; ConvRes(id, "exists", chosen + (string.Equals(chosen, src, StringComparison.OrdinalIgnoreCase) ? "|orig" : "")); return; }
            if (fmt == "webp") { ConvRes(id, "webp", chosen); return; }
            o[0] = fmt;
            string target = chosen;
            Task.Run(() =>
            {
                convSem.Wait();
                try
                {
                    string tmp = target + ".gtmp";
                    EncodeTo(src, tmp, o, true);
                    if (File.Exists(target)) File.Delete(target);
                    File.Move(tmp, target);
                    ConvRes(id, "ok", target);
                }
                catch (Exception ex) { ConvRes(id, "err", ex.Message); }
                finally { convSem.Release(); }
            });
        }

        // conv:wbytes:<id>|where|dir|exactPath|srcPath|base64   (WebP encoded by the page, written here)
        void ConvWebp(string arg)
        {
            string[] p = arg.Split(new[] { '|' }, 6);
            string id = p[0], where = p[1], dirOpt = p[2], exact = p[3], src = p[4];
            try
            {
                byte[] data = B64(p[5]);
                if (data.Length < 16) throw new InvalidDataException("The image data did not arrive: " + data.Length + " bytes decoded from " + p[5].Length + " characters. Build " + Build + ".");
                string outp;
                if (exact.Length > 0) outp = exact;
                else
                {
                    string dir = where == "dir" && dirOpt.Length > 0 ? dirOpt : Path.GetDirectoryName(src);
                    Directory.CreateDirectory(dir);
                    outp = UniquePath(dir, Path.GetFileNameWithoutExtension(src), ".webp", src);
                }
                string tmp = outp + ".gtmp";
                File.WriteAllBytes(tmp, data);
                if (File.Exists(outp)) File.Delete(outp);
                File.Move(tmp, outp);
                ConvRes(id, "ok", outp);
            }
            catch (Exception ex) { ConvRes(id, "err", ex.Message + " [" + Build + "]"); }
        }

        // save:to:<id>|<fmt>|<dir>\n<name>|<src>   (save a copy of one image into a folder the user picked; never overwrites)
        void SaveTo(string arg)
        {
            int nl = arg.IndexOf('\n');
            if (nl < 0) return;
            string[] head = arg.Substring(0, nl).Split('|');
            string rest = arg.Substring(nl + 1);
            int bar = rest.IndexOf('|');
            if (bar < 0) return;
            string name = rest.Substring(0, bar).Trim();
            string src = rest.Substring(bar + 1).Trim();
            string id = head[0], fmt = head[1], dir = head.Length > 2 ? head[2] : "";
            string q = head.Length > 3 && head[3].Length > 0 ? head[3] : "92";
            Task.Run(() =>
            {
                convSem.Wait();
                try
                {
                    if (!File.Exists(src)) throw new FileNotFoundException("File not found");
                    if (string.IsNullOrWhiteSpace(dir)) throw new Exception("No folder chosen");
                    Directory.CreateDirectory(dir);
                    string baseName = name.Length > 0 ? name : Path.GetFileNameWithoutExtension(src);
                    if (baseName.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0) baseName = Path.GetFileNameWithoutExtension(src);
                    string se = Path.GetExtension(src).TrimStart('.').ToLowerInvariant();
                    if (se == "jpeg") se = "jpg";
                    if (se == "tif") se = "tiff";
                    string ext = ExtFor(fmt);
                    string outp = SaveToPath(dir, baseName, ext, src);
                    if (fmt == se && fmt != "webp") File.Copy(src, outp, false);
                    else EncodeTo(src, outp, new[] { fmt, q, "keep", "0", "0" }, true);
                    ConvRes(id, "ok", outp);
                }
                catch (Exception ex) { ConvRes(id, "err", ex.Message); }
                finally { convSem.Release(); }
            });
        }

        static string SaveToPath(string dir, string baseName, string ext, string srcPath)
        {
            string p = Path.Combine(dir, baseName + ext);
            if (!File.Exists(p) && !string.Equals(p, srcPath, StringComparison.OrdinalIgnoreCase)) return p;
            int i = 2;
            while (true) { p = Path.Combine(dir, baseName + " (" + i + ")" + ext); if (!File.Exists(p)) return p; i++; }
        }

        void PickConvDir()
        {
            try
            {
                using (var d = new FolderBrowserDialog())
                {
                    d.Description = "Choose the output folder";
                    if (d.ShowDialog(this) == DialogResult.OK) web.CoreWebView2.ExecuteScriptAsync("window.__convDir(" + Js(d.SelectedPath) + ")");
                }
            }
            catch { }
        }


        // ---------------- editor: save, rename, clipboard, wallpaper ----------------
        [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        static extern bool SystemParametersInfo(int uiAction, int uiParam, string pvParam, int fWinIni);

        static string UniqueEdited(string dir, string baseName, string ext)
        {
            string p = Path.Combine(dir, baseName + "_edited" + ext);
            int i = 2;
            while (File.Exists(p)) { p = Path.Combine(dir, baseName + "_edited_" + i + ext); i++; }
            return p;
        }

        // ed:save:<id>|<mode copy/over>|<ext with dot>|<srcPath>|<base64>
        // chunked editor upload: ed:b:<id>|<mode>|<ext>|<src>|<dir>|<name> , ed:c:<id>|<data> , ed:e:<id>
        static readonly System.Collections.Concurrent.ConcurrentDictionary<string, EdUp> edUps = new System.Collections.Concurrent.ConcurrentDictionary<string, EdUp>();
        class EdUp { public string Head; public StringBuilder Data = new StringBuilder(); }
        // generic chunk assembly for large payloads (editor save, webp conversion, journal png)
        static readonly System.Collections.Concurrent.ConcurrentDictionary<string, EdUp> cvUps = new System.Collections.Concurrent.ConcurrentDictionary<string, EdUp>();
        static readonly System.Collections.Concurrent.ConcurrentDictionary<string, EdUp> spUps = new System.Collections.Concurrent.ConcurrentDictionary<string, EdUp>();
        static void ChunkBegin(System.Collections.Concurrent.ConcurrentDictionary<string, EdUp> store, string arg)
        {
            int k = arg.IndexOf('|');
            string id = k > 0 ? arg.Substring(0, k) : arg;
            string head = k > 0 ? arg.Substring(k + 1) : "";
            store[id] = new EdUp { Head = head };
        }
        static void ChunkAppend(System.Collections.Concurrent.ConcurrentDictionary<string, EdUp> store, string arg)
        {
            int k = arg.IndexOf('|');
            if (k <= 0) return;
            EdUp u;
            if (store.TryGetValue(arg.Substring(0, k), out u)) lock (u) { u.Data.Append(arg.Substring(k + 1)); }
        }
        static string ChunkEnd(System.Collections.Concurrent.ConcurrentDictionary<string, EdUp> store, string id)
        {
            EdUp u;
            if (!store.TryRemove(id, out u)) return null;
            lock (u) { return u.Head + "|" + u.Data.ToString(); }
        }

        void EdBegin(string arg)
        {
            int k = arg.IndexOf('|');
            string id = k > 0 ? arg.Substring(0, k) : arg;
            string head = k > 0 ? arg.Substring(k + 1) : "";
            edUps[id] = new EdUp { Head = head };
        }
        void EdChunk(string arg)
        {
            int k = arg.IndexOf('|');
            if (k <= 0) return;
            string id = arg.Substring(0, k);
            EdUp u;
            if (edUps.TryGetValue(id, out u)) u.Data.Append(arg.Substring(k + 1));
        }
        void EdEnd(string id)
        {
            EdUp u;
            if (!edUps.TryRemove(id, out u)) return;
            string[] h = u.Head.Split(new[] { '|' }, 5);
            string mode = h.Length > 0 ? h[0] : "", ext = h.Length > 1 ? h[1] : "", src = h.Length > 2 ? h[2] : "";
            string dir = h.Length > 3 ? h[3] : "", nm = h.Length > 4 ? h[4] : "";
            if (mode == "to") EdSave(id + "|" + mode + "|" + ext + "|" + src + "|" + u.Data.ToString() + "|" + dir + "|" + nm);
            else EdSave(id + "|" + mode + "|" + ext + "|" + src + "|" + u.Data.ToString());
        }

        void EdSave(string arg)
        {
            string[] p = arg.Split(new[] { '|' }, 5);
            string id = p[0], mode = p[1], ext = p[2], src = p[3];
            try
            {
                if (!File.Exists(src)) throw new FileNotFoundException("The original file is missing");
                // mode "to" carries  b64 | dir | name  in the tail, so split the tail first and
                // decode the payload before any emptiness check. The old order checked a byte[0]
                // placeholder here, which is why every "Save a copy" reported Empty image.
                string dir2 = "", nm2 = "", payload = "";
                if (mode == "to")
                {
                    string[] tail = (p.Length > 4 ? p[4] : "").Split('|');
                    payload = tail.Length > 0 ? tail[0] : "";
                    dir2 = tail.Length > 1 && tail[1].Length > 0 ? tail[1] : Path.GetDirectoryName(src);
                    nm2 = tail.Length > 2 ? string.Join("|", tail.Skip(2)).Trim() : Path.GetFileNameWithoutExtension(src);
                }
                else payload = p.Length > 4 ? p[4] : "";
                byte[] data = B64(payload);
                if (data.Length < 16) throw new InvalidDataException("The image data did not arrive: " + data.Length + " bytes decoded from " + payload.Length + " characters (mode " + mode + ", " + ext + "). Build " + Build + ".");
                string outp;
                if (mode == "over")
                {
                    outp = src;
                    string e0 = Path.GetExtension(src).ToLowerInvariant();
                    string[] okExt = { ".jpg", ".jpeg", ".png", ".webp" };
                    if (Array.IndexOf(okExt, e0) < 0) throw new InvalidOperationException("Only JPG, PNG and WebP can be overwritten. Save a copy instead.");
                    string tmp = src + ".gtmp";
                    File.WriteAllBytes(tmp, data);
                    File.Delete(src);
                    File.Move(tmp, src);
                }
                else if (mode == "to")
                {
                    if (nm2.Length == 0 || nm2.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0) nm2 = Path.GetFileNameWithoutExtension(src);
                    Directory.CreateDirectory(dir2);
                    outp = SaveToPath(dir2, nm2, ext, src);
                    string tmp2 = outp + ".gtmp";
                    File.WriteAllBytes(tmp2, data);
                    File.Move(tmp2, outp);
                }
                else
                {
                    outp = UniqueEdited(Path.GetDirectoryName(src), Path.GetFileNameWithoutExtension(src), ext);
                    string tmp = outp + ".gtmp";
                    File.WriteAllBytes(tmp, data);
                    File.Move(tmp, outp);
                }
                lock (cache) { foreach (var k in cache.Keys.Where(k => k.EndsWith("|" + outp, StringComparison.OrdinalIgnoreCase)).ToList()) cache.Remove(k); }
                ConvRes(id, "ok", outp);
            }
            catch (Exception ex) { ConvRes(id, "err", ex.Message + " [" + Build + "]"); }
        }

        // file:rename:<oldPath>|<newName>
        void FileRename(string arg)
        {
            int k = arg.LastIndexOf('|');
            string old = arg.Substring(0, k), nn = arg.Substring(k + 1).Trim();
            try
            {
                if (!File.Exists(old)) throw new FileNotFoundException("File not found");
                if (nn.Length == 0 || nn.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0) throw new ArgumentException("Invalid name");
                string ext = Path.GetExtension(old);
                if (!nn.EndsWith(ext, StringComparison.OrdinalIgnoreCase)) nn += ext;
                string np = Path.Combine(Path.GetDirectoryName(old), nn);
                if (string.Equals(np, old, StringComparison.OrdinalIgnoreCase)) return;
                if (File.Exists(np)) throw new IOException("A file with that name already exists");
                File.Move(old, np);
                web.CoreWebView2.ExecuteScriptAsync("window.__renamed(" + Js(old) + "," + Js(np) + ")");
            }
            catch (Exception ex) { try { web.CoreWebView2.ExecuteScriptAsync("window.__err&&window.__err(" + Js(ex.Message) + ")"); } catch { } }
        }

        void SetWallpaper(string path)
        {
            try
            {
                string ext = Path.GetExtension(path).TrimStart('.').ToLowerInvariant();
                string use = path;
                if (ext != "jpg" && ext != "jpeg" && ext != "png" && ext != "bmp")
                {
                    bool a, j; var src = LoadOriented(path, 0, 0, out a, out j);
                    string dir = Path.Combine(DataDir, "wallpaper"); Directory.CreateDirectory(dir);
                    use = Path.Combine(dir, "wallpaper.png");
                    var enc = new PngBitmapEncoder(); enc.Frames.Add(BitmapFrame.Create(src));
                    using (var ms = new MemoryStream()) { enc.Save(ms); File.WriteAllBytes(use, ms.ToArray()); }
                }
                bool ok = SystemParametersInfo(0x0014, 0, use, 0x01 | 0x02);
                web.CoreWebView2.ExecuteScriptAsync("window.__wall(" + (ok ? "true" : "false") + ")");
            }
            catch (Exception ex) { try { web.CoreWebView2.ExecuteScriptAsync("window.__err&&window.__err(" + Js(ex.Message) + ")"); } catch { } }
        }

        void ClipText(string t) { try { Clipboard.SetText(t); web.CoreWebView2.ExecuteScriptAsync("window.__clip&&window.__clip('text')"); } catch { } }

        // clip:b64:<base64 png>   put an edited image on the clipboard without writing a file
        void ClipB64(string b64)
        {
            Task.Run(() =>
            {
                bool ok = false;
                try
                {
                    byte[] data = B64(b64);
                    var th = new System.Threading.Thread(() =>
                    {
                        try
                        {
                            using (var ms = new MemoryStream(data))
                            using (var bmp0 = new System.Drawing.Bitmap(ms))
                            using (var bmp = new System.Drawing.Bitmap(bmp0))
                            {
                                Clipboard.SetImage(bmp);
                                ok = true;
                            }
                        }
                        catch { ok = false; }
                    });
                    th.SetApartmentState(System.Threading.ApartmentState.STA);
                    th.Start();
                    th.Join(8000);
                }
                catch { ok = false; }
                try { BeginInvoke((Action)(() => { try { web.CoreWebView2.ExecuteScriptAsync("window.__clip&&window.__clip(" + (ok ? "true" : "false") + ")"); } catch { } })); } catch { }
            });
        }

        void ClipImage(string path)
        {
            try
            {
                bool a, j; var src = LoadOriented(path, 0, 0, out a, out j);
                var enc = new BmpBitmapEncoder(); enc.Frames.Add(BitmapFrame.Create(src));
                using (var ms = new MemoryStream())
                {
                    enc.Save(ms); ms.Position = 0;
                    using (var bmp = new System.Drawing.Bitmap(ms)) Clipboard.SetImage(bmp);
                }
                web.CoreWebView2.ExecuteScriptAsync("window.__clip&&window.__clip('image')");
            }
            catch (Exception ex) { try { web.CoreWebView2.ExecuteScriptAsync("window.__err&&window.__err(" + Js(ex.Message) + ")"); } catch { } }
        }

        void ClipPaste()
        {
            try
            {
                if (!Clipboard.ContainsImage()) { web.CoreWebView2.ExecuteScriptAsync("window.__pasted('')"); return; }
                using (var img = Clipboard.GetImage())
                {
                    string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyPictures), "Gebalis pasted");
                    Directory.CreateDirectory(dir);
                    string p = Path.Combine(dir, "paste_" + DateTime.Now.ToString("yyyyMMdd_HHmmss") + ".png");
                    img.Save(p, System.Drawing.Imaging.ImageFormat.Png);
                    web.CoreWebView2.ExecuteScriptAsync("window.__pasted(" + Js(p) + ")");
                }
            }
            catch (Exception ex) { try { web.CoreWebView2.ExecuteScriptAsync("window.__err&&window.__err(" + Js(ex.Message) + ")"); } catch { } }
        }

        static string Mime(string ext)
        {
            switch (ext)
            {
                case "jpg": case "jpeg": case "jpe": case "jfif": return "image/jpeg";
                case "png": case "apng": return "image/png";
                case "gif": return "image/gif";
                case "webp": return "image/webp";
                case "bmp": return "image/bmp";
                case "avif": return "image/avif";
                case "ico": return "image/x-icon";
                case "svg": return "image/svg+xml";
                default: return "application/octet-stream";
            }
        }

        async System.Threading.Tasks.Task StartWeb()
        {
            try
            {
                string dir = AppDomain.CurrentDomain.BaseDirectory;
                string appDir = Path.Combine(dir, "app");
                if (!File.Exists(Path.Combine(appDir, "index.html")))
                    throw new FileNotFoundException("The 'app' folder is missing next to GebalisImageViewer.exe. Extract the whole zip and keep the folders together.");
                string data = Path.Combine(DataDir, "webview");
                Directory.CreateDirectory(data);
                var opts = new CoreWebView2EnvironmentOptions("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --disable-background-networking --disable-component-update --disable-sync --disable-extensions --no-first-run --disable-renderer-backgrounding --disable-backgrounding-occluded-windows");
                var env = await CoreWebView2Environment.CreateAsync(null, data, opts);
                await web.EnsureCoreWebView2Async(env);
                var core = web.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.AreDefaultScriptDialogsEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.IsZoomControlEnabled = false;
                core.Settings.IsSwipeNavigationEnabled = false;
                core.Settings.IsPasswordAutosaveEnabled = false;
                core.Settings.IsGeneralAutofillEnabled = false;
                core.SetVirtualHostNameToFolderMapping("gebalis.app", appDir, CoreWebView2HostResourceAccessKind.Allow);
                core.AddWebResourceRequestedFilter("https://img.app/*", CoreWebView2WebResourceContext.All);
                core.WebResourceRequested += async (s, e) =>
                {
                    var def = e.GetDeferral();
                    try
                    {
                        const string cors = "Access-Control-Allow-Origin: *";
                        var uri = new Uri(e.Request.Uri);
                        var seg = uri.AbsolutePath.Trim('/').Split('/');
                        if (seg.Length != 2) return;
                        string kind = seg[0];
                        if (kind == "j" || kind == "jt" || kind == "jc") { await ServePath(core, e, seg[1], uri, kind == "jt", kind == "jc"); return; }
                        var gi = seg[1].Split('_');
                        int g = int.Parse(gi[0]), i = int.Parse(gi[1]);
                        var fl = files;
                        if (g != gen || i < 0 || i >= fl.Count)
                        {
                            e.Response = core.Environment.CreateWebResourceResponse(new MemoryStream(new byte[0]), 404, "Not Found", cors);
                            return;
                        }
                        string path = fl[i].FullName;
                        string ext = fl[i].Extension.TrimStart('.').ToLowerInvariant();
                        if (kind == "f")
                        {
                            var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
                            e.Response = core.Environment.CreateWebResourceResponse(fs, 200, "OK", "Content-Type: " + Mime(ext) + "\r\n" + cors);
                            return;
                        }
                        int w = 0;
                        if (kind == "t")
                        {
                            w = 360;
                            string q = uri.Query;
                            int k = q.IndexOf("w=");
                            if (k >= 0) { int.TryParse(q.Substring(k + 2).Split('&')[0], out w); if (w < 16 || w > 2048) w = 360; }
                        }
                        bool png = kind == "c" || PngThumb.Contains(ext);
                        string key = kind + w + "|" + path;
                        byte[] bytes = null;
                        lock (cache) cache.TryGetValue(key, out bytes);
                        if (bytes == null)
                        {
                            await sem.WaitAsync();
                            try { bytes = await Task.Run(() => { try { return Decode(path, w, png); } catch { return null; } }); }
                            finally { sem.Release(); }
                            if (bytes != null && kind == "t")
                                lock (cache)
                                {
                                    cache[key] = bytes; cacheOrder.Enqueue(key);
                                    while (cacheOrder.Count > 600) cache.Remove(cacheOrder.Dequeue());
                                }
                        }
                        if (bytes == null) e.Response = core.Environment.CreateWebResourceResponse(new MemoryStream(new byte[0]), 404, "Not Found", cors);
                        else e.Response = core.Environment.CreateWebResourceResponse(new MemoryStream(bytes), 200, "OK", "Content-Type: " + (png ? "image/png" : "image/jpeg") + "\r\nCache-Control: max-age=3600\r\n" + cors);
                    }
                    catch { }
                    finally { def.Complete(); }
                };
                core.NewWindowRequested += (s, e) => e.Handled = true;
                core.NavigationStarting += (s, e) =>
                {
                    if (!e.Uri.StartsWith("https://gebalis.app/", StringComparison.OrdinalIgnoreCase)) e.Cancel = true;
                };
                core.WebMessageReceived += (s, e) =>
                {
                    try
                    {
                        if (!e.Source.StartsWith("https://gebalis.app/", StringComparison.OrdinalIgnoreCase)) return;
                        string m = e.TryGetWebMessageAsString();
                        if (m != null && m.StartsWith("drop:"))
                        {
                            var list = new List<string>();
                            try { foreach (var o in e.AdditionalObjects) { var f = o as CoreWebView2File; if (f != null) list.Add(f.Path); } } catch { }
                            HandleDrop(m == "drop:1", list);
                            return;
                        }
                        OnPageMessage(m);
                    }
                    catch { }
                };
                string nav = "https://gebalis.app/index.html";
                if (!string.IsNullOrEmpty(pendingOpen)) { try { nav += "?o=" + B64Url(pendingOpen); } catch { } }
                core.Navigate(nav);
            }
            catch (Exception ex)
            {
                string msg = "Gebalis Image Viewer could not start.\n\n" + ex.Message;
                if (ex is WebView2RuntimeNotFoundException || ex.GetType().Name.Contains("RuntimeNotFound"))
                {
                    msg = "Gebalis Image Viewer needs the Microsoft WebView2 Runtime (built into Windows 11 and recent Windows 10).\nPress OK to open the free download page.";
                    MessageBox.Show(msg, "Gebalis Image Viewer", MessageBoxButtons.OK, MessageBoxIcon.Information);
                    try { Process.Start("https://go.microsoft.com/fwlink/p/?LinkId=2124703"); } catch { }
                }
                else MessageBox.Show(msg, "Gebalis Image Viewer", MessageBoxButtons.OK, MessageBoxIcon.Error);
                Close();
            }
        }

        void OnPageMessage(string msg)
        {
            if (msg == null) return;
            if (msg.StartsWith("ready:"))
            {
                pageReady = true;
                string last = msg.Substring(6);
                SendJournal();
                LibDefaults();
                HidSendList();
                if (pendingOpen != null) { string p = pendingOpen; pendingOpen = null; OpenPath(p); }
                else if (last.Length > 0) { try { if (Directory.Exists(last)) LoadFolder(last, null); } catch { } }
                return;
            }
            if (msg.StartsWith("theme:bar:")) { ThemeBar(msg.Substring(10)); return; }
            if (msg == "chrome:glass") { Diag("page asked for glass chrome"); SetGlassChrome(true); return; }
            if (msg == "chrome:native") { SetGlassChrome(false); return; }
            if (msg == "win:barok") { barConfirmed = true; Diag("page bar confirmed"); return; }
            if (msg == "win:drag") { DragWindow(); return; }
            if (msg == "win:min") { try { WindowState = FormWindowState.Minimized; } catch { } return; }
            if (msg == "win:max") { try { WindowState = WindowState == FormWindowState.Maximized ? FormWindowState.Normal : FormWindowState.Maximized; } catch { } return; }
            if (msg == "win:close") { try { Close(); } catch { } return; }
            if (msg == "cfg:load") { CfgLoad(); return; }
            if (msg.StartsWith("hidattr:add:")) { HidAttrAdd(msg.Substring(11)); return; }
            if (msg.StartsWith("hidattr:del:")) { HidAttrDel(msg.Substring(11)); return; }
            if (msg == "hidattr:clear") { HidAttrClear(); return; }
            if (msg.StartsWith("cfg:save:")) { CfgSave(msg.Substring(9)); return; }
            if (msg.StartsWith("del:")) { DeleteToBin(msg.Substring(4)); return; }
            if (msg.StartsWith("conv:saveas_go:")) { ConvSaveAsGo(msg.Substring(15)); return; }
            if (msg.StartsWith("conv:one:")) { ConvOne(msg.Substring(9)); return; }
            if (msg.StartsWith("conv:saveas:")) { ConvSaveAs(msg.Substring(12)); return; }
            if (msg.StartsWith("cv:b:")) { ChunkBegin(cvUps, msg.Substring(5)); return; }
            if (msg.StartsWith("cv:c:")) { ChunkAppend(cvUps, msg.Substring(5)); return; }
            if (msg.StartsWith("cv:e:")) { string cid = msg.Substring(5); Task.Run(() => { string h = ChunkEnd(cvUps, cid); if (h != null) ConvWebp(cid + "|" + h); }); return; }
            if (msg.StartsWith("conv:wbytes:")) { ConvWebp(msg.Substring(12)); return; }
            if (msg == "conv:pickdir") { PickConvDir(); return; }
            if (msg.StartsWith("save:to:")) { SaveTo(msg.Substring(8)); return; }
            if (msg.StartsWith("ed:b:")) { EdBegin(msg.Substring(5)); return; }
            if (msg.StartsWith("ed:c:")) { EdChunk(msg.Substring(5)); return; }
            if (msg.StartsWith("ed:e:")) { string a2 = msg.Substring(5); Task.Run(() => EdEnd(a2)); return; }
            if (msg.StartsWith("ed:save:")) { string a = msg.Substring(8); Task.Run(() => EdSave(a)); return; }
            if (msg.StartsWith("file:rename:")) { FileRename(msg.Substring(12)); return; }
            if (msg.StartsWith("wall:")) { SetWallpaper(msg.Substring(5)); return; }
            if (msg.StartsWith("clip:text:")) { ClipText(msg.Substring(10)); return; }
            if (msg.StartsWith("clip:img:")) { ClipImage(msg.Substring(9)); return; }
            if (msg.StartsWith("clip:b64:")) { ClipB64(msg.Substring(9)); return; }
            if (msg == "clip:paste") { ClipPaste(); return; }
            if (msg == "lib:cache") { LibSendCache(); return; }
            if (msg.StartsWith("lib:scan:")) { LibScan(msg.Substring(9).Split(new[] { '\n' }, StringSplitOptions.RemoveEmptyEntries).ToList()); return; }
            if (msg == "lib:add") { PickLibFolder(); return; }
            if (msg.StartsWith("explorer:")) { ShowInExplorer(msg.Substring(9)); return; }
            if (msg.StartsWith("openpath:")) { OpenPath(msg.Substring(9)); return; }
            if (msg.StartsWith("share:")) { ShareFile(msg.Substring(6)); return; }
            if (msg == "faces:load") { FacesLoad(); return; }
            if (msg.StartsWith("faces:save:")) { FacesSave(msg.Substring(11)); return; }
            if (msg.StartsWith("jsave:")) { SaveJournal(msg.Substring(6)); return; }
            if (msg == "pick:imgs") { PickImages(); return; }
            if (msg.StartsWith("sp:b:")) { ChunkBegin(spUps, msg.Substring(5)); return; }
            if (msg.StartsWith("sp:c:")) { ChunkAppend(spUps, msg.Substring(5)); return; }
            if (msg.StartsWith("sp:e:")) { string sid = msg.Substring(5); string h = ChunkEnd(spUps, sid); if (h != null) SavePng(h); return; }
            if (msg.StartsWith("savepng:")) { SavePng(msg.Substring(8)); return; }
            if (msg == "pick:folder") { PickFolder(); return; }
            if (msg == "pick:file") { PickFile(); return; }
            if (msg == "fs:1") { SetFullscreen(true); return; }
            if (msg == "fs:0") { SetFullscreen(false); return; }
            if (msg.StartsWith("caption:"))
            {
                string[] p = msg.Substring(8).Split(',');
                if (p.Length == 3) ApplyCaption(Math.Max(0, Math.Min(255, int.Parse(p[0]))), Math.Max(0, Math.Min(255, int.Parse(p[1]))), Math.Max(0, Math.Min(255, int.Parse(p[2]))));
            }
        }
    }
}
