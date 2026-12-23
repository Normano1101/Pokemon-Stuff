# AGENTS.md

Guidance for coding agents working in this repo. Human-facing docs are in [README.md](README.md).

## What this is

A personal gift: a Phaser 4 + Vite web page meant to run on a tablet or phone inside a picture frame. By default it shows Norman and Mariah (the owner and his partner) in a flower garden with six Pokémon and a song bar on top (`< ▶ || >`). ▶ starts the music and **only Norman and Mariah** walk clockwise around the tree in the middle. The Pokémon stay on their spots. Anyone standing still (all Pokémon, and the couple before Play or when paused) plays the idle step-in-place animation. Keep that experience working above all else.

There are three modes, chosen from the URL in `src/game/mode.js`:

- **Display (default):** canvas is `PHOTO_AREA` size (640×480), and the only scene is `Photo`. `Scale.FIT` stretches it to the window.
- **Picture frame (`?frame`):** the same `Photo` scene on a 512×300 canvas (`FRAME_AREA`), shown at exactly 2× on the Raspberry Pi 4's 1024×600 touchscreen. Everything that differs is behind `wantsFrame`: flat map layers, streamed songs, touch styles.
- **Legacy game (`?game` in the URL):** 1024×768 canvas, scenes `Preloader → MainMenu → Game`. This is the original Mimikyu and Dragonite patrol with a song player. Leave it working, but it's secondary.

## Commands

```bash
npm install
npm run dev       # Vite dev server, port 5173 (vite.config.js)
npm run build     # production build into dist/
npm run preview   # serve dist/
pi/frame.sh build # Raspberry Pi build into ~/frame-build (no source maps: they run out of memory on the 1 GB Pi)
```

