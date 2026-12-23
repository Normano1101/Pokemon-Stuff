"""Turn a big AI-drawn 4x4 sprite sheet into a small pixel-art sheet the game can use.

Usage (needs Pillow: `pip install pillow`):
    python3 tools/make_sprite_sheet.py public/assets/sprites/originals/New_Norman.jpeg public/assets/sprites/NORMAN.png --pixel 5.25
    python3 tools/make_sprite_sheet.py public/assets/sprites/originals/New_Mariah.png public/assets/sprites/MARIAH.png --pixel 5.25 --bg auto

Options:
    --pixel N        source pixels per output pixel (default 7, the drawings' own
                     pixel size). Smaller = bigger sprite, e.g. 5.25 is ~1.33x bigger.
    --bg white|auto  white (default): plain white backdrop. auto: textured or
                     coloured backdrop (e.g. the grey behind New_Mariah.png).
    --fix-watermark  replace the bottom-right frame (Gemini watermark) with frame 13.
                     Needed for the old "Gemini *.png" sheets.
    --preview P      also save an enlarged preview PNG on a green background.

What it does:
  * splits the sheet into a 4x4 grid (rows = down, left, right, up),
  * removes the backdrop by flood-filling from each cell's edges,
  * shrinks every cell by --pixel (each "art pixel" in the source is ~7 real pixels),
  * strips the light-grey halo left on outlines (and, with --bg auto, stray specks),
  * optionally swaps out the watermarked frame (--fix-watermark),
  * crops every frame to one shared box so characters don't jitter while walking.

It prints the resulting frame size. Put that in frameWidth / frameHeight in
src/game/photoConfig.js.
"""
import argparse
from collections import deque
from PIL import Image

PIXEL = 7.0             # source pixels per output pixel (--pixel)
BG = 'white'            # background removal mode (--bg)
WATERMARK_FRAME, REPLACEMENT_FRAME = 15, 13


def lum(c):
    return (c[0] + c[1] + c[2]) / 3


def sat(c):
    return max(c[:3]) - min(c[:3])


def remove_background(cell):
    """Flood-fill the background away from the cell's edges.

    white: anything near-white touching the edge (plain white sheets).
    auto:  a textured grey/coloured backdrop. The fill follows small colour
           steps between neighbours and stays below the backdrop's brightness,
           so light parts of the character (a white dress or veil) that touch
           the backdrop without a dark outline are kept.
    """
    W, H = cell.size
    px = cell.load()
    border = [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]

    if BG == 'white':
        def ok(c, _prev):
            return min(c[:3]) > 225
    else:
        lums = sorted(lum(px[p]) for p in border)
        cap = min(lums[int(len(lums) * 0.85)] + 4, 180)

        def ok(c, prev):
            if sat(c) > 60 or not (45 <= lum(c) <= cap):
                return False
            return prev is None or abs(lum(c) - lum(prev)) < 22

    seen = set()
    q = deque((p, None) for p in border)
    while q:
        (x, y), prev = q.popleft()
        if (x, y) in seen:
            continue
        c = px[x, y]
        if not ok(c, prev):
            continue
        seen.add((x, y))
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if 0 <= n[0] < W and 0 <= n[1] < H and n not in seen:
                q.append((n, c))
    for p in seen:
        px[p] = (0, 0, 0, 0)


def despeckle(small, min_size=8):
    """Drop little islands of leftover background (keeps the biggest blob)."""
    w, h = small.size
    seen = set()
    blobs = []
    for j in range(h):
        for i in range(w):
            if (i, j) in seen or not small.getpixel((i, j))[3]:
                continue
            blob, q = [], deque([(i, j)])
            seen.add((i, j))
            while q:
                x, y = q.popleft()
                blob.append((x, y))
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    n = (x + dx, y + dy)
                    if 0 <= n[0] < w and 0 <= n[1] < h and n not in seen and small.getpixel(n)[3]:
                        seen.add(n)
                        q.append(n)
            blobs.append(blob)
    if not blobs:
        return
    biggest = max(len(b) for b in blobs)
    for b in blobs:
        if len(b) < min_size and len(b) != biggest:
            for p in b:
                small.putpixel(p, (0, 0, 0, 0))


def cutout(cell):
    W, H = cell.size
    remove_background(cell)
    px = cell.load()

    w, h = int(W // PIXEL), int(H // PIXEL)
    small = Image.new('RGBA', (w, h))
    for j in range(h):
        for i in range(w):
            # median colour of the inside of each block (ignores blurry edges)
            x0, x1 = int(i * PIXEL), int((i + 1) * PIXEL)
            y0, y1 = int(j * PIXEL), int((j + 1) * PIXEL)
            cells = [px[x, y] for x in range(x0 + 1, max(x0 + 2, x1 - 1))
                     for y in range(y0 + 1, max(y0 + 2, y1 - 1))]
            opaque = sorted((c for c in cells if c[3]), key=lambda c: sum(c[:3]))
            if len(opaque) >= len(cells) / 2:
                small.putpixel((i, j), opaque[len(opaque) // 2][:3] + (255,))

    for _ in range(2):  # strip light grey halo on the outline
        kill = []
        for j in range(h):
            for i in range(w):
                c = small.getpixel((i, j))
                if not c[3]:
                    continue
                edge = any(not (0 <= i + dx < w and 0 <= j + dy < h) or not small.getpixel((i + dx, j + dy))[3]
                           for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                if edge and sum(c[:3]) / 3 > 140 and max(c[:3]) - min(c[:3]) < 40:
                    kill.append((i, j))
        for k in kill:
            small.putpixel(k, (0, 0, 0, 0))
    if BG != 'white':
        despeckle(small)
    return small


def main():
    global PIXEL, BG
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('src')
    ap.add_argument('out')
    ap.add_argument('--pixel', type=float, default=PIXEL)
    ap.add_argument('--bg', choices=['white', 'auto'], default=BG)
    ap.add_argument('--fix-watermark', action='store_true')
    ap.add_argument('--preview')
    args = ap.parse_args()
    src, out, preview, PIXEL, BG = args.src, args.out, args.preview, args.pixel, args.bg

    full = Image.open(src).convert('RGBA')
    cw, ch = full.width / 4, full.height / 4
    cell_w, cell_h = int(cw), int(ch)

    frames = []
    for idx in range(16):
        src_idx = REPLACEMENT_FRAME if (args.fix_watermark and idx == WATERMARK_FRAME) else idx
        r, c = divmod(src_idx, 4)
        x, y = round(c * cw), round(r * ch)
        frames.append(cutout(full.crop((x, y, x + cell_w, y + cell_h))))

    boxes = [f.getbbox() for f in frames if f.getbbox()]
    x0 = min(b[0] for b in boxes)
    y0 = min(b[1] for b in boxes)
    x1 = max(b[2] for b in boxes)
    y1 = max(b[3] for b in boxes)
    fw, fh = x1 - x0, y1 - y0

    sheet = Image.new('RGBA', (fw * 4, fh * 4))
    for i, f in enumerate(frames):
        sheet.alpha_composite(f.crop((x0, y0, x1, y1)), ((i % 4) * fw, (i // 4) * fh))
    sheet.save(out)

    if preview:
        bg = Image.new('RGBA', sheet.size, (120, 200, 160, 255))
        bg.alpha_composite(sheet)
        bg.resize((sheet.width * 6, sheet.height * 6), Image.NEAREST).save(preview)

    print(f'{out}: frameWidth {fw}, frameHeight {fh}')


if __name__ == '__main__':
    main()
