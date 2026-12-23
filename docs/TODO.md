# TODO: Stroll mode

Checklist version of [PLAN.md](PLAN.md).

## 0. Before coding
- [ ] D1: what the Pokémon do on Play
- [ ] D7: how the couple walks together (side by side vs opposite)
- [ ] D10: picker while playing (keep + Stop vs hide)
- [ ] Baseline screenshots of `/` and `?game`

## 1. Config
- [ ] `STROLL` object in `photoConfig.js`
- [ ] `EXTRA_SPRITES` with Gengar
- [ ] `STROLL.songTitles`
- [ ] Regression matches baseline

## 2. Mode switch + empty scene
- [ ] `?stroll` in `main.js`
- [ ] `garden.js` helpers
- [ ] `Stroll.js` draws the garden, no loading screen
- [ ] Grass background colour
- [ ] `/` and `?game` unchanged

## 3. Lane walk
- [ ] 9 sprites in `STROLL.order`, facing right
- [ ] Even spacing, per-sprite wrap
- [ ] Two-shot movement check passes

## 4. Picker UI
- [ ] ◀ title ▶ and Play in the top strip
- [ ] Touch targets ≥ 44 px
- [ ] ▶ ▶ → `songIndex === 2`

## 5. Lazy song + Play
- [ ] Selected song loads in the background
- [ ] Play → music (real autoplay rules)
- [ ] "…" while loading, then Stop
- [ ] No song fetched before `create`

## 6. Pokémon settle
- [ ] Walk to lane slots, face up, bob
- [ ] All on screen, no overlap

## 7. Couple to the loop
- [ ] Tween from lane to loop
- [ ] Clockwise at `loopSpeed`, `coupleGap` apart

## 8. Corner spins
- [ ] Facing-cycle spin over `spinMs`
- [ ] 4 spins per lap, spacing kept

## 9. Stop + song switching
- [ ] Stop → music off, couple idles
- [ ] ◀ ▶ while playing switches live
- [ ] Auto-advance on song end

## 10. Fullscreen + wake lock
- [ ] Triggered by Play
- [ ] Manual check in desktop Chrome

## 11. Wrap-up
- [ ] Build passes (outside `dist/`)
- [ ] Regression matches baseline
- [ ] No console errors in a full Stroll run
- [ ] README.md updated (see PLAN.md)
- [ ] AGENTS.md updated (see PLAN.md)
