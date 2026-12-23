# Decisions: Stroll mode

**Rec** = recommendation. ⚠️ = needs your answer before coding.

| # | Question | Options | Rec |
|---|---|---|---|
| D1 ⚠️ | What do the Pokémon do once Play starts? | a) Freeze where they are · b) **Walk to evenly spaced spots along the lane, then face up and bob (idle), "watching" the couple** · c) Keep walking the lane forever · d) Walk off-screen | **b.** Calm, readable, nobody stuck half off-screen, and the bobbing keeps it alive. c) looks busy next to the loop |
| D2 | Does the left-to-right walk repeat or stop? | Walk across once and stop · **Repeat until Play** | **Repeat.** Before Play it's the "idle screen", so it should never go still or empty |
| D3 | Wrap or walk off-screen? | **Each sprite wraps** (exits right, re-enters left, line order kept) · whole group walks off, then re-enters | **Wrap per sprite.** Screen is never empty and the line stays evenly spaced |
| D4 | Where does the lane run? | **Bottom grass strip (map row 20, below the garden)** · through the garden (row 12/16, crosses the loop) | **Bottom grass.** Doesn't cross the loop, so Pokémon stopping there (D1) never block the couple |
| D5 | Browser autoplay | Music only starts after a user gesture. **Play is that gesture.** Phaser unlocks Web Audio on the first tap, so a song that finishes loading after the tap can still start | **Play = first tap.** Songs lazy-load from page open. No `--autoplay` flags needed. The ◀ ▶ taps also count as gestures, which is fine |
| D6 | Audio: Web Audio vs HTML5 audio | Web Audio: decode delay, plays reliably after unlock · HTML5: streams, but `play()` must happen inside the tap | **Web Audio** (current default), loading only the selected song, not all 3 |
| D7 ⚠️ | How do Norman and Mariah walk the loop together? | a) **Side by side: Mariah 1 tile behind, both pause and spin when the pair reaches a corner** · b) Opposite each other (half a loop apart), both hit corners at the same time and spin facing across the pots · c) Independent (they bunch up at corners) | **a**, the most "walking together" feel. b) is symmetrical and also cute. c) looks broken |
| D8 | What does "spin 360°" look like? | **Facing cycle down → right → up → left → down** (Pokémon-game style, like legacy `spinOrientations`) · rotating the sprite image 360° (legacy `startDance` style) | **Facing cycle.** Rotated pixel art looks jaggy at in-between angles, and the sheets already have all 4 facings |
| D9 | How is the mode chosen? | **URL param `?stroll`** · make it the default · config `STROLL.defaultMode` | **`?stroll` first**, current display stays the default. Flip the default via one config value once you're happy |
| D10 ⚠️ | Picker while playing | Hide it · **keep it, Play becomes Stop, ◀ ▶ switch songs live** · collapse to a small ♪ pill | **Keep it with Play ↔ Stop.** She can always change or stop the song, and nothing is hidden. Optional later: fade to 30% after a few seconds without a tap |
| D11 | What does Stop do? | **Music stops, couple stops on the loop and idles** · couple returns to the lane and everyone walks again | **Idle on the loop.** Next Play resumes from there |
| D12 | Short song titles | Rename the MP3 files · **`STROLL.songTitles` in config** | **Config.** File names stay put and `Photo.js` is unaffected |
| D13 | Include Gengar? | Your list has 9 sprites including Gengar, but the current display uses 6 | **Yes in Stroll only**, via `EXTRA_SPRITES`. The display is unchanged |
| D14 | Shared code with `Photo.js` | Refactor both onto `garden.js` · **new helper used by Stroll only** | **Stroll only** for now, so the display can't regress |
| D15 | Fullscreen and wake lock | Photo does both on the first tap · Stroll could too | **Same as Photo, on the Play tap** |
| D16 | The S-key PNG export | Copy into Stroll · leave it in Photo only | **Leave it out** of Stroll unless you want it |
