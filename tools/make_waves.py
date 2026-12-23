"""Bake animated wave frames for the garden's water tiles.

Takes the 8-frame "Sea without shore" autotile from Pokemon Essentials, keeps only its
light wave lines, and paints them (softly) onto each pond tile the map uses. Pixels
that aren't water (shoreline, grass) are left alone, so the edges stay crisp.

Output: public/assets/tiles/WAVES.png, one row per tile in WAVE_TILES (same order as
photoConfig.js), 8 frames across, 32x32 each.

    python tools/make_waves.py
"""
from collections import Counter
from PIL import Image

SEA = 'PokemonStuff/Graphics/Autotiles/Sea without shore.png'
TILESET = 'public/assets/tiles/Outside.png'
OUT = 'public/assets/tiles/WAVES.png'
WAVE_TILES = [703, 702, 704, 710, 711, 712, 694, 695, 696]   # keep in step with photoConfig.js
FRAMES = 8
STRENGTH = 0.7     # how white the brightest wave crest gets (0 = no waves, 1 = pure white)


def tile(ts, i):
    i -= 1
    return ts.crop(((i % 8) * 32, (i // 8) * 32, (i % 8) * 32 + 32, (i // 8) * 32 + 32))


def main():
    sea = Image.open(SEA).convert('RGBA')
    ts = Image.open(TILESET).convert('RGBA')
    water = set(tile(ts, 703).getdata())        # the colours that count as "water"
    out = Image.new('RGBA', (32 * FRAMES, 32 * len(WAVE_TILES)))
    for f in range(FRAMES):
        # The full-water tile sits in the middle of each 96x128 autotile frame.
        src = sea.crop((f * 96 + 32, 64, f * 96 + 64, 96))
        base = Counter(src.getdata()).most_common(1)[0][0]
        lum = lambda p: p[0] + p[1] + p[2]
        for row, tid in enumerate(WAVE_TILES):
            t = tile(ts, tid).copy()
            px, wave = t.load(), src.load()
            for y in range(32):
                for x in range(32):
                    p = px[x, y]
                    # Brighter-than-plain sea pixels are ripples/crests; the brighter, the whiter.
                    lift = (lum(wave[x, y]) - lum(base)) / 120
                    if p in water and lift > 0:
                        k = min(1, lift) * STRENGTH
                        px[x, y] = tuple(round(c + (255 - c) * k) for c in p[:3]) + (p[3],)
            out.paste(t, (f * 32, row * 32))
    out.save(OUT)
    print('wrote', OUT)


if __name__ == '__main__':
    main()
