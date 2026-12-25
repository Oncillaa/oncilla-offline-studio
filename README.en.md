# Oncilla Offline Studio

**One local launcher for six or eleven browser tools.** No account, external request, or npm package installation. **Node.js 20+** is required. [Русский](README.md)

**[Download the ready-to-run bundle →](https://github.com/Oncillaa/oncilla-offline-studio/releases)**

![Oncilla Offline Studio launcher](docs/desktop.png)

The extended ZIP adds JsonVista, ColorForge, FormForge Studio, Workflow Sketch and AssetInspector.

![Extended eleven-app launcher](docs/extended-desktop.png)

Choose the base ZIP or the `-extended` ZIP in Releases.

## Start the release

1. Extract the entire ZIP into a folder.
2. On Windows, double-click **Start.cmd**. On macOS, Linux, or Windows PowerShell, open a terminal in the extracted folder and run:
   ```sh
   node server.mjs --open
   ```
3. If a browser does not open, visit **http://127.0.0.1:4317/**. Keep the terminal open. Stop the local server with `Ctrl+C`.

If the port is occupied, use `node server.mjs --port=4318 --open`. Browser storage is specific to the address and port; using a different one may show a fresh workspace. This suite is bound to the local computer. A separate device cannot reach another computer through its own loopback address.

The release includes ClipForge Studio (subtitles), SpriteWorkbench (spritesheets), PatchDeck (diff review), SchemaCanvas (SQLite diagrams), RowScope (CSV inspection), and ScheduleForge (alternating-week timetables). The server exposes static app files only and never receives your working files. The modules share a browser origin, so add only trusted apps if you extend this project.

## Build and verify

Place the six source checkouts in the same parent directory as this builder; the required folder names are the slugs declared in `catalog.mjs`. Run `npm run build` and `npm test`. The output is an extracted release, a ZIP, and its SHA-256 file under `dist/`. Package creation uses only files in the exact source allowlists. Move a previous release out of `dist/` before rebuilding.

Optional browser smoke test, from the builder folder:
```sh
python -m pip install playwright
python -m playwright install chromium
python test/browser-smoke.py
```

The smoke test checks the actual extracted archive, opens all six apps in Chromium, rejects unexpected requests, and checks a 390px launcher view. The Windows batch launcher was not run on a physical Windows machine.

[MIT](LICENSE)

### Optional extra applications

Copy `extra-apps.example.json` to `extra-apps.json`, select app IDs from the fixed `catalog.extras.mjs` registry, and run `node build.mjs --extras`. The output is a separate extended archive; the six-app release is unchanged. This config only selects known IDs, and cannot specify or override source paths.
