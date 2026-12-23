# Pokemon-Stuff

this is a little something i made for my future wifey :3

A little pixel-art picture frame: Norman and Mariah standing in a flower garden with their six Pokémon. Press Play on the song bar and the music starts, and Norman and Mariah walk round and round the centre tree while the Pokémon watch, stepping in place.

It's built with [Phaser 4](https://phaser.io) and [Vite](https://vitejs.dev), using Pokémon Essentials graphics.

## Running it

```bash
npm install      # first time only
npm run dev      # opens http://localhost:5173
```

To put it on a tablet or old phone in a frame:

```bash
npm run build    # makes the dist/ folder
```

Host `dist/` anywhere that serves static files (GitHub Pages, Netlify, or `npm run preview` on your local network). Then open it on the device and press ▶.

To run it as a real picture frame on a Raspberry Pi with a touchscreen, see **[pi/README.md](pi/README.md)**.

## What it does

| | |
|---|---|
| **Song bar (top)** | Shows the selected song. `<` / `>` pick a song (and switch right away if music is playing), `▶` plays, `||` pauses, `↺` restarts. |
| **↺ Restart** | The music stops and Norman and Mariah walk back along the path to their starting spots (the short way round), then step in place. The next ▶ starts over from the beginning of the song, with the starting spin. |
| **Before Play** | Norman and Mariah stand at the bottom of the garden. The Pokémon step in place in a U-shape under the centre tree. |
| **▶ Play** | The music starts, and Norman and Mariah walk clockwise around the edge of the garden, around the Pokémon and the centre tree. The first Play also goes fullscreen (not on iPhones) and keeps the screen awake. |
| **\|\| Pause** | The music pauses and Norman and Mariah stop where they are. ▶ carries on from there. |
| **Spins** | In the middle of each side of the loop, Norman and Mariah stop and turn once around on the spot, clockwise, starting with the way they were walking (top: → ↓ ← ↑, right: ↓ ← ↑ →, bottom: ← ↑ → ↓, left: ↑ → ↓ ←). Then they walk on. The first ▶ starts with a spin, because they begin at the bottom. |
| **Song ends** | The next song starts. The three songs repeat forever. |
| **Standing still** | The Pokémon never leave their spots and keep stepping in place. Norman and Mariah step in place too whenever they're standing (before Play and when paused). |
| **S key** | Downloads a high-res still picture (`us.png`, 3840×2880) for printing. |
| **`?frame` in the URL** | The Raspberry Pi picture frame: the same garden, closer up, for a 1024×600 touchscreen. Songs are streamed to save memory. |
| **`?game` in the URL** | Opens the old interactive game (menu, song player, Mimikyu and Dragonite patrol). |

## Changing things

Almost everything lives in **[`src/game/photoConfig.js`](src/game/photoConfig.js)**:

- **Who's in it.** `PEOPLE` and `POKEMON` list each sprite file, where it stands when posed (`tileX`/`tileY` move a whole tile, `offsetX`/`offsetY` move by pixels), and its frame size.
- **Which Pokémon.** Swap the file names. Any sheet from `PokemonStuff/Graphics/Characters/Followers/` works; copy it into `public/assets/sprites/` first. `GENGAR.png` and `UMBREON_SHINY.png` are already there as spares.
- **The walk.** `LOOP` is the rectangle they walk around (in map tiles), `PARADE_ORDER` is who walks (Norman and Mariah; add a Pokémon key to make it walk too), `WALK_GAP` is the tiles between them, `WALK_SPEED` is tiles per second (`RETURN_SPEED` when ↺ sends them home). `SPIN_STOPS` lists the sides where they stop for a spin (`[]` for never), and `SPIN_STEP_MS` is how long each turn of the spin lasts.
- **Music.** `SONGS` lists files in `public/assets/songs/`, and `VOLUME` sets the volume.
- **Text.** `CAPTION` is optional text on the picture. Set it to `''` to hide it.
- **What's on screen.** `PHOTO_AREA` is the part of the 1024×1024 map that fills the screen. `SCALE` sets the size of the downloaded PNG. `FRAME_AREA` and `FRAME_FPS_LIMIT` are for the Raspberry Pi frame.

### Redoing Norman's or Mariah's sprite

The full-size drawings are kept in `public/assets/sprites/originals/`: `New_Norman.jpeg` (suit) and `New_Mariah.png` (wedding dress) are the ones in use, and the older `Gemini *.png` ones are kept too. To turn a 4×4 drawing into a game sprite:

```bash
pip install pillow
python3 tools/make_sprite_sheet.py public/assets/sprites/originals/New_Norman.jpeg public/assets/sprites/NORMAN.png --pixel 5.25
python3 tools/make_sprite_sheet.py public/assets/sprites/originals/New_Mariah.png  public/assets/sprites/MARIAH.png --pixel 5.25 --bg auto
```

- `--pixel` sets the size. `5.25` is the current size (about as tall as Lucario), and smaller numbers make them bigger.
- `--bg auto` is for drawings on a coloured or textured background (like Mariah's grey one). Leave it out for plain white.
- `--fix-watermark` is only for the old `Gemini *.png` drawings.

It prints the new frame size. Put that in `frameWidth` / `frameHeight` in `photoConfig.js`.

## Where things are

```
index.html                  page shell (full-window, black background)
src/game/main.js            Phaser setup; picks the display or the old game (?game)
src/game/mode.js            reads ?frame and ?game from the URL
src/game/StreamedSong.js    plays songs on the Raspberry Pi frame
pi/                         Raspberry Pi setup: install, start at boot, undo
src/game/photoConfig.js     all the settings above
src/game/scenes/Photo.js    the picture-frame display (song bar, music, walking)
src/game/scenes/Game.js     the old interactive game
src/game/config.js          the old game's settings (map, characters, songs)
src/game/movement.js        the old game's walking and patrol route
src/game/ui/SongPlayer.js   the old game's music bar
src/game/scenes/MainMenu.js the old game's menu
src/game/scenes/Preloader.js the old game's loading bar
public/assets/              everything the page loads: map, tiles, sprites, songs
tools/                      helper scripts (sprite conversion)
PokemonStuff/Graphics/      the full Pokémon Essentials graphics library to pick from
```

The map (`public/assets/maps/wedding.tmj`) was made in [Tiled](https://www.mapeditor.org) with the `Outside.png` tileset.
