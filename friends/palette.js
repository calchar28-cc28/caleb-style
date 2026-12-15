// Friend Style exact palettes: rank about 130 clothing colors against a friend's own coloring (depth, contrast, undertone, clarity, eye color),
// keep a varied top ten, and build the app's colors from them. Readability is checked; the six families in themes.js are the fallback.
(function () {
  "use strict";
  const COLORS = [
    ["Black","#1C1C1C"],["Charcoal","#3A3D42"],["Graphite","#4A4D52"],["Slate grey","#6B7078"],["Heather grey","#9A9A9A"],["Light grey","#C9C9C9"],["Dove grey","#B8B5AE"],
    ["Soft white","#EFE9DC"],["Icy white","#F2F3F5"],["Bright white","#F8F8F6"],["Cream","#EFE6D2"],["Ivory","#F6F0E1"],["Oatmeal","#D8CBB0"],["Stone","#BDB39E"],["Bone","#E3DACB"],
    ["Khaki","#B8A67E"],["Tan","#C8A27A"],["Camel","#B98A56"],["Cognac","#9A5B2E"],["Caramel","#B5763C"],["Taupe","#8B7D70"],["Mushroom","#A39689"],["Mocha","#7A5C48"],
    ["Chocolate","#4E3527"],["Espresso","#3A2A22"],["Chestnut","#6E3B26"],["Walnut","#5C4033"],["Sand","#D9C4A0"],
    ["True navy","#1F2A44"],["Midnight","#191E33"],["Ink blue","#22305E"],["Sapphire","#1F4E8C"],["Royal blue","#2F4BB0"],["Cobalt","#2C4FA3"],["French blue","#3D6BB3"],
    ["Cornflower","#6A8FD6"],["Sky blue","#8CB8E0"],["Powder blue","#B7CBE0"],["Dusty blue","#7D93AD"],["Slate blue","#5B7290"],["Steel blue","#4A7BA6"],["Denim","#4A6A8F"],
    ["Light denim","#8AA6C4"],["Cerulean","#2F7FB8"],["Ocean blue","#1F6A9A"],["Prussian blue","#1B3A57"],["Petrol","#2D4F5A"],["Indigo","#2E2F6E"],
    ["Deep teal","#1F5E63"],["Teal","#1F7A7A"],["Warm turquoise","#1F8A80"],["Aqua","#6CC2B6"],["Seafoam","#9CC9BA"],["Mint","#B9DCC6"],["Spearmint","#7FBFA0"],
    ["Emerald","#146B4F"],["Kelly green","#2E8B4A"],["Leaf green","#5E9C4A"],["Forest green","#2F4A35"],["Hunter green","#355E3B"],["Bottle green","#1E3D2F"],["Pine","#24443A"],
    ["Olive","#6B6A3A"],["Army green","#4B5320"],["Moss","#6E7A3E"],["Sage","#9AA88A"],["Eucalyptus","#7F9C8E"],["Pistachio","#B6C98F"],["Chartreuse","#C6CF4E"],
    ["Mustard","#C9A13B"],["Golden yellow","#E9B949"],["Butter yellow","#F1E2A6"],["Lemon","#F2D12E"],["Saffron","#E39B2D"],["Marigold","#E8A33D"],
    ["Rust","#A0522D"],["Burnt orange","#C0632B"],["Terracotta","#B86A4B"],["Orange","#E8822A"],["Apricot","#F0A878"],["Peach","#F4B89A"],["Coral","#E07A5F"],["Salmon","#E8907A"],
    ["Tomato red","#C7372F"],["Cherry red","#B5202A"],["True red","#C1272D"],["Brick","#9A4A3A"],["Burgundy","#6A2433"],["Oxblood","#5A1F2B"],["Wine","#5A1F2B"],["Cranberry","#8E2A3E"],
    ["Raspberry","#A0566A"],["Rose","#C48CA0"],["Dusty pink","#C99A9E"],["Blush","#E8C4C0"],["Hot pink","#E0507E"],["Fuchsia","#C2338E"],["Mauve","#9C7A8A"],["Dusty rose","#B8848A"],
    ["Plum","#5A3550"],["Aubergine","#3E2340"],["Purple","#5B3A8E"],["Violet","#7A5CB8"],["Lavender","#B8A9CF"],["Lilac","#C7B3D9"],["Orchid","#B07CB0"],
    ["Olive drab","#5E5B3A"],["Bronze","#8A6A3A"],["Gold","#B8913F"],["Pewter","#8A8D8F"],["Silver","#C4C6C8"],["Ecru","#D9CDB4"],["Putty","#B5A892"],["Fawn","#C4A484"],
    ["Cinnamon","#8C4F2B"],["Paprika","#A83A26"],["Pumpkin","#D2691E"],["Ochre","#C08A2D"],["Turquoise","#2FB5A8"],["Jade","#3E8E6E"],["Spruce","#2D5049"],["Smoke blue","#6F8597"],
    ["Navy blazer","#262F4A"],["Storm","#4F5A66"],["Fog","#C9CCCB"],["Chambray","#7A93B3"],["Marine","#24427A"],["Ultramarine","#3A47C4"],["Electric blue","#2D6FE6"],["Neon green","#5BE34A"],
  ];
  // sRGB <-> CIE Lab (D65)
  const toLin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const fromLin = (c) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)));
  const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rgbHex = (r) => "#" + r.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116), fi = (t) => (t * t * t > 216 / 24389 ? t * t * t : (116 * t - 16) / (24389 / 27));
  function lab(hex) {
    const [r, g, b] = hexRGB(hex).map(toLin);
    const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
    const fx = f(X), fy = f(Y), fz = f(Z); return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  function hexFromLab([L, a, b]) {
    const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200, X = fi(fx) * 0.95047, Y = fi(fy), Z = fi(fz) * 1.08883;
    return rgbHex([3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z].map(fromLin));
  }
  const C = (l) => Math.hypot(l[1], l[2]), H = (l) => (Math.atan2(l[2], l[1]) * 180 / Math.PI + 360) % 360, dE = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const hueDiff = (p, q) => { const d = Math.abs(p - q) % 360; return d > 180 ? 360 - d : d; };
  const lum = (hex) => { const [r, g, b] = hexRGB(hex).map(toLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (x, y) => { const a = lum(x), b = lum(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const mix = (x, y, t) => rgbHex(hexRGB(x).map((v, i) => Math.round(v + (hexRGB(y)[i] - v) * t)));
  const shade = (hex, dL) => { const l = lab(hex); l[0] = Math.min(98, Math.max(4, l[0] + dL)); return hexFromLab(l); };
  const rgbStr = (hex) => hexRGB(hex).join(",");
  const g = (x, s) => Math.exp(-(x * x) / (2 * s * s));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const cv = (v) => [v[0] * 100 / 255, v[1] - 128, v[2] - 128];   // OpenCV 8-bit Lab to CIE Lab

  // Read a person: depth, contrast, undertone and clarity from their skin, hair and eye colors.
  function read(colors) {
    const skin = cv(colors.skin), hair = cv(colors.hair), eye = cv(colors.eye);
    const contrast = skin[0] - hair[0], sh = H(skin);
    const warmth = clamp((sh - 50) / 7, -1, 1) * 0.8 + clamp((H(hair) - 60) / 30, -1, 1) * 0.2 * (C(hair) > 4 ? 1 : 0);
    const clarity = clamp(((C(eye) + C(hair)) / 2) / 25, 0, 1);
    return { skin, hair, eye, depth: hair[0], contrast, warmth, clarity, skinHue: sh };
  }
  // weights tuned so Caleb's own coloring reproduces his hand-made palette (navy and petrol, oxblood, espresso, forest green, emerald, olive)
  function scoreColor(p, l) {
    const targetL = 18 + 0.6 * p.depth + (p.contrast < 30 ? 15 : 0), cL = g(l[0] - targetL, 14);
    const targetC = 10 + 26 * p.clarity + 12 * clamp(p.contrast / 60, 0, 1), cC = g(C(l) - targetC, 22);
    const temp = C(l) < 8 ? 0 : clamp(l[2] / C(l), -1, 1) * Math.min(1, C(l) / 20), cT = 1 - Math.abs(temp - p.warmth) * 0.5;
    const echo = C(l) > 12 && C(p.eye) > 3 ? Math.max(0, 1 - hueDiff(H(l), H(p.eye)) / 40) * clamp(C(p.eye) / 10, 0.3, 1) : 0;   // colors that echo their eyes
    const comp = C(l) > 12 ? Math.max(0, 1 - hueDiff(H(l), (p.skinHue + 180) % 360) / 45) * clamp(p.contrast / 50, 0, 1) : 0;   // the opposite of their skin tone, which sets it off
    const darkNeutral = C(l) < 14 && l[0] < 30 ? 1 : 0;
    const blend = dE(l, p.skin) < 15 ? 0.3 : 0;   // too close to their skin tone blends in at the face
    return 0.38 * cL + 0.2 * cC + 0.26 * cT + 0.18 * echo + 0.18 * comp + 0.08 * darkNeutral - blend;
  }
  function build(colors) {
    const p = read(colors), all = COLORS.map(([n, h]) => ({ n, h, l: lab(h) })).map((c) => ({ ...c, s: scoreColor(p, c.l) }));
    const light = all.filter((c) => c.l[0] > 88 && C(c.l) < 10).map((c) => ({ ...c, s: 1 - Math.abs(clamp(c.l[2] / Math.max(C(c.l), 1e-6), -1, 1) * Math.min(1, C(c.l) / 6) - clamp(p.warmth * 2.5, -1, 1)) })).sort((a, b) => b.s - a.s)[0];
    const pool = all.filter((c) => c !== light && !(c.l[0] > 88 && C(c.l) < 10)).sort((a, b) => b.s - a.s);
    const picks = [];
    for (const c of pool) { if (picks.length >= 9) break; if (picks.every((q) => dE(q.l, c.l) >= 20 && q.n !== c.n)) picks.push(c); }
    const core = picks.slice(0, 4), support = [...picks.slice(4), light].filter(Boolean);
    // app colors from their own picks
    // text and buttons: their darkest, most neutral color (so it reads like ink); accent: the rich color that best sets off their skin
    const darks = picks.filter((c) => c.l[0] < 32).sort((a, b) => (C(a.l) + 0.5 * a.l[0]) - (C(b.l) + 0.5 * b.l[0]));
    // no dark in the palette: deepen their most neutral color
    let plum = (darks[0] || [...picks].sort((a, b) => C(a.l) - C(b.l))[0]).h; if (lab(plum)[0] > 30) plum = shade(plum, 22 - lab(plum)[0]);
    const compOf = (c) => Math.max(0, 1 - hueDiff(H(c.l), (p.skinHue + 180) % 360) / 45);
    const accentFrom = (list) => list.filter((c) => C(c.l) >= 10 && c.l[0] >= 22 && c.l[0] <= 62 && c.h !== plum).sort((a, b) => (C(b.l) + 80 * compOf(b)) - (C(a.l) + 80 * compOf(a)))[0];
    const accentC = accentFrom(picks.slice(0, 4)) || accentFrom(picks) || picks.find((c) => C(c.l) >= 12) || picks[0];   // from their core four when possible
    let dusk = accentC.h; const coral = shade(dusk, 18);
    const goodC = picks.find((c) => C(c.l) >= 10 && H(c.l) >= 100 && H(c.l) <= 200 && c !== accentC);
    const badC = picks.find((c) => C(c.l) >= 15 && (H(c.l) <= 60 || H(c.l) >= 340));
    const cream = light ? light.h : "#F3EEE3";
    const good = goodC ? goodC.h : shade(dusk, -6), bad = badC ? badC.h : "#9A4A3A";
    const ink = shade(plum, -5), muted = mix(plum, cream, 0.42);
    // readability: text on the page, light text on buttons and on the welcome color
    if (ratio(ink, cream) < 7 || ratio(cream, plum) < 7) return null;
    if (ratio(cream, dusk) < 3) dusk = shade(dusk, -(lab(dusk)[0] - 42));
    if (ratio(cream, dusk) < 3) return null;
    const second = picks.find((c) => c !== accentC && c !== goodC && C(c.l) >= 10) || accentC;
    const words = [p.contrast >= 40 ? "strong contrast between your hair and skin" : p.contrast >= 25 ? "medium contrast between your hair and skin" : "soft, low contrast between your hair and skin",
      p.warmth > 0.25 ? "a warm undertone" : p.warmth < -0.25 ? "a cool undertone" : "a neutral undertone", p.clarity > 0.55 ? "clear, vivid eyes and hair" : p.clarity < 0.3 ? "soft, blended eyes and hair" : "balanced eyes and hair"];
    const kind = (p.depth < 30 ? "deep, " : p.depth > 45 ? "light, " : "medium-depth, ") + (p.warmth > 0.25 ? "warm" : p.warmth < -0.25 ? "cool" : "neutral") + (p.clarity < 0.3 ? " and soft" : p.clarity > 0.55 ? " and clear" : "");
    const easy = [p.depth < 30 && p.contrast >= 35 ? "pastels" : p.depth > 45 ? "black and very heavy dark colors" : "stark black", p.warmth > 0.25 ? "icy blue-pinks" : p.warmth < -0.25 ? "orange and mustard" : null,
      p.clarity < 0.3 ? "neon brights" : p.clarity > 0.55 ? "greyed-out colors" : null, "colors right at your skin tone near your face"].filter(Boolean);
    const sentence = (a) => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0];
    return {
      exact: true, label: kind, why: "You have " + sentence(words) + ". These are the colors that work hardest for you.",
      core: core.map((c) => [c.n, c.h]), support: support.map((c) => [c.n, c.h]), easy: sentence(easy).replace(/^./, (m) => m.toUpperCase()),
      t: { cream, plum, ink, muted, coral, dusk, good, bad, intro: dusk, glow: rgbStr(coral), line: rgbStr(plum) },
      roles: { mist: rgbStr(mix(coral, cream, 0.45)), sage: rgbStr(mix(good, cream, 0.45)), accentLight: rgbStr(coral), teal: rgbStr(second.h), green: rgbStr(good), accent: rgbStr(dusk), warm: rgbStr(bad), deep: rgbStr(shade(dusk, -10)) },
      base: [cream, mix(cream, good, 0.12), mix(cream, good, 0.38), mix(second.h, plum, 0.45), mix(plum, "#000000", 0.12), mix(plum, "#000000", 0.4)],
      read: { depth: Math.round(p.depth), contrast: Math.round(p.contrast), warmth: Math.round(p.warmth * 100) / 100, clarity: Math.round(p.clarity * 100) / 100 },
    };
  }
  window.FriendPalette = { build, read, lab };
})();
