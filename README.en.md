![Oncilla Offline Studio — Oncilla Digital Archive, illustrative cover](docs/brand/cover.jpg)

# Oncilla Offline Studio 1.1

**Fifteen real local-first tools in one collection.** No account or automatic external data transfer. Choose the Node-powered edition or the standalone HTML edition. [Русский](README.md)

**[Download the ready-to-run bundle →](https://github.com/Oncillaa/oncilla-offline-studio/releases)**

| Release asset | How to start |
|---|---|
| `oncilla-portable-studio-1.1.0.zip` | 15 standalone HTML editors. Extract and open **Start.html** in a current desktop Chromium-based browser. No Node required. |
| `oncilla-offline-studio-1.1.0-extended.zip` | Searchable 15-tool local launcher with a loopback server; Node.js 20+ required. |
| `oncilla-developer-source-1.1.0.zip` | Complete project sources, docs and reproducible builders. |

Portable NoteWeave and ScheduleForge retain projects in tab memory only. Save JSON before reloading or closing the page. The hosted and Node-powered editions retain the respective app's usual local browser storage behavior.

[Open all apps online](https://oncillaa.github.io/apps/) · [Real screenshots of all 15](docs/collection.jpg)

![Portable Studio — fifteen no-Node HTML tools](docs/portable-desktop.jpg)

### Node-powered suite

![Oncilla Offline Studio 1.1 — fifteen-app launcher](docs/extended-desktop.jpg)

## Start the Node-powered release

1. Extract the entire ZIP into a folder.
2. On Windows, double-click **Start.cmd**. On macOS, Linux, or Windows PowerShell, open a terminal in the extracted folder and run:
   ```sh
   node server.mjs --open
   ```
3. If a browser does not open, visit **http://127.0.0.1:4317/**. Keep the terminal open. Stop the local server with `Ctrl+C`.

If the port is occupied, use `node server.mjs --port=4318 --open`. Browser storage is specific to the address and port; using a different one may show a fresh workspace. This suite is bound to the local computer. A separate device cannot reach another computer through its own loopback address.

The base release includes ClipForge Studio (subtitles), SpriteWorkbench (spritesheets), PatchDeck (diff review), SchemaCanvas (SQLite diagrams), RowScope (CSV inspection), and ScheduleForge (alternating-week timetables). The full extended release adds AssetInspector, ColorForge, FormForge Studio, JsonVista, Workflow Sketch, NoteWeave, FrameProof, CardPress and TileForge. The searchable catalog adapts to the selected apps. The server exposes static app files only and never receives your working files. The modules share a browser origin, so add only trusted apps if you extend this project.

## Build and verify

Place the six source checkouts in the same parent directory as this builder; the required folder names are the slugs declared in `catalog.mjs`. Run `npm run build` and `npm test`. The output is an extracted release, a ZIP, and its SHA-256 file under `dist/`. Package creation uses only files in the exact source allowlists. Move a previous release out of `dist/` before rebuilding.

Optional browser smoke test, from the builder folder:
```sh
python -m pip install playwright
python -m playwright install chromium
python test/browser-smoke.py # base build
python test/browser-smoke.py --extended # extended build
```

The smoke test checks the actual extracted archive, opens every selected app in Chromium, checks per-app worker scopes and static cache isolation, rejects unexpected requests, and checks search and 320/360/390px launcher views. The Windows batch launcher, physical Android devices, and Safari were not tested. Mobile layout was checked by Chromium viewport emulation. The local server intentionally cannot be reached from another device.

[MIT](LICENSE)

### Optional extra applications

The example selects all nine extra apps. Copy `extra-apps.example.json` to `extra-apps.json`, optionally adjust the app IDs from the fixed `catalog.extras.mjs` registry, and run `node build.mjs --extras`. The output is a separate extended archive; the six-app release is unchanged. This config only selects known IDs, and cannot specify or override source paths.
