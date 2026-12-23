> **Done differently.** This was the early plan for a Pi 3. The frame was built for a Pi 4 with a 1024×600 screen. See [`pi/README.md`](../../pi/README.md) for how it works now.

# Plan: Raspberry Pi 3 picture frame

Assumes the recommendations in [DECISIONS.md](DECISIONS.md). Steps 1–5 are code done and checked on the Mac. Steps 6–9 need the Pi.

**Standard checks used below**
- **Build:** `npx vite build --outDir ../frame-build` (outside the repo, never `dist/`). Passes with no errors.
- **Shot:** headless Chrome (puppeteer-core in a scratch folder) at the panel's resolution. Screenshot before tap, tap, screenshot after 4 s. Check `window.game.scene.getScene('Photo')` state and the console for errors.
- **Pi-sim:** the same, with CDP `Emulation.setCPUThrottlingRate` at 6× to roughly mimic a Pi 3. Read `game.loop.actualFps`.

| # | Step | Files | Done when | Verify |
|---|---|---|---|---|
| 0 | Answer the ⚠️ questions in DECISIONS (screen, speaker, night hours, autoplay) | `docs/DECISIONS.md` | Each ⚠️ row has an answer | Read-through |
| 1 | **Fit the panel.** Set `PHOTO_AREA` to the panel's aspect ratio (800×480 for the official 7"), recheck poses and `LOOP` still fit, centre the garden | `src/game/photoConfig.js` | Fills the panel with no black bars, everyone fully on screen | Build + Shot at panel resolution, before and after tap |
| 2 | **Kiosk-proof page.** Hide the cursor, block touch gestures, long-press menu and text selection | `index.html` | No cursor, no zoom or menu on long-press | Shot (no visual change) + manual check in desktop Chrome with touch emulation |
| 3 | **Fast start, low memory.** Render the scene without waiting for songs, stream audio (HTML5 audio), load only the current song, and keep tap-to-skip and auto-advance working | `src/game/main.js` (audio config), `src/game/scenes/Photo.js` | First frame shows in under 2 s under Pi-sim. Music starts within ~1 s of the tap. Songs still advance | Pi-sim: time to first frame, `song.isPlaying` after tap, force `complete` → index advances, check JS heap |
| 4 | **Cheap rendering.** Bake the 3 static tile layers into one background (a pre-rendered PNG of `PHOTO_AREA` from a `tools/` script, or a RenderTexture at `create`), and cap at 30 fps | `src/game/scenes/Photo.js`, `src/game/main.js`, maybe `tools/bake_background.py` + `public/assets/maps/garden.png` | Looks the same as before. `actualFps` ≥ 28 under Pi-sim | Pixel-diff Shot before/after the bake (should match) + Pi-sim fps over 60 s of walking |
| 5 | **Pi scripts.** `pi/setup.sh` (installs, raspi-config blanking off, enables services), `pi/frame-server.service` (python http.server on 127.0.0.1:8080), `pi/frame-kiosk.service` (Chromium kiosk, `Restart=always`), `pi/deploy.sh` (build to `../frame-build` → `rsync` to `pi@frame.local:~/frame/`) | `pi/*` (new), `package.json` (optional `build:pi` / `deploy` scripts) | Scripts exist, are commented, and don't touch `dist/` | `bash -n` on every script, `shellcheck` if installed, a `deploy.sh --dry-run` that prints the rsync command |
| 6 | **First boot on the Pi.** Flash Raspberry Pi OS Desktop, enable SSH and Wi-Fi, run `setup.sh`, then `deploy.sh` | — (on the Pi) | After a reboot the display appears on its own, with no desktop flash or cursor | Reboot 3×, time power-on to picture. Tap → music from the speaker |
| 7 | **Soak test.** Leave it running with music for 12 h | — | No crash and no slowdown. Memory flat | `free -m` and `vcgencmd measure_temp` hourly over SSH, `journalctl --user -u frame-kiosk` shows no restarts |
| 8 | **Night schedule** (if D11 = yes). Cron turns the display off and on, and the tap still works after wake | `pi/setup.sh`, `pi/display-power.sh` (new) | Screen turns off and on at the set times | Set the cron a few minutes ahead and watch it happen |
| 9 | **Harden.** Turn on the overlay (read-only) FS. Document how to turn it off for updates | `pi/setup.sh`, `pi/README.md` (new) | Pulling the power mid-song 3× → it boots back fine every time | Plug-pull test |

## Doc changes needed after the code is done

**README.md**
- New section "Putting it on a Raspberry Pi" pointing to `pi/README.md`: what to buy (Pi 3, panel, speaker, SD card), setup, deploy and update.
- In "Running it", replace "GitHub Pages / Netlify" hosting with the local-Pi flow as the main path.
- "What it does" table: note whether the walk auto-starts (D12) and the night schedule (D11).
- "Changing things": new settings, e.g. an FPS cap and the background image.
- "Where things are": add `pi/`, `docs/`, and the baked background if one is added.

**AGENTS.md**
- "What this is": the main target is a Pi 3 kiosk on the panel from D1. Performance under Pi-sim is a requirement.
- Commands: `build:pi` / `deploy` scripts and the Pi-sim check (6× CPU throttle, fps ≥ 28).
- Code map: rows for `pi/*`, any `tools/bake_background.py`, the background asset, and audio streaming in `Photo.js`.
- Conventions: never `file://`; keep WebGL off unless the background is baked and re-tested; the tile map must be re-baked after editing `wedding.tmj`.
- Repo quirks: `../frame-build/` is the deploy build folder; `dist/` stays as it is.
