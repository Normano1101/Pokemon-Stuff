# Architecture: new "Stroll" mode

> The earlier Raspberry Pi frame docs moved to [`docs/pi-frame/`](pi-frame/).
> "Stroll" (`?stroll`) is a working name for the new mode. Rename it if you like.

## How it works now

| Mode | URL | Canvas | Scenes | Loading |
|---|---|---|---|---|
| Display | `/` | 640×480 (`PHOTO_AREA`) | `Photo` | `Photo.preload` loads map, tileset, 8 sprites **and all 3 songs (17 MB)**. Black screen until done |
| Legacy game | `?game` | 1024×768 | `Preloader → MainMenu → Game` | `Preloader` shows a progress bar (only the menu background), then `Game.preload` loads the rest |

- `main.js` reads the URL once and picks the canvas size and scene list. It imports `PHOTO_AREA` from `photoConfig.js`.
- `photoConfig.js` holds all display settings: `PEOPLE`, `POKEMON` (6, **no Gengar**), `LOOP`, `PARADE_ORDER`, `WALK_SPEED`, `SPIN_EVERY_LAPS`, `SONGS` (file names), `VOLUME`, `TAP_HINT`, `PHOTO_AREA`, `SCALE`, `CAPTION`, `FILENAME`.
- `Photo.js`: posed → first tap (fullscreen, wake lock, song 0, gather tween) → all 8 walk the loop → whole-group facing spin every lap. Later taps skip songs.
- Sprites: 4×4 sheets with rows down, left, right, up. Pokémon frames are 64×64, Norman 26×34, Mariah 26×35. Positions are feet positions (origin `0.5, 1`), and depth is `10 + y`.
- Assets load from `public/assets/` by relative URL. Build output goes to `dist/` (committed), so verification builds go elsewhere.

## What the new mode adds

### New scene, not a change to `Photo.js`

| Option | Pros | Cons |
|---|---|---|
| **New `src/game/scenes/Stroll.js`** ✅ | Display mode stays byte-for-byte the same. Easy to test side by side | Some duplication (map setup, anims) |
| Extend `Photo.js` with a flag | No duplication | Risk of breaking the current display. One file doing two jobs |

To limit duplication: a new `src/game/garden.js` with `buildGardenMap(scene)` and `createWalkAnims(scene, key, withIdle)`, used by `Stroll.js` only. `Photo.js` isn't touched. Moving it onto the helpers is optional later, with a pixel-diff check.

### Mode selection (`main.js`)

```
?game    → [Preloader, MainMenu, Game]   1024×768   (unchanged)
?stroll  → [Stroll]                      640×480    (new)
default  → [Photo]                       640×480    (unchanged; can later read STROLL.defaultMode)
```

### "No loading screen"

- The new mode never includes `Preloader`, so there's nothing to skip, just don't list it.
- Phaser still runs `Stroll.preload` before `create`. Keep it small: map (36 KB), tileset (360 KB) and 9 sprite sheets (~2.3 MB). Locally that takes well under a second.
- **Songs are not preloaded.** In `create`, start a background `this.load.audio(...)` + `this.load.start()` for the selected song. If Play is tapped before it's ready, the button shows "…" until it decodes.
- Set the game `backgroundColor` to the grass colour so the brief moment before the first frame isn't black.

### Screen layout (640×480, screen coords = map − (192, 208))

```
y   0 ┌──────────────────────────────────────────────┐
      │ [◀]  Golden Brown              [▶]  [ Play ] │  picker strip, 0–48, over the tree tops
 48   ├──────────────────────────────────────────────┤
      │        top flower bed (map rows 8–10)         │
      │  ┌ loop: tiles 13–18 × 11–16, couple only ┐  │
      │  │            flower pots                 │  │
      │  └────────────────────────────────────────┘  │
336   │      bottom flower bed (map rows 17–19)       │
432   ├──────────────────────────────────────────────┤
      │ →→ lane: feet at y 464 (map row 20), all 9 →→ │  grass strip
480   └──────────────────────────────────────────────┘
```

- Picker on top, because the bottom grass strip holds the walking lane, and the top has open grass apart from the corner tree crowns.
- Touch targets ≥ 44 px tall. Arrows 48×40, title box ~300 px, Play ~110 px.
- Full song titles are too long for 300 px (e.g. "The Stranglers - Golden Brown SLOWED BEST PART LOOPED"), so add short display names in config.
- Drawn with Phaser shapes and text (like the legacy `Game.js` song bar), not HTML `<select>`, so it scales with `Scale.FIT` and needs no DOM overlay.

### Scene states

| State | Couple | Pokémon | Music |
|---|---|---|---|
| `lane` (on load) | Walk left → right in the lane with the others, wrapping | Walk left → right, wrapping | Off. Selected song loads in the background |
| `playing` (after Play) | Tween from the lane to the loop, then walk clockwise. At each corner both spin 360°, then continue | See DECISIONS D1 | Selected song plays, auto-advances |
| `stopped` (if Stop is added) | Stop and idle facing down | Idle | Off |

### New config (all in `photoConfig.js`, one `STROLL` object so it can't clash with display settings)

| Key | Example | Meaning |
|---|---|---|
| `STROLL.order` | `['norman','mariah','dragonite','gallade','gengar','gothitelle','lucario','mimikyu','umbreon']` | Lane order, first = front of the line |
| `STROLL.laneRow` | `20` | Map row the lane walks on (feet) |
| `STROLL.laneSpeed` | `2` | Tiles per second in the lane |
| `STROLL.laneGap` | `1.75` | Tiles between walkers |
| `STROLL.loop` | `{ left: 13, top: 11, right: 18, bottom: 16 }` | Couple's rectangle (tiles) |
| `STROLL.loopSpeed` | `3` | Tiles per second on the loop |
| `STROLL.coupleGap` | `1` | Tiles between Norman and Mariah (see D7) |
| `STROLL.spinMs` | `800` | Duration of one 360° spin |
| `STROLL.songTitles` | `['Dearly Beloved', 'Golden Brown', 'Young & Beautiful']` | Short names for the picker, same order as `SONGS` |
| `STROLL.pokemonOnPlay` | `'stop'` | What Pokémon do on Play (D1) |
| `EXTRA_SPRITES` | `[{ key: 'gengar', file: 'GENGAR.png', … }]` | Sprites only Stroll loads. Keeps Gengar out of the current display |

`SONGS` and `VOLUME` are reused as they are.
