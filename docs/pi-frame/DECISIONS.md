# Decisions

Open questions and tradeoffs for the Pi 3 frame. **Rec** = recommendation. ⚠️ = needs your answer before coding.

## Hardware ⚠️

| # | Question | Options | Rec |
|---|---|---|---|
| D1 | Which screen? | Official 7" DSI (800×480) · HDMI panel (e.g. 1024×600, 1280×800) · other | Decides `PHOTO_AREA`. Rec: tell me the exact panel. If it's the official 7", use an 800×480 view at 1:1 pixels (sharpest, no black bars) |
| D2 | Where does sound come out? | 3.5 mm jack → small powered speaker · HDMI audio · USB/Bluetooth speaker | The official 7" has no speakers. Rec: 3.5 mm + USB-powered speaker (simplest, no pairing) |
| D3 | Pi model really a Pi 3 (B or B+)? | 3B (1 GB) · 3B+ · Zero 2 W | Plan targets 3B. Rec: use the 64-bit Lite OS image if Chromium is too slow in testing |

## Software

| # | Topic | Tradeoff | Rec |
|---|---|---|---|
| D4 | Renderer: CANVAS vs WebGL | WebGL is faster on most machines, but the tileset (256×16064) exceeds the VideoCore IV 2048 texture limit and Pi 3 WebGL in Chromium is flaky. CANVAS is software-ish but predictable | Keep **CANVAS**, and make it cheap: bake the 3 static tile layers into one background image, cap at **30 fps**. Revisit WebGL only if 30 fps isn't met |
| D5 | Audio loading | Web Audio decodes all songs up front: ~155 MB RAM and many seconds of decoding on a Pi 3 before anything shows. HTML5 audio streams, but gapless looping is slightly worse | **HTML5 audio** (stream), loading one song at a time. Show the scene first |
| D6 | Kiosk browser | Chromium (preinstalled, Wake Lock, kiosk flags) · Firefox (heavier on Pi) · WPE/cog (light, fiddly setup) | **Chromium** with `--kiosk --noerrdialogs --disable-pinch --overscroll-history-navigation=0 --check-for-update-interval=31536000` |
| D7 | Desktop session | Recent Raspberry Pi OS uses Wayland (labwc); older or Lite setups use X11. The autostart and screen-blank commands differ | Fresh **Raspberry Pi OS (Bookworm) Desktop**, use whatever compositor it ships, script for it. Confirm on the device in step 6 |
| D8 | Autostart method | Desktop autostart entry (simple) vs systemd user service (auto-restart on crash) | **systemd user service** for Chromium with `Restart=always`, plus a systemd service for the web server |
| D9 | Local web server | `python3 -m http.server` (built in) · nginx (more setup) · `file://` (breaks asset loading) | **python3 http.server** bound to `127.0.0.1`, run by systemd. Enough for one local client |
| D10 | Screen sleep | Wake Lock alone doesn't stop OS-level blanking. Raspberry Pi OS can disable blanking (raspi-config) | Turn blanking **off** in raspi-config, and keep Wake Lock as a backup |
| D11 ⚠️ | Night schedule | Always-on burns the backlight and wakes people up · a schedule (e.g. off 23:00–07:00) needs a cron job and a display-power command for the compositor | Rec: **off overnight** via cron. Tell me the hours, or say "always on" |
| D12 ⚠️ | Autoplay at boot | Keep tap-to-start (the "turn it on" moment, and silent after a power blip) · auto-start music with `--autoplay-policy=no-user-gesture-required` | Rec: **keep tap-to-start**, and start the walk automatically so the frame isn't static. Your call, it's the gift's feel |
| D13 | Mouse cursor | Shows on screen in kiosk mode | Hide it with CSS `cursor: none` on the page (works on any compositor) |
| D14 | Touch gestures | Pinch-zoom, long-press menu, pull-to-refresh | CSS `touch-action: none` + `user-select: none` and kiosk flags. Block `contextmenu` |
| D15 | Where to build for deploy | `dist/` is committed, so building into it rewrites tracked files · a separate folder outside the repo | Build into **`../frame-build/`** (outside the repo) for deploys. Leave `dist/` as is unless you say otherwise |
| D16 | Updating the frame | Re-image the SD card · `rsync` over SSH · git pull on the Pi | **`rsync` over SSH** from a `pi/deploy.sh`. Needs the Pi on Wi-Fi with SSH enabled |
| D17 | SD card corruption on power loss | Read-only overlay filesystem (safe to pull the plug, but updates need it toggled off) · normal filesystem | Turn on **overlay FS last**, once everything works. The deploy script reminds you to turn it off first |
| D18 | Legacy `?game` mode | Keep (no Pi cost unless opened) · remove | **Keep**, untouched |
| D19 | `S` key PNG export | No keyboard on the frame | Keep, harmless |
