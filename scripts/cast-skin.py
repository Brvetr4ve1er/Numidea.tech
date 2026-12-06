#!/usr/bin/env python3
"""Repaints the skin of Yasser's 7 dock poses to the rig's tone (canon: deep brown, never lightened).

The pose sheet was drawn with a lighter Yasser. Skin tone is the one drift we fix locally, with no
new drawing: find the skin by hue (Lab hue 46-67 degrees, chroma > 8, the coat's beige sits above
67 and its shading too), keep only solid patches (an opening drops coat edges), fill the face's
inner lines (only to find the patch), then map each Lab channel of those pixels, quantile by quantile, onto the rig's own
face and hand quantiles (RIG, measured on hub/bible/art/rig-y-base.webp). Shading survives because
the mapping is monotone. Teeth and glass glints (bright, grey) are left as drawn.
Boxes in EXCL hold no skin (the crate, the coat's inner lining) and are skipped.

Used by scripts/cast-body.py on each Yasser cut before it is shrunk (numpy, scipy, scikit-image).
Run alone from the repo root to write a mask/before/after check: python3 scripts/cast-skin.py OUT.png
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import color

Q = [5, 10, 25, 50, 75, 90, 95]
# rig-y-base face (x 195-300, y 85-215) and cup hand (x 140-240, y 340-430), same hue mask
RIG = [[24.2, 30.1, 35.9, 37.2, 40.2, 49.1, 60.5],   # L
       [6.2, 8.1, 12.7, 15.0, 16.5, 16.9, 17.1],     # a
       [11.8, 13.4, 16.6, 18.8, 19.2, 20.6, 20.7]]   # b
# (x0, y0, x1, y1) in the cut's own pixels
EXCL = {'y-body-07-asleep-on-crate': [(0, 235, 9999, 9999)],   # the crates, below his arms
        'y-body-02-point': [(140, 250, 245, 620)],              # coat lining beside the left hand
        'y-body-06-triumph': [(0, 265, 9999, 9999)]}            # hands are up: nothing below the chin


def skin_mask(s, lb, name):
    L, A, B = lb[..., 0], lb[..., 1], lb[..., 2]
    h = np.degrees(np.arctan2(B, A)); c = np.hypot(A, B)
    raw = (s[..., 3] > 200) & (h > 46) & (h < 67) & (c > 8) & (L > 18) & (L < 90)
    H = s.shape[0]
    raw[int(H * .9):] = 0                      # shoes and floor shadow
    for x0, y0, x1, y1 in EXCL.get(name, []):
        raw[y0:y1, x0:x1] = 0
    seed = ndi.binary_opening(raw, iterations=3)
    lab, k = ndi.label(seed)
    sz = ndi.sum(seed, lab, range(1, k + 1))
    seed = np.isin(lab, 1 + np.flatnonzero(sz >= 200))
    m = ndi.binary_fill_holes(ndi.binary_propagation(seed, mask=ndi.binary_closing(raw, iterations=1)))
    lab, k = ndi.label(m)                      # a tall patch starting below the head is coat lining
    for i, sl in enumerate(ndi.find_objects(lab)):
        if sl[0].stop - sl[0].start > .2 * H and sl[0].start > .2 * H:
            m[lab == i + 1] = 0
    return m, raw


def repaint(im, name):
    """im: RGBA PIL image of one Yasser cut. Returns (repainted image, mask)."""
    s = np.asarray(im.convert('RGBA')).astype(float)
    lb = color.rgb2lab(s[..., :3] / 255)
    m, raw = skin_mask(s, lb, name)
    out = lb.copy()
    for i in range(3):
        out[..., i] = np.interp(lb[..., i], np.percentile(lb[..., i][m], Q), RIG[i])
    # Only skin-coloured pixels move. The holes the fill closed (eye lines, irises, eye whites,
    # brows, the glasses' rims and glints, teeth) keep the drawing's own values: mapped, the dark
    # lines were lifted to the rig's darkest skin and the eyes went muddy.
    # Pale, greyish skin seen through the lenses is still skin (mid L, any chroma); lines stay dark.
    paint = m & (raw | ((lb[..., 0] > 45) & (lb[..., 0] <= 80))) & ~((lb[..., 0] > 80) & (np.hypot(lb[..., 1], lb[..., 2]) < 10))
    # Lens glare drawn over light skin reads as a white band over dark skin: take it halfway.
    glare = m & ~paint & (lb[..., 0] > 80)
    w = ndi.gaussian_filter(paint + .55 * glare, .8)[..., None]
    rgb = np.clip(color.lab2rgb(out), 0, 1) * 255
    s[..., :3] = s[..., :3] * (1 - w) + rgb * w
    return Image.fromarray(np.round(s).astype(np.uint8), 'RGBA'), paint


if __name__ == '__main__':
    CUTS = '/mnt/project-files/characters/originals/cuts/yasser-body/'
    N = ['y-body-02-point', 'y-body-06-triumph', 'y-body-10-shrug', 'y-body-04-facepalm',
         'y-body-07-asleep-on-crate', 'y-body-01-think', 'y-body-03-arms-crossed']
    rows = []
    for n in N:
        im = Image.open(CUTS + n + '.png').convert('RGBA')
        after, m = repaint(im, n)
        ov = np.asarray(im).astype(float).copy(); ov[m, :3] = ov[m, :3] * .3 + [0, 255, 0]
        row = Image.new('RGBA', (im.width * 3, im.height), 'white')
        for j, x in enumerate([im, Image.fromarray(np.clip(ov, 0, 255).astype(np.uint8)), after]):
            row.alpha_composite(x, (j * im.width, 0))
        row.thumbnail((900, 330)); rows.append(row)
    sheet = Image.new('RGB', (900, 330 * len(rows)), 'white')
    for i, r in enumerate(rows): sheet.paste(r, (0, i * 330), r)
    sheet.save(sys.argv[1] if len(sys.argv) > 1 else 'skin-check.png')
