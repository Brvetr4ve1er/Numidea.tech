#!/usr/bin/env python3
"""Removes the red hairsticks from Yasser's 13 head-rig frames (hub/bible/art/rig-y-*.webp).

Canon (owner survey 2026-12-03): locs tied up or loose, NO hairsticks. The 13 frames share one
501x565 canvas and the head does not move between them (checked: best offset 0,0 on all 13), so
the sticks are removed ONCE on the base frame and that clean patch is copied into every other
frame wherever the frame still matches the base. One patch for all frames = no flicker when the
player swaps frames. Pixels inside the stick zone that differ from the base (the hand in
`glasses`, the cup in `sip`) are left alone, then cleaned by colour only.
Run from the repo root (Pillow, scipy, scikit-image), then scripts/cast-art.py.
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.restoration import inpaint_biharmonic

ART = 'hub/bible/art/'
Y = ['base', 'blink', 'talk-a', 'talk-b', 'glance', 'glance-r', 'smirk', 'laugh', 'yawn', 'half', 'up', 'sip', 'glasses']
# above the bun: everything here is stick (x, y on the 501x565 rig canvas)
SKY = [(176, 0), (280, 0), (280, 18), (262, 21), (248, 25), (238, 31), (226, 37), (205, 41), (176, 44)]
BOXES = [(176, 0, 275, 52), (295, 70, 375, 125)]   # crown, right-hand stick


def poly(pts, shape):
    im = Image.new('L', (shape[1], shape[0]), 0); ImageDraw.Draw(im).polygon(pts, fill=1)
    return np.asarray(im).astype(bool)


def colour_mask(a):
    r, g, b, al = (a[..., i].astype(int) for i in range(4))
    lum = (r + g + b) / 3
    red = (r > g + 28) & (r > b + 28) & (lum > 40) & (al > 120)
    pale = (lum > 150) & (abs(r - b) < 40) & (al > 120)
    m = np.zeros(al.shape, bool)
    for x0, y0, x1, y1 in BOXES:
        m[y0:y1, x0:x1] = (red | pale)[y0:y1, x0:x1]
    m = ndi.binary_opening(m, iterations=1)
    return ndi.binary_dilation(m, iterations=2) & (al > 8)


def clean(a):
    a = a.astype(np.float32).copy()
    sky = poly(SKY, a.shape[:2])
    col = colour_mask(a)
    a[sky, 3] = 0                       # everything above the bun goes
    al = a[..., 3] > 8
    hair = al & ~col & (a[..., :3].mean(-1) < 70)
    near = ndi.uniform_filter(hair.astype(np.float32), 9)
    drop = col & (near < 0.25)
    fill = col & ~drop & ~sky
    a[drop, 3] = 0
    if fill.any():
        res = inpaint_biharmonic(a[..., :3] / 255., fill, channel_axis=-1)
        a[fill, :3] = np.clip(res[fill] * 255, 0, 255); a[fill, 3] = 255
    al = a[..., 3] > 8; lab, n = ndi.label(al)
    if n > 1:
        sz = ndi.sum(al, lab, range(1, n + 1)); a[np.isin(lab, np.where(sz < 80)[0] + 1), 3] = 0
    return a.astype(np.uint8)


if __name__ == '__main__':
    raw = {n: np.asarray(Image.open(f'{ART}rig-y-{n}.webp').convert('RGBA')) for n in Y}
    base = raw['base']; cb = clean(base)
    zone = np.zeros(base.shape[:2], bool)
    for x0, y0, x1, y1 in BOXES: zone[y0:y1, x0:x1] = True
    zone &= ndi.binary_dilation(np.any(cb != base, -1), iterations=3)   # only where base changed
    for n in Y:
        a = raw[n].copy()
        same = np.abs(a.astype(int) - base.astype(int)).max(-1) < 40
        take = zone & same
        a[take] = cb[take]
        if n != 'base':
            left = clean(a) if (zone & ~same).any() else a   # hand/cup frames: colour pass on the rest
            keep = ~zone | same                              # never let the colour pass touch the base patch
            a = np.where((zone & ~same)[..., None], left, a)
        else:
            a = cb
        Image.fromarray(a).save(f'{ART}rig-y-{n}.webp', 'WEBP', quality=80, method=6)
        print(f'{n:9} patched {int(take.sum()):5} px from base, {int((zone & ~same).sum()):4} px differ')
