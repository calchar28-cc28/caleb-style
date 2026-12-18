# Makes the Editorial look's paint swatches: a shape (where the paint is) and a shading layer (ridges, highlights and
# shadows from the brush), both colorless, so the app can paint them in any person's colors.
#   python3 tools/paint-swatches.py   ->   paint/<name>-shape.png and paint/<name>-shade.png
import numpy as np
from PIL import Image

def smooth(rng, h, w, ch, cw):
    """Smooth noise in [0,1]: a small random grid blown up with bicubic. Few rows/cols = soft; many = fine."""
    a = (rng.random((ch, cw)) * 255).astype(np.uint8)
    return np.asarray(Image.fromarray(a).resize((w, h), Image.BICUBIC), dtype=np.float32) / 255

def swatch(name, W, H, seed):
    S = 2; w, h = W * S, H * S                      # draw at 2x, shrink at the end for clean edges
    rng = np.random.default_rng(seed)
    j = lambda a, b: a + (b - a) * rng.random()
    pad_k, wob, reach, ragged, dry_len, slant = j(.05, .1), j(.03, .07), j(.84, .91), j(.03, .08), j(.07, .17), j(-.04, .04)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    pad = pad_k * h
    # top and bottom edges wander a little; the paint is loaded at the left and drags out into bristles on the right
    top = pad + wob * h * smooth(rng, 1, w, 1, 7)[0] + slant * h * np.linspace(0, 1, w) + 0.015 * h * smooth(rng, 1, w, 1, 60)[0]
    bot = h - pad - wob * h * smooth(rng, 1, w, 1, 7)[0] + slant * h * np.linspace(0, 1, w) - 0.015 * h * smooth(rng, 1, w, 1, 60)[0]
    mid, half = (top + bot) / 2, (bot - top) / 2
    t = np.clip((y - mid[None, :]) / half[None, :], -1, 1)
    left = 0.04 * w + 0.05 * w * (1 - np.sqrt(np.clip(1 - t ** 2, 0, 1))) + 0.01 * w * smooth(rng, h, 1, 9, 1)[:, :1]
    br = smooth(rng, h, 1, int(h / 14), 1)[:, :1] * 0.75 + smooth(rng, h, 1, int(h / 5), 1)[:, :1] * 0.25                     # one value per bristle row
    right = w * (reach + ragged * br) - 0.06 * w * np.abs(t) ** 2.5
    inside = (y > top[None, :]) & (y < bot[None, :]) & (x > left) & (x < right)
    # dry brush: toward the right end, thin streaks of bare canvas open up between bristles
    streak = smooth(rng, h, w, int(h / 7), 5)
    dry = np.clip((x - (right - dry_len * w)) / (dry_len * w), 0, 1) ** 1.5
    shape = inside & ((dry <= 0) | (streak > dry * 0.9))
    # paint height: brush grooves running along the stroke, thicker paint piled at the edges and where the brush landed
    groove = smooth(rng, h, w, int(h / 10), 8) * 0.35 + smooth(rng, h, w, int(h / 26), 3) * 0.4 + smooth(rng, h, w, int(h / 14), 4) * 0.25   # straight brush lines, broad ridges
    edge = np.minimum(y - top[None, :], bot[None, :] - y)
    rails = np.exp(-np.clip(edge, 0, None) / (0.06 * h))
    load = np.exp(-np.clip(x - left, 0, None) / (0.07 * w))
    lump = smooth(rng, h, w, 5, 9)
    thin = np.clip((right - x) / (0.35 * w), 0.25, 1)
    height = (groove * 1.0 + rails * 0.6 + load * 1.1 + lump * 0.5) * thin
    height = height * shape
    height = np.asarray(Image.fromarray((np.clip(height / height.max(), 0, 1) * 255).astype(np.uint8)).filter(__import__("PIL.ImageFilter", fromlist=["x"]).GaussianBlur(3.0)), dtype=np.float32) / 255
    # light from the top left
    k = 14.0
    gy, gx = np.gradient(height * k)
    n = np.dstack([-gx, -gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    L = np.array([-0.45, -0.65, 0.62]); L /= np.linalg.norm(L)
    Hv = L + np.array([0, 0, 1.0]); Hv /= np.linalg.norm(Hv)
    diff = n @ L - L[2]
    spec = np.clip(n @ Hv, 0, 1) ** 28
    tone = (smooth(rng, h, w, 4, 7) - 0.5) * 0.18                       # pigment pooling: slightly darker and lighter patches
    lum = diff * 1.3 + spec * 0.55 + tone
    a_white = np.clip(lum, 0, 1) * 0.9
    a_black = np.clip(-lum, 0, 1) * 0.8
    shade = np.zeros((h, w, 4), np.float32)
    white = lum > 0
    shade[..., :3] = np.where(white[..., None], 255, 0)
    shade[..., 3] = np.where(white, a_white, a_black) * 255 * shape
    m = Image.fromarray((shape * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)
    mask = Image.new("RGBA", (W, H), (255, 255, 255, 0)); mask.putalpha(m)
    mask.save(f"paint/{name}-shape.png")
    Image.fromarray(shade.astype(np.uint8), "RGBA").resize((W, H), Image.LANCZOS).save(f"paint/{name}-shade.png")

# five of each, so no two swatches side by side look the same
for i, seed in enumerate([7, 31, 58, 104, 233], 1):
    swatch(f"long{i}", 468, 180, seed)     # a long stroke (2.6 wide to 1 tall)
    swatch(f"short{i}", 324, 180, seed + 1)  # a short chip (1.8 to 1)

def daub(name, D, seed):
    """A round blob of paint, as if pressed down with a loaded brush and twisted: a wobbly edge, a thicker rim, swirled ridges."""
    S = 2; d = D * S
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:d, 0:d].astype(np.float32)
    cx = cy = d / 2
    r = np.hypot(x - cx, y - cy); th = np.arctan2(y - cy, x - cx)
    ring = lambda n, k: np.interp(th, np.linspace(-np.pi, np.pi, n + 1), np.r_[k, k[0]])
    edge_n = rng.random(9) * 2 - 1; fine_n = rng.random(40) * 2 - 1
    R = d * 0.42 * (1 + 0.07 * ring(8, edge_n[:8]) + 0.02 * ring(39, fine_n[:39]))
    shape = r < R
    # ridges that follow the twist of the brush, a raised rim, a lump where it was pressed
    # brush lines running one way across the dab (each blob at its own angle), with a gentle curve
    ang = rng.random() * np.pi
    big = smooth(rng, d * 2, d * 2, int(d / 9), 6) * 0.6 + smooth(rng, d * 2, d * 2, int(d / 22), 4) * 0.4
    big = np.asarray(Image.fromarray((big * 255).astype(np.uint8)).rotate(np.degrees(ang), resample=Image.BICUBIC), dtype=np.float32) / 255
    groove = big[d // 2: d // 2 + d, d // 2: d // 2 + d]
    rim = np.exp(-np.clip(R - r, 0, None) / (0.05 * d))
    lump = np.exp(-((x - cx + 0.08 * d) ** 2 + (y - cy + 0.06 * d) ** 2) / (2 * (0.18 * d) ** 2))
    height = (groove * 0.8 + rim * 0.6 + lump * 0.7) * shape
    height = np.asarray(Image.fromarray((np.clip(height / height.max(), 0, 1) * 255).astype(np.uint8)).filter(__import__("PIL.ImageFilter", fromlist=["x"]).GaussianBlur(3.0)), dtype=np.float32) / 255
    gy, gx = np.gradient(height * 14.0)
    n = np.dstack([-gx, -gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    L = np.array([-0.45, -0.65, 0.62]); L /= np.linalg.norm(L)
    Hv = L + np.array([0, 0, 1.0]); Hv /= np.linalg.norm(Hv)
    lum = (n @ L - L[2]) * 1.3 + np.clip(n @ Hv, 0, 1) ** 28 * 0.55 + (smooth(rng, d, d, 4, 4) - 0.5) * 0.18
    shade = np.zeros((d, d, 4), np.float32); white = lum > 0
    shade[..., :3] = np.where(white[..., None], 255, 0)
    shade[..., 3] = np.where(white, np.clip(lum, 0, 1) * 0.9, np.clip(-lum, 0, 1) * 0.8) * 255 * shape
    m = Image.fromarray((shape * 255).astype(np.uint8)).resize((D, D), Image.LANCZOS)
    mask = Image.new("RGBA", (D, D), (255, 255, 255, 0)); mask.putalpha(m); mask.save(f"paint/{name}-shape.png")
    Image.fromarray(shade.astype(np.uint8), "RGBA").resize((D, D), Image.LANCZOS).save(f"paint/{name}-shade.png")

for i, seed in enumerate([5, 19, 42, 77, 150], 1):
    daub(f"daub{i}", 200, seed)    # round blobs for scores and avatars (Paint look)

def frame(name, W, H, thick, seed):
    """A soft painted outline around a box: one brushed line running all the way round, a little uneven, with soft brush ridges.
    Also saves <name>-fill: the whole area inside the line's outer edge, so the white box can be cut to it and never shows outside the paint."""
    S = 2; w, h = W * S, H * S; t = thick * S
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    wob = lambda n, a: a * (smooth(rng, 1, max(w, h), 1, n)[0] - .5)
    m = t * 0.35
    # distance in from each side, with each edge wandering a little
    dl = x - (m + wob(6, t * 0.45)[:h][:, None] if h <= max(w, h) else 0)
    dr = (w - m + wob(6, t * 0.45)[:h][:, None]) - x
    dt = y - (m + wob(6, t * 0.45)[:w][None, :])
    db = (h - m + wob(6, t * 0.45)[:w][None, :]) - y
    d = np.minimum(np.minimum(dl, dr), np.minimum(dt, db))
    width = t * (0.75 + 0.5 * smooth(rng, h, w, 6, 6))           # the line swells and thins as the brush goes round
    shape = (d > 0) & (d < width)
    # brush grooves run along the line; light from the top left
    along = np.where(np.minimum(dl, dr) < np.minimum(dt, db), y, x)
    groove = np.sin(d / max(1, t) * 6 + smooth(rng, h, w, 6, 6) * 2) * 0.5 + 0.5
    height = (groove * 0.75 + smooth(rng, h, w, 6, 6) * 0.25) * shape
    height = np.asarray(Image.fromarray((np.clip(height / max(height.max(), 1e-6), 0, 1) * 255).astype(np.uint8)).filter(__import__("PIL.ImageFilter", fromlist=["x"]).GaussianBlur(3.0)), dtype=np.float32) / 255
    gy, gx = np.gradient(height * 7.0)
    n = np.dstack([-gx, -gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    L = np.array([-0.45, -0.65, 0.62]); L /= np.linalg.norm(L)
    lum = (n @ L - L[2]) * 1.2
    alpha = shape * (0.88 + 0.12 * smooth(rng, h, w, 6, 6))   # a little thinner here and there, like real paint
    sh = np.zeros((h, w, 4), np.float32); white = lum > 0
    sh[..., :3] = np.where(white[..., None], 255, 0); sh[..., 3] = np.where(white, np.clip(lum, 0, 1) * .8, np.clip(-lum, 0, 1) * .7) * 255 * shape
    m_ = Image.fromarray((alpha * 255).astype(np.uint8)).filter(__import__("PIL.ImageFilter", fromlist=["x"]).GaussianBlur(0.8)).resize((W, H), Image.LANCZOS)
    mask = Image.new("RGBA", (W, H), (255, 255, 255, 0)); mask.putalpha(m_); mask.save(f"paint/{name}-shape.png")
    Image.fromarray(sh.astype(np.uint8), "RGBA").resize((W, H), Image.LANCZOS).save(f"paint/{name}-shade.png")
    # the white stops well inside the line's outer edge, under the paint, so no sliver of white ever shows outside it
    f_ = Image.fromarray(((d > width * 0.45) * 255).astype(np.uint8)).filter(__import__("PIL.ImageFilter", fromlist=["x"]).GaussianBlur(0.6)).resize((W, H), Image.LANCZOS)
    fill = Image.new("RGBA", (W, H), (255, 255, 255, 0)); fill.putalpha(f_); fill.save(f"paint/{name}-fill.png")

frame("frame-small", 180, 180, 8, 3)    # around a pick's photo (drawn at 60px, so sharp on a 3x phone screen)
frame("frame-big", 1020, 1020, 14, 9)   # around the photo box on the home screen (about 340px, sharp on a 3x screen)


def rule(name, W, H, seed):
    """A thin dry-brush line, already inked (a soft dark ink at low strength), for dividing rows on any palette."""
    S = 2; w, h = W * S, H * S
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    mid = h / 2 + (smooth(rng, 1, w, 1, 6)[0] - .5) * h * 0.25
    half = h * 0.28 * (0.7 + 0.6 * smooth(rng, 1, w, 1, 9)[0])
    streak = smooth(rng, h, w, int(h / 1.5), 30)
    fade = np.clip(np.minimum(x / (w * 0.06), (w - x) / (w * 0.14)), 0, 1)       # loads at the left, drags out dry at the right
    a = (np.abs(y - mid[None, :]) < half[None, :]) * (0.55 + 0.45 * streak) * fade * (streak > (1 - fade) * 0.8)
    a = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(__import__("PIL.ImageFilter", fromlist=["x"]).GaussianBlur(0.6)), dtype=np.float32) / 255
    img = np.zeros((h, w, 4), np.uint8); img[..., 0], img[..., 1], img[..., 2] = 26, 34, 52; img[..., 3] = (a * 0.3 * 255).astype(np.uint8)
    Image.fromarray(img, "RGBA").resize((W, H), Image.LANCZOS).save(f"paint/{name}.png")

rule("rule", 1050, 12, 4)   # between picks in My picks (Paint look)