There are no tests or linter. To verify a change, run `npm run build`, then load the page and look at it. Headless Chrome works for screenshots (`/Applications/Google Chrome.app` exists on the owner's machine). Click the song bar's buttons to test (in canvas pixels, the bar is at y 8–52 and the buttons start at x 396, 46 px apart: `<`, `▶`, `||`, `>`, `↺`). The scene can be inspected with `window.game.scene.getScene('Photo')`, which exposes `walking`, `paused`, `joined`, `song`, `songIndex`, `distance`, `songLabel` and `chars`.

When you build to check for errors, pass `--outDir` pointing somewhere outside the repo.

## Code map

| File | Role |
|---|---|
| `src/game/photoConfig.js` | Every user-tunable setting: sprites and poses, walk loop, parade order, speed, songs, hint and caption, visible map area, PNG export scale. Prefer adding settings here over hard-coding them in scenes. |
| `src/game/scenes/Photo.js` | The display scene. `createSongBar()` draws the bar; `play()` / `pause()` / `selectSong()` drive music and walking. The first `play()` runs `gatherIntoLoop()` (pose → nearest loop spot), then per-frame `update()` moves only `PARADE_ORDER` along `pointOnLoop()`. When the pair's centre (`groupCentre()`) crosses the middle of a side in `SPIN_STOPS`, it snaps there and `spinAll()` turns each walker clockwise from its walking direction (4 facings, `SPIN_STEP_MS` each). `spinId` cancels a spin on pause or restart. `restart()` (↺) stops the song and sets `returning` so `update()` walks the pair back to `homeDistance` the short way round at `RETURN_SPEED` (facing backwards via `OPPOSITE` when going anticlockwise). `finishReturn()` then resets `joined` so the next Play behaves like the first. If the pose is at a stop (`startsAtStop`), the first Play spins before walking. Pokémon are never moved after `create`. Also fullscreen, Wake Lock and S-key PNG export (`savePhoto`). |
| `src/game/mode.js` | Reads `?frame` / `?game`. Exports `wantsFrame`, `wantsGame` and `VIEW_AREA` (the visible map area for the current mode). |
| `src/game/StreamedSong.js` | Frame only. One `<audio>` element with the parts of a Phaser sound that `Photo.js` uses. Phaser's Web Audio unpacks all songs (~160 MB), and its HTML5 player locks on touchscreens until the first tap. |
| `pi/` | Raspberry Pi kiosk: `frame.sh` (build, install, enable, disable, uninstall, status) and `session/` (labwc session, systemd user services, nginx, Chromium flags, speaker choice). See `pi/README.md`. |
| `src/game/scenes/Game.js` | Legacy game. Note that `startDance` relies on `tweens.timeline`, which Phaser 4 doesn't have, so that branch just logs a warning. |
| `src/game/main.js` | Phaser config. Uses `type: CANVAS` on purpose (the full tileset exceeds WebGL texture limits on some browsers) and `pixelArt: true`. |
| `index.html` | Page shell with full-window black background and no scrollbars. |
| `tools/make_waves.py` | Bakes `public/assets/tiles/WAVES.png` (8 animated frames per pond tile in `WAVE_TILES`) from Essentials' `Sea without shore` autotile, keeping only its wave lines and only on water pixels. `Photo.addWaves()` lays one animated sprite over each such tile, right after the ground layer. Rerun it if `WAVE_TILES` changes (same order). |
| `tools/make_sprite_sheet.py` | Converts a large AI-drawn 4×4 sheet into a small pixel sheet (Pillow). Reproduces the current sprites exactly: `originals/New_Norman.jpeg … NORMAN.png --pixel 5.25` and `originals/New_Mariah.png … MARIAH.png --pixel 5.25 --bg auto` (her backdrop is textured grey). The older `Gemini *.png` sheets need `--fix-watermark`. |

## Conventions and facts you'll need

- **Tiles are 32 px.** The map `wedding.tmj` is 32×32 tiles (1024×1024), tileset name `Pokeomon`, layers `Tile Layer 1/2/3`. Scenes draw the layers **in the file's order** (`map.layers`), which is what Tiled shows: currently Layer 1 (grass), Layer 3 (flowers), Layer 2 (trees on top). To put something over something else, reorder the layers in Tiled. Don't hard-code an order in code. The garden's inner open area is cols 12–19, rows 11–16, with a round tree in the middle (`CENTRE_TREE` in `photoConfig.js`, drawn in code as one depth-sorted picture centred at x 512, trunk at y 480; the old flower pots were removed from the map). The lakes on the side lawns and along the top are pond tiles 694–712 in Layer 1, animated by `addWaves()`; the lawn is grass tiles 2–6. The walk loop is the edge of that area (cols 12–19, rows 11–16). The Pokémon stand inside it in a U-shape under the tree (cols 14–17, rows 14–15), so they're never on the path.
- **Character positions are feet positions.** Sprites use origin `(0.5, 1)`, x = `tileX*32 + 16`, y = `tileY*32 + 32`. Depth is `10 + y`, so lower on screen draws in front.
- **Sprite sheets are 4×4 Pokémon Essentials layout**, with rows down, left, right, up. Frame 0 faces the camera.
  - Pokémon followers: 64×64 frames, copied from `PokemonStuff/Graphics/Characters/Followers/`.
  - `NORMAN.png` is 34×44 (Norman in a suit) and `MARIAH.png` is 33×43 (Mariah in a wedding dress). Both are made with `--pixel 5.25` from `originals/New_Norman.jpeg` / `originals/New_Mariah.png`, about Lucario's height like trainers in the main games. Their frame sizes in `photoConfig.js` must match the PNGs.
  - `UMBREON.png` is the regular colouring. `UMBREON_SHINY.png` (blue rings) is a spare.
- **Keep pixel art crisp.** Display sprites at integer scale (`scale: 1`) and leave `pixelArt: true` on.
- **Assets the page loads must be in `public/assets/`.** `PokemonStuff/` is a source library and isn't served in builds. `dist/` is regenerated on every build, so never keep originals only in `dist/`.
- **`Photo.js` draws the map two ways.** The normal display uses tile layers, and the frame uses `addFlatLayers()`. A change to the map drawing has to work in both.
- **Audio only starts after a user gesture.** Keep music behind the first tap.
- **Users of this repo are not professional developers.** Keep code readable, comment the "why", and put knobs in `photoConfig.js` with a short comment each.

## Repo quirks (don't "fix" without asking)

- `.gitignore` leaves out `node_modules/`, `dist/` and `.DS_Store`, but a few such files were committed before it existed. Don't remove them from git, or rewrite history, unless the owner asks.
- `RPGRubyStuff/pokemon-essentials` and `template-vite` are gitlinks (embedded repos) with no `.gitmodules`. They're empty checkouts, so leave them alone.
- `PokemonStuff/Graphics/` is a large copy of Pokémon Essentials graphics. Don't bulk-modify it.
- The older drawings `originals/Gemini *.png` carry a Gemini watermark in the bottom-right frame, which `--fix-watermark` swaps out. The `New_*` drawings in use now don't have one.

## Content

These are the owner's and his partner's personal likenesses, plus fan-made Pokémon assets, for a private gift. Don't publish or upload the sprites, songs or built site anywhere unless the owner explicitly asks.
