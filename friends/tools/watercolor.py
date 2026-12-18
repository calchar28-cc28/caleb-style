# Watercolor washes for the Paint look's background. Each wash is a colorless shape (white with alpha): pigment that pooled
# darker at its edges as it dried, a few blooms where water ran back in, and a little granulation. The app tints each one
# with one of the person's colors, so the same washes work for every palette.
#   python3 tools/watercolor.py   ->   paint/wash-<name>.png
import numpy as np
from PIL import Image, ImageFilter

def smooth(rng, h, w, ch, cw):
    a = (rng.random((ch, cw)) * 255).astype(np.uint8)
    return np.asarray(Image.fromarray(a).resize((w, h), Image.BICUBIC), dtype=np.float32) / 255

def blur(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255

def wash(name, W, H, blobs, seed, strength=0.6, wetness=None, blooms=None, feather=0.4):
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    field = np.zeros((H, W), np.float32)
    for cx, cy, rx, ry in blobs:   # in fractions of the width and height
        field += np.exp(-(((x - cx * W) / (rx * W)) ** 2 + ((y - cy * H) / (ry * H)) ** 2) * 1.6)
    # a ragged, wandering edge: big lobes, then smaller ones, then a fine fringe where the paper drank the water
    field += (smooth(rng, H, W, 5, 4) - .5) * .55 + (smooth(rng, H, W, 18, 14) - .5) * .25 + (smooth(rng, H, W, 90, 70) - .5) * .08
    # where the paper was wet the pigment feathers out softly; where it was dry it stops at a crisp edge that dried darker
    hard = blur((field > 0.55).astype(np.float32), 1.0)
    soft = np.clip((field - 0.55 + feather) / (feather * 1.6), 0, 1) ** 1.6
    wet = np.clip((smooth(rng, H, W, 4, 3) - 0.35) / 0.3, 0, 1) if wetness is None else np.clip(wetness + 0.15 * (smooth(rng, H, W, 4, 3) - .5), 0, 1)   # which parts were wet
    mask = np.maximum(soft, hard * (1 - wet))
    # pigment settles unevenly: deep pools and pale passages, blended wet-in-wet
    fill = 0.25 + 0.75 * smooth(rng, H, W, 5, 4) ** 1.3
    fill = fill * (0.75 + 0.25 * smooth(rng, H, W, 22, 18))
    rim = np.clip(hard - blur(hard, W * 0.01), 0, 1) * 2.0 * (1 - wet)
    a = mask * fill + rim * 0.4
    for _ in range(rng.integers(1, 4) if blooms is None else blooms):
        bx, by, br = rng.random() * W, rng.random() * H, W * (0.08 + rng.random() * 0.12)
        d = np.hypot(x - bx, y - by) / br + (smooth(rng, H, W, 12, 10) - .5) * .6
        bloom = np.clip(1 - d, 0, 1); ring = np.exp(-((d - 1) / 0.05) ** 2)
        a = a * (1 - 0.6 * bloom) + ring * 0.25 * hard
    gran = smooth(rng, H, W, H // 3, W // 3)
    a = a * (0.93 + 0.14 * gran)
    a = blur(np.clip(a * strength, 0, 1), 0.8)
    img = Image.new("RGBA", (W, H), (255, 255, 255, 0)); img.putalpha(Image.fromarray((a * 255).astype(np.uint8)))
    img.save(f"paint/wash-{name}.png", optimize=False)

W, H = 600, 1300   # a phone screen at about 1.5x; washes are soft, so they scale up cleanly
# The Paint background: mostly wet-in-wet, so the color melts like a gradient, with only a hint of a dried edge here and there.
# wash-top: a big wash behind the title. wash-mid: color pooled in from both sides partway down. wash-low: a pool along the bottom.
wash("top", W, H, [(0.3, 0.0, 1.1, 0.2), (0.95, 0.12, 0.5, 0.12)], 21, 0.95, wetness=0.85, blooms=0, feather=0.5)
wash("mid", W, H, [(-0.05, 0.42, 0.45, 0.16), (1.05, 0.62, 0.45, 0.17), (0.3, 0.55, 0.3, 0.08)], 89, 0.85, wetness=0.9, blooms=0, feather=0.55)
wash("low", W, H, [(0.55, 1.02, 1.0, 0.16), (0.0, 0.92, 0.4, 0.1)], 144, 0.9, wetness=0.85, blooms=0, feather=0.5)
