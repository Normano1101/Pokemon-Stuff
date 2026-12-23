# TODO: Pi 3 picture frame

Checklist version of [PLAN.md](PLAN.md). Tick as you go.

## 0. Decide
- [ ] Screen model and resolution (D1)
- [ ] Speaker choice (D2)
- [ ] Night schedule hours, or always on (D11)
- [ ] Tap-to-start vs autoplay; should the walk auto-start? (D12)

## 1. Fit the panel
- [ ] `PHOTO_AREA` matches the panel's aspect ratio
- [ ] Poses and `LOOP` fully on screen
- [ ] Shot at panel resolution: no black bars

## 2. Kiosk-proof page
- [ ] Cursor hidden
- [ ] Pinch-zoom, long-press menu and text selection blocked
- [ ] Checked with touch emulation

## 3. Fast start, low memory
- [ ] Scene shows before songs load
- [ ] Songs stream (HTML5 audio), one at a time
- [ ] Tap-to-skip and auto-advance still work
- [ ] Pi-sim: first frame < 2 s, music < 1 s after tap

## 4. Cheap rendering
- [ ] Static tiles baked into one background
- [ ] FPS capped at 30
- [ ] Pixel-diff matches the old look
- [ ] Pi-sim: ≥ 28 fps over 60 s

## 5. Pi scripts
- [ ] `pi/setup.sh`
- [ ] `pi/frame-server.service`
- [ ] `pi/frame-kiosk.service`
- [ ] `pi/deploy.sh` (+ `--dry-run`)
- [ ] `bash -n` / `shellcheck` clean

## 6. First boot
- [ ] OS flashed, SSH + Wi-Fi on
- [ ] `setup.sh` run, `deploy.sh` run
- [ ] Boots straight to the display (3 reboots)
- [ ] Tap → music from the speaker

## 7. Soak test (12 h)
- [ ] No crashes or restarts
- [ ] Memory flat, temperature OK

## 8. Night schedule (if wanted)
- [ ] Cron off/on works
- [ ] Tap works after wake

## 9. Harden
- [ ] Overlay FS on
- [ ] Plug-pull test 3× passes
- [ ] `pi/README.md` explains how to update

## 10. Docs
- [ ] README.md updated (see end of PLAN.md)
- [ ] AGENTS.md updated (see end of PLAN.md)
