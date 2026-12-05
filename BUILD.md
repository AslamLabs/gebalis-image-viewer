# Building Gebalis Image Viewer 1.0.10

The app has two halves:

- `host/` - a small C# WinForms shell (net462) that hosts Microsoft Edge WebView2 and does the Windows work: folder scanning, image decoding through WIC, thumbnails, file operations, Explorer integration.
- `app/` - the whole interface, plain HTML/CSS/JS. It is copied next to the exe and served to WebView2 from a virtual host (`https://gebalis.app/`), so the UI can be edited without rebuilding the exe.

## What you need

- Windows 10 or 11, 64-bit (the installer refuses 32-bit Windows).
- .NET SDK 6 or newer. The project targets `net462` and pulls the reference assemblies from NuGet, so the .NET Framework targeting pack does not have to be installed separately. Built and shipped with .NET SDK 8.0.4xx.
- NSIS 3.x (`makensis` on `PATH`) to build the installer.
- The WebView2 Evergreen Runtime on the machine that runs the app. Windows 11 has it; on Windows 10 the installer's finish page points at the download.

## Build

From the repository root, in a normal command prompt:

```
build.bat
```

That does the three steps below in order and leaves `setup\GebalisImageViewer-Setup.exe`.

Doing it by hand:

1. Build the host and stage it:

   ```
   dotnet build host\GebalisImageViewer.csproj -c Release -o pkg\GebalisImageViewer
   ```

   `pkg\GebalisImageViewer` now holds `GebalisImageViewer.exe`, the WebView2 DLLs and `runtimes\`.

2. Copy the interface next to it:

   ```
   xcopy /e /i /y app pkg\GebalisImageViewer\app
   ```

3. Compile the installer:

   ```
   makensis setup\GebalisImageViewer.nsi
   ```

   The script reads the staged folder through `!define SRC "..\pkg\GebalisImageViewer"`, relative to `setup\`, so run it from the repository root or from `setup\` with that path intact.

## Where things live

| Path | What it is |
| --- | --- |
| `host/GebalisImageViewer.csproj` | the host project, WebView2 package reference, exe icon |
| `host/Program.cs` | the whole shell: window, chrome, scanner, WIC decoding, thumbnails, file ops, editor save, Explorer/Open-with wiring |
| `host/app.manifest` | DPI awareness and Windows 10/11 compatibility declaration |
| `host/icon.ico` | icon embedded in the exe |
| `app/index.html`, `app/app.js`, `app/*.css` | the interface |
| `app/fonts/` | bundled fonts for the editor's text tool (Arabic and Latin, SIL OFL) |
| `app/faces/` | face-api.js and its models, used by the People view |
| `setup/GebalisImageViewer.nsi` | NSIS installer script (install, uninstall, Open-with registration, shortcuts, languages) |
| `setup/icon.ico` | installer and shortcut icon |

## Changing the version

Three places:

- `setup/GebalisImageViewer.nsi` - `APPVER` and `VIProductVersion`
- `host/GebalisImageViewer.csproj` - `<Version>`
- `host/Program.cs` - the `Build` constant, shown in the About tab, currently `b2026-12-04-15`

## Notes

- The interface folder is read from disk at run time. If you only change `app/`, step 1 can be skipped and step 2 re-run before making the installer; the exe does not need rebuilding.
- `app.js` contains a few demo blocks that only run when the page is opened with a `?demo` query string. They are development scaffolding for taking screenshots; they are inert in the shipped app.
- The installer writes settings to `%LOCALAPPDATA%\GebalisImageViewer`. The Hidden feature keeps its Windows hidden-attribute list in a separate file there (`hiddenattr.txt`) so a page rewrite cannot lose it.
