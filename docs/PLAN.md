# Plan: Stroll mode

Uses the recommendations in [DECISIONS.md](DECISIONS.md) unless you say otherwise. Every step leaves `/` and `?game` working.

**Standard checks**
- **Build:** `npx vite build --outDir <scratch folder outside the repo>`, never `dist/`. No errors.
- **Shot:** run `npx vite --port 5199`, then headless Chrome (puppeteer-core in a scratch folder) at 960×720. **No** `--autoplay-policy` flag, so the real autoplay rules apply. Screenshot, plus a dump of `window.game.scene.getScene('Stroll')` state and console errors.
- **Regression:** Shot of `/` (before and after first tap) and `?game`. Pixel-match against baseline screenshots taken in step 0.

| # | Step | Files | Done when | Verify |
|---|---|---|---|---|
| 0 | **Baselines.** Answer the ⚠️ rows in DECISIONS, and save screenshots of `/` and `?game` | — | Answers recorded, baseline PNGs in a scratch folder | — |
| 1 | **Config.** Add the `STROLL` object, `EXTRA_SPRITES` (Gengar) and `STROLL.songTitles`. No behaviour change | `src/game/photoConfig.js` | Settings exist with a comment each | Build + Regression (identical) |
| 2 | **Mode switch + empty scene.** `?stroll` → canvas 640×480, scenes `[Stroll]`, grass `backgroundColor`. `Stroll` draws the garden via new `garden.js` helpers | `src/game/main.js`, `src/game/scenes/Stroll.js` (new), `src/game/garden.js` (new) | `?stroll` shows the garden with no loading screen. `/` and `?game` unchanged | Shot of `?stroll` at 300 ms after load (garden visible) + Regression |
| 3 | **Lane walk.** All 9 sprites, in `STROLL.order`, walk left → right on `laneRow` facing right, evenly spaced by `laneGap`, wrapping per sprite | `Stroll.js`, `garden.js` (walk anims) | Continuous line with the order kept and no gaps or overlap at the wrap | Two Shots 1 s apart: every x increases by ≈ `laneSpeed·32` px (or wrapped). State dump shows 9 sprites in order |
| 4 | **Picker UI.** Top strip: ◀ title ▶ and Play. ◀ ▶ cycle `songTitles`. Touch targets ≥ 44 px | `Stroll.js` | Looks right, cycling works | Shot. Click ▶ twice → `songIndex === 2`, title text matches |
| 5 | **Lazy song + Play.** Load the selected song in the background on open and on ◀/▶. Play → plays (shows "…" if still loading). Button flips to Stop | `Stroll.js` | Music plays after the Play click with real autoplay rules. Nothing else blocks the first frame | Click Play → within 3 s `song.isPlaying === true`. No autoplay warnings in the console. Network log shows songs weren't fetched before `create` |
| 6 | **Play: Pokémon settle.** Pokémon walk to evenly spaced lane slots, face up, idle-bob (D1) | `Stroll.js` | All 6/7 Pokémon on screen, idle, not overlapping | Shot 3 s after Play. State: every Pokémon `state === 'idle'` with x inside 0–640 |
| 7 | **Play: couple to the loop.** Norman and Mariah tween from the lane to the loop, then walk clockwise at `loopSpeed`, `coupleGap` apart (D7) | `Stroll.js` | Both on the loop rectangle, moving clockwise | Shots at +1 s and +4 s. Positions lie on the `STROLL.loop` edges |
| 8 | **Corner spins.** At each corner both do the facing cycle over `spinMs`, then continue | `Stroll.js` | 4 spins per lap, spacing kept after each | Sample state every 100 ms for one lap: count `spinning` events = 4, and a Shot mid-spin |
| 9 | **Stop + live song switch.** Stop → music off, couple idles on the loop. ◀ ▶ while playing switch songs. Songs auto-advance on `complete` | `Stroll.js` | Behaves as in D10/D11 | Click Stop → `song` null/stopped, couple `idle`. Click ▶ while playing → new `songIndex` playing. Force `complete` → advances |
| 10 | **Fullscreen + wake lock on Play** (D15), final polish | `Stroll.js` | Same behaviour as Photo | Desktop Chrome manual check (headless can't show fullscreen) |
| 11 | **Final regression + docs** | see below | All checks pass, docs updated | Build + Regression + full Stroll run with no console errors |

## Doc changes needed (README.md / AGENTS.md, not edited yet)

**README.md**
- "What it does": a new row for `?stroll` (lane walk, picker, Play → couple loop with corner spins).
- "Changing things": a `STROLL` settings bullet (order, lane row and speed, loop, spin time, short song titles, Pokémon behaviour) and `EXTRA_SPRITES`.
- "Where things are": add `src/game/scenes/Stroll.js`, `src/game/garden.js` and `docs/`.

**AGENTS.md**
- "What this is": three modes (display, stroll, legacy), plus how `main.js` picks one.
- Code map: rows for `Stroll.js` (states lane → playing → stopped, corner-spin logic, lazy audio) and `garden.js`.
- Verification: the Stroll state fields to check and the "no `--autoplay-policy` flag" rule.
- Conventions: Stroll settings live in `STROLL` / `EXTRA_SPRITES`. `Photo.js` doesn't use `garden.js` (yet). Songs are never preloaded in Stroll.
- Mention `docs/` and `docs/pi-frame/`.
