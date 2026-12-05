# Gebalis Image Viewer

A fast, bilingual (Arabic and English) photo viewer for Windows 10/11 (64-bit) that handles large folders. Version 1.0.10, built by Gebalis Dev.

![Glass theme tour](docs/video/02-glass.gif)

## Download

Get the installer from the [v1.0.10 release](../../releases/tag/v1.0.10): `GebalisImageViewer-Setup-1.0.10.exe` (8,534,849 bytes, MD5 `5b316d7976ab63e6b6ffb70acb81dcaf`).

- Windows 10 or 11, 64-bit only. The installer refuses 32-bit Windows.
- Needs the Microsoft Edge WebView2 Evergreen Runtime. It is built into Windows 11. On Windows 10 the installer's finish page links to the download.
- The installer is not code-signed. Windows SmartScreen will warn on first run; choose "More info", then "Run anyway" if you trust the build.
- No account, no network calls, no telemetry. Everything stays on your machine.

## Features

- **Library**: add folders or whole drives; the app indexes them in the background. All photos, Recent, Favorites and Hidden sections, with search, sort and a type filter. Rescan any time; the index is cached.
- **Folder views**: an angled Carousel, or large Glass cards.
- **Viewer**: fit to window or 100%, zoom and pan, rotate, next/previous, slideshow with adjustable speed, full screen.
- **Two themes**: Dark, and Glass (a frosted interface over a blurred copy of the current photo).
- **Favorites**, with an optional password lock.
- **Hidden**: a separate section behind its own password. The file is also marked hidden in Windows.
- **People**: groups photos by face, on your machine, nothing is uploaded.
- **Journal**: multi-page photo pages you can arrange, rename and export as PNG.
- **Editor**: crop and rotate, adjust, filters, text, resize, undo and redo. Edits are always saved as a new file; the original is never overwritten.
- **Format conversion**: JPG, PNG, BMP, TIFF, GIF or WebP, one file or a batch.
- **Windows integration**: "Open with" and default-app registration, drag and drop.
- **Languages**: Arabic (full right-to-left layout) and English.

Formats: JPG, JPEG, PNG, APNG, GIF, WebP, BMP, TIFF, ICO. HEIC, HEIF, AVIF and JXR open through the Windows codecs, so they need the matching codec installed. JXL needs its Store extension.

![Library](docs/screenshots/01-library.png)
![Viewer](docs/screenshots/02-viewer.png)
![Glass theme](docs/screenshots/03-glass-library.png)
![Glass cards](docs/screenshots/04-glass-cards.png)
![Favorites](docs/screenshots/06-favorites.png)
![Hidden](docs/screenshots/07-hidden.png)
![People](docs/screenshots/08-people.png)
![Editor](docs/screenshots/09-editor.png)
![Settings](docs/screenshots/05-settings.png)

Short clips are in [docs/video](docs/video).

## Build from source

Needs the .NET SDK 6 or newer and NSIS 3 on Windows. Run `build.bat`; see [BUILD.md](BUILD.md). `build.bat` has not been run on a clean Windows machine yet, so a first build may hit a path problem in the staging step.

## What this is not

- Windows only (10/11, 64-bit). There are no macOS, Linux or 32-bit builds.
- The screenshots and videos are renders of the app's own UI in headless Chrome, not captures of a Windows desktop. They show no native title bar, and the font differs from Segoe UI.
- The photos in the screenshots are generated demo images, not real photos.
- The installer is not code-signed.

## License

MIT. See [LICENSE](LICENSE).
