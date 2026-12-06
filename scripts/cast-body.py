#!/usr/bin/env python3
"""Cuts the dock cast's body sprites (assets/cast/yasser-body.webp, kuro-sit.webp, kuro-walk.webp)
from the transparent cuts of the original pose sheets (Magnific B03 tC2BhVlmZJ for Yasser, C04
Lwt1lkkswO for Kuro), kept in the project files at characters/originals/cuts/.

Run from the repo root: python3 scripts/cast-body.py [CUTS_DIR]   (Pillow; Yasser's skin repaint in
scripts/cast-skin.py also needs numpy, scipy, scikit-image).
The cell order is the order cast.js reads (YB, KS, KW there): change both together.
Stray specks (a loc tip at the feet, a guide line) are dropped: only alpha islands of at least
2% of the figure's largest island are kept.
"""
import importlib.util
import sys
from PIL import Image, ImageFilter

_sp = importlib.util.spec_from_file_location('cast_skin', __file__.rsplit('/', 1)[0] + '/cast-skin.py')
skin = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(skin)

CUTS = (sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/characters/originals/cuts').rstrip('/') + '/'
YB = [('point', 'yasser-body/y-body-02-point'), ('triumph', 'yasser-body/y-body-06-triumph'),
      ('shrug', 'yasser-body/y-body-10-shrug'), ('facepalm', 'yasser-body/y-body-04-facepalm'),
      ('asleep', 'yasser-body/y-body-07-asleep-on-crate'), ('think', 'yasser-body/y-body-01-think'),
      ('cross', 'yasser-body/y-body-03-arms-crossed')]
KS = [('up', 'k-walk-06-sit-tail-up'), ('curl', 'k-walk-07-sit-tail-curl'), ('puffed', 'k-walk-08-sit-tail-puffed'),
      ('flick', 'k-walk-09-sit-tail-flick'), ('wrapped', 'k-walk-10-sit-tail-wrapped')]
KW = ['k-walk-0%d-walk-%d' % (i, i) for i in range(1, 6)]


def clean(im):
    """Drop alpha islands smaller than 2% of the largest (flood fill on a small mask)."""
    a = im.getchannel('A').point(lambda v: 255 if v > 200 else 0)
    s = 4
    m = a.resize((a.width // s, a.height // s), Image.NEAREST).filter(ImageFilter.MaxFilter(3))
    w, h = m.size
    px = m.load()
    seen = [[0] * w for _ in range(h)]
    islands = []
    for y in range(h):
        for x in range(w):
            if px[x, y] and not seen[y][x]:
                st, pts = [(x, y)], []
                seen[y][x] = 1
                while st:
                    cx, cy = st.pop(); pts.append((cx, cy))
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny] and not seen[ny][nx]:
                            seen[ny][nx] = 1; st.append((nx, ny))
                islands.append(pts)
    big = max(len(p) for p in islands)
    keep = Image.new('L', (w, h), 0)
    kp = keep.load()
    for p in islands:
        if len(p) >= big * .02:
            for x, y in p: kp[x, y] = 255
    keep = keep.filter(ImageFilter.MaxFilter(3)).resize(im.size, Image.NEAREST)
    r, g, b, al = im.split()
    al = Image.composite(al, Image.new('L', im.size, 0), keep)
    out = Image.merge('RGBA', (r, g, b, al))
    return out.crop(out.getbbox())


ERASE = {'assets/cast/yasser-body.webp': [(1, (100, 258, 140, 280))]}


def strip(names, cell, out, q=76):
    s = Image.new('RGBA', (cell[0] * len(names), cell[1]), (0, 0, 0, 0))
    for i, f in enumerate(names):
        im = Image.open(CUTS + f + '.png').convert('RGBA')
        if f.startswith('yasser-body/'):          # the sheet's lighter Yasser -> the rig's skin
            im = skin.repaint(im, f.split('/')[1])[0]
        im = clean(im)
        im.thumbnail(cell, Image.LANCZOS)
        s.alpha_composite(im, (i * cell[0] + (cell[0] - im.width) // 2, cell[1] - im.height))
    # a loc tip lying between the triumph pose's feet, joined to the ground shadow: dark pixels only, so the shadow stays
    for (n, box) in ERASE.get(out, []):
        x0, y0, x1, y1 = box
        px = s.load()
        for y in range(y0, y1):
            for x in range(n * cell[0] + x0, n * cell[0] + x1):
                r, g, b, a = px[x, y]
                if a and (r + g + b) / 3 < 150: px[x, y] = (214, 194, 162, 235) if y < 271 else (0, 0, 0, 0)
    s.save(out, 'WEBP', quality=q, method=6)
    print(out, s.size)


# Yasser's full-body poses: 2x the 120x140 the dock draws, bottom-centre
strip([f for _, f in YB], (240, 280), 'assets/cast/yasser-body.webp')
# Kuro seated, only the tail changes: 2x 56x70
strip(['kuro-walk/' + f for _, f in KS], (112, 140), 'assets/cast/kuro-sit.webp')
# Kuro's side walk: 2x 72x60
strip(['kuro-walk/' + f for f in KW], (144, 120), 'assets/cast/kuro-walk.webp')
