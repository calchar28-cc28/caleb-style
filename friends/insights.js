// The learning voice: what your own picks say, said quietly and only once there's real evidence.
// Under 15 saved items it stays silent. From 15, a short note sits under the "Top picks" heading, next to the picks that show it:
// on All, the color running through your top picks and their warm or cool lean ("Mostly deep blues, leaning cool");
// on Bottoms, the cut that keeps winning ("Mostly straight-leg fits"). If nothing clearly stands out, there's no note.
// Everything comes from your saved picks: the main color of each top pick (read from its thumbnail) and the reasons it scored well.
(function () {
  "use strict";
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LINE_AT = 15, CKEY = "friendstyle.pickColors.v1";
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

  // ---------- color: sRGB <-> CIE Lab ----------
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const fLab = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  function rgbLab(r, g, b) {
    r = lin(r); g = lin(g); b = lin(b);
    const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
    const fx = fLab(x), fy = fLab(y), fz = fLab(z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  function labHex([L, a, b]) {
    const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200, inv = (t) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
    const x = inv(fx) * 0.95047, y = inv(fy), z = inv(fz) * 1.08883;
    const g = (c) => { c = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; return Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, "0"); };
    return "#" + g(3.2406 * x - 1.5372 * y - 0.4986 * z) + g(-0.9689 * x + 1.8758 * y + 0.0415 * z) + g(0.0557 * x - 0.2040 * y + 1.0570 * z);
  }
  const C = (l) => Math.hypot(l[1], l[2]), H = (l) => (Math.atan2(l[2], l[1]) * 180 / Math.PI + 360) % 360;

  // the item's main color, read from its thumbnail: background (the outer ring) and near-white set aside, then the median
  async function thumbLab(src) {
    if (!src || !String(src).startsWith("data:image/")) return null;
    const img = new Image(); img.src = src; await img.decode();
    const N = 40, k = document.createElement("canvas"); k.width = k.height = N;
    const x = k.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, N, N);
    const d = x.getImageData(0, 0, N, N).data, px = (i, j) => { const o = (j * N + i) * 4; return [d[o], d[o + 1], d[o + 2]]; };
    let br = 0, bg = 0, bb = 0, bn = 0;
    for (let i = 0; i < N; i++) for (const j of [0, 1, N - 2, N - 1]) { for (const [p, q] of [[i, j], [j, i]]) { const c = px(p, q); br += c[0]; bg += c[1]; bb += c[2]; bn++; } }
    const back = rgbLab(br / bn, bg / bn, bb / bn), keep = [];
    for (let j = 5; j < N - 5; j++) for (let i = 5; i < N - 5; i++) {
      const l = rgbLab(...px(i, j));
      if (Math.hypot(l[0] - back[0], l[1] - back[1], l[2] - back[2]) < 12) continue;
      if (l[0] > 93 && C(l) < 5) continue;
      keep.push(l);
    }
    if (keep.length < 180) return null;   // too little of the item to read
    const med = (k2) => { const v = keep.map((l) => l[k2]).sort((a, b) => a - b); return v[v.length >> 1]; };
    return [med(0), med(1), med(2)].map((v) => Math.round(v * 10) / 10);
  }
  async function colorsFor(items) {
    const cache = store.get(CKEY, {}); let changed = false;
    for (const g of items) {
      if (g.id in cache) continue;
      try { cache[g.id] = await thumbLab(g.thumb); } catch { cache[g.id] = null; }
      changed = true;
    }
    if (changed) store.set(CKEY, cache);
    return cache;
  }

  // ---------- naming a color family ----------
  function family(l) {
    const [L] = l, c = C(l), h = H(l);
    if (c < 8) return L < 25 ? "black" : L < 78 ? "grey" : "white";
    if (h < 40 || h >= 345) return L > 62 ? "pink" : "red";
    if (h < 100) { if (L < 52) return "brown"; if (c < 26) return "beige"; return h < 70 ? "orange" : "yellow"; }
    if (h < 170) return "green";
    if (h < 220) return "teal";
    if (h < 300) return "blue";
    return "purple";
  }
  const PLURAL = { black: "blacks", grey: "greys", white: "whites and creams", pink: "pinks", red: "reds", brown: "browns", beige: "beiges and tans",
    orange: "oranges", yellow: "yellows", green: "greens", teal: "teals", blue: "blues", purple: "purples" };
  const DEEP = { blue: "deep blues", green: "deep greens", red: "deep reds", purple: "deep purples", brown: "deep browns" };
  const CUT = { skinny: "skinny fits", slim: "slim fits", straight: "straight-leg fits", relaxed: "relaxed fits", wide: "wide-leg fits" };

  // ---------- what the picks show ----------
  async function observe(groups) {
    const items = groups.filter((g) => (g.kind || "item") === "item");
    if (items.length < LINE_AT) return { n: items.length, list: [] };
    const top = items.slice(0, Math.max(6, Math.min(12, Math.round(items.length * 0.25)))).filter((g) => g.s >= 70);
    const cache = await colorsFor(top), list = [];
    const labs = top.map((g) => ({ g, l: cache[g.id] })).filter((x) => x.l);
    if (labs.length >= 5) {
      // one color family runs through the top picks
      const fam = {}; labs.forEach((x) => { const f = family(x.l); (fam[f] = fam[f] || []).push(x.l); });
      const [f, ls] = Object.entries(fam).sort((a, b) => b[1].length - a[1].length)[0];
      const share = ls.length / labs.length;
      if (ls.length >= 3 && share >= 0.4) {
        const avg = [0, 1, 2].map((k) => ls.reduce((t, l) => t + l[k], 0) / ls.length);
        const deep = DEEP[f] && ls.filter((l) => l[0] < 38).length / ls.length >= 0.6;
        list.push({ kind: "color", w: share, hex: labHex(avg), text: deep ? DEEP[f] : PLURAL[f] });
      }
      // a warm or cool lean across the colorful ones
      const chroma = labs.filter((x) => C(x.l) >= 10), warm = chroma.filter((x) => { const h = H(x.l); return h < 100 || h >= 330; }).length;
      const cool = chroma.filter((x) => { const h = H(x.l); return h >= 150 && h < 300; }).length;
      if (warm + cool >= 4) { const w = Math.max(warm, cool) / (warm + cool); if (w >= 0.75) list.push({ kind: "lean", w: w * 0.9, text: warm > cool ? "warm" : "cool" }); }
    }
    // a cut that keeps winning for pants
    const cuts = {};
    items.filter((g) => g.b && g.s >= 70 && g.why && Array.isArray(g.why.good)).forEach((g) => {
      for (const t of g.why.good) { const m = /^(\w+) leg, a cut that suits you$/i.exec(t); if (m) { const c = m[1].toLowerCase(); cuts[c] = (cuts[c] || 0) + 1; } }
    });
    const cutTotal = Object.values(cuts).reduce((a, b) => a + b, 0);
    const bestCut = Object.entries(cuts).sort((a, b) => b[1] - a[1])[0];
    if (bestCut && CUT[bestCut[0]] && bestCut[1] >= 2 && bestCut[1] / cutTotal >= 0.5) list.push({ kind: "cut", w: 0.45 + 0.3 * (bestCut[1] / cutTotal), text: CUT[bestCut[0]] });
    list.sort((a, b) => b.w - a.w);
    return { n: items.length, list };
  }

  // ---------- the quiet note under "Top picks" ----------
  let seq = 0;
  async function paint(groups, ctx) {
    const mine = ++seq;
    const h = document.querySelector("#list h3.sec:not(.rest)");
    const want = h && ctx && ctx.sortBy === "s" && (ctx.filter === "All" || ctx.filter === "Bottoms");
    if (!want) return;
    const o = await observe(groups); if (mine !== seq || !h.isConnected || h.nextElementSibling?.classList.contains("say")) return;
    const get = (k) => o.list.find((x) => x.kind === k);
    let text = "", dot = "";
    if (ctx.filter === "Bottoms") { const c = get("cut"); if (c) text = "Mostly " + c.text; }
    else {
      const c = get("color"), l = get("lean");
      if (c) { text = "Mostly " + c.text + (l ? ", leaning " + l.text : ""); dot = c.hex; }
      else if (l) text = "Leaning " + l.text;
    }
    if (!text) return;
    const p = document.createElement("p"); p.className = "say";
    p.innerHTML = (dot ? `<i style="background:${esc(dot)}"></i>` : "") + esc(text);
    h.after(p);
  }

  const css = document.createElement("style");
  css.textContent = `#list h3.sec+.say{display:flex;align-items:center;gap:8px;margin:-4px 0 10px 2px;font-size:15px;color:var(--muted)}
#list h3.sec+.say i{width:12px;height:12px;border-radius:50%;flex:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)}`;
  document.head.appendChild(css);

  window.FriendInsights = { observe, paint, family };
})();
// the picks list may have drawn before this file loaded
setTimeout(() => { try { if (typeof window.render === "function") window.render(); } catch {} }, 0);
