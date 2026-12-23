# Architecture

> **Goal assumed for these docs:** turn this into a Raspberry Pi 3 touchscreen picture frame that boots straight into the display. (The goal line in the request was still the template placeholder, so its example was used.)

## Today

### Modes (chosen in `src/game/main.js` from the URL)

| | Display (default) | Legacy game (`?game`) |
|---|---|---|
| Canvas | `PHOTO_AREA` size: 640×480 | 1024×768 |
| Scenes | `Photo` | `Preloader → MainMenu → Game` |
| What it shows | Couple + 6 Pokémon posed, then a walk loop after the first tap | Menu → Mimikyu & Dragonite patrol with a song player |
| Renderer | `CANVAS`, `pixelArt: true`, `Scale.FIT` + `CENTER_BOTH` | same |

### Display scene lifecycle (`src/game/scenes/Photo.js`)

| Phase | Trigger | What happens |
|---|---|---|
| `preload` | page load | Loads map, the 256×16064 tileset, 8 sprite sheets, **all 3 songs** (nothing renders until done) |
| `create` | load done | Builds 3 tile layers, places sprites at pose, Pokémon idle anims, tap hint |
| Posed | — | Static scene, hint pulses |
| First tap | `pointerup` | Fullscreen, Wake Lock, `playSong(0)`, `gatherIntoLoop()` (900 ms tween) |
| Walking | every frame | `update()` advances `distance`, `pointOnLoop()` places each sprite, sets depth and anim |
| Spin | every `SPIN_EVERY_LAPS` laps | `spinAll()` pauses walking ~1.6 s |
| Later taps | `pointerup` | Next song. Songs also auto-advance on `complete` |
| `S` key | keyboard | `savePhoto()` → 3840×2880 PNG download |

### Config flow

```
photoConfig.js ──► main.js   (PHOTO_AREA → canvas size)
               └─► Photo.js  (sprites, poses, LOOP, order, speed, songs, text, export)
```

`Game.js`, `MainMenu.js` and `Preloader.js` don't read `photoConfig.js`.

### Assets

| Path | Size | Notes |
|---|---|---|
| `public/assets/songs/*.mp3` | 17 MB (3 × ~2.5 min, 320 kbps) | Web Audio decodes all three on load, **~155 MB of RAM** |
| `public/assets/tiles/Outside.png` | 360 KB, 256×16064 | Taller than the Pi 3 GPU's max texture size (VideoCore IV is 2048), which is one reason the renderer is CANVAS |
| `public/assets/sprites/` | 2.3 MB | 9 sheets + `originals/` (full-size drawings, not loaded at runtime) |
| `public/assets/maps/wedding.tmj` | 36 KB | 32×32 tiles, 3 layers, all static |

### Build and dist

- `npm run build` → Vite bundles `src/` into `dist/assets/index-*.js` (~1.67 MB, mostly Phaser) and copies `public/` into `dist/`.
- `dist/` is **committed**, so any default build rewrites tracked files. Check builds with `--outDir` outside the repo.
- Assets load by relative URL (`assets/...`), so the build needs an HTTP server. Over `file://`, Chromium blocks the loader's XHR requests.

## What changes for the Pi 3 frame

| Area | Today | Needed |
|---|---|---|
| Hosting | Dev server or any static host | Local HTTP server on the Pi, serving at `http://localhost` (also gives the secure context Wake Lock needs) |
| Launch | Open a browser, tap | Pi boots → auto-login → Chromium kiosk → display. No browser UI, cursor or gestures |
| Screen fit | 4:3 (640×480) | Match the panel. The official 7" panel is 800×480, which is 5:3 |
| Startup | Waits for all 17 MB of songs to download and decode | Show the scene immediately and stream songs |
| CPU | 3 tile layers redrawn every frame at 60 fps | Bake static tiles into one image and cap at 30 fps |
| Screen sleep | Wake Lock (browser only) | Also turn off OS screen blanking. Optional night on/off schedule |
| Updates | Rebuild and host | Build on the Mac → `rsync` to the Pi |
| Robustness | — | Restart Chromium if it crashes. Optional read-only filesystem so pulling the plug is safe |
| New files | — | `pi/` folder: setup script, systemd units, kiosk launcher, deploy script |
