// The learning voice: what your own picks say, said quietly and only once there's real evidence.
// Under 15 saved items it stays silent. From 15, a short note sits right under the "My picks" title, about all your pieces:
// on All, the color running through them and their warm or cool lean, with your top three colors as dots ("Mostly deep blues,
// leaning cool"); on Bottoms, the cut that keeps winning ("Mostly straight-leg fits"). Tapping it opens your top 3 colors and how
// much of your palette shows up in your picks. If nothing clearly stands out, the note says less or nothing.
// Colors come from each item's thumbnail (its real color: whites, greys and shadows don't count; shoes skip the sole).
(function () {
  "use strict";
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LINE_AT = 15, CKEY = "friendstyle.pickColors.v2";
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

  // read an item's colors from its thumbnail: the background (the outer ring) and near-white set aside.
  // main: the median of everything left. accent: the item's real color, from its biggest run of colorful pixels (whites, greys
  // and shadows don't count, since photos can't tell them apart). Shoes skip the bottom of the shoe, so a gum sole doesn't count.
  async function thumbColors(src, shoe) {
    if (!src || !String(src).startsWith("data:image/")) return null;
    const img = new Image(); img.src = src; await img.decode();
    const N = 64, k = document.createElement("canvas"); k.width = k.height = N;
    const x = k.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, N, N);
    const d = x.getImageData(0, 0, N, N).data, px = (i, j) => { const o = (j * N + i) * 4; return [d[o], d[o + 1], d[o + 2]]; };
    let br = 0, bg = 0, bb = 0, bn = 0;
    for (let i = 0; i < N; i++) for (const j of [0, 1, N - 2, N - 1]) { for (const [p, q] of [[i, j], [j, i]]) { const c = px(p, q); br += c[0]; bg += c[1]; bb += c[2]; bn++; } }
    const back = rgbLab(br / bn, bg / bn, bb / bn), keep = [];
    for (let j = 6; j < N - 6; j++) for (let i = 6; i < N - 6; i++) {
      const l = rgbLab(...px(i, j));
      if (Math.hypot(l[0] - back[0], l[1] - back[1], l[2] - back[2]) < 12) continue;
      if (l[0] > 93 && C(l) < 5) continue;
      keep.push({ l, j });
    }
    if (keep.length < 400) return null;   // too little of the item to read
    let use = keep;
    if (shoe) { let top = N, bot = 0; keep.forEach((q) => { top = Math.min(top, q.j); bot = Math.max(bot, q.j); }); const cut = top + (bot - top) * 0.7; use = keep.filter((q) => q.j < cut); }
    const med = (arr, k2) => { const v = arr.map((q) => q.l[k2]).sort((a2, b2) => a2 - b2); return v[v.length >> 1]; };
    const mid = (arr) => [0, 1, 2].map((k2) => Math.round(med(arr, k2) * 10) / 10);
    const main = mid(keep);
    // the item's real color: the 30-degree hue band holding the most colorful pixels, if there's enough of it
    const colorful = use.filter((q) => C(q.l) >= 12), bins = {};
    colorful.forEach((q) => { const b2 = Math.floor(H(q.l) / 30); (bins[b2] = bins[b2] || []).push(q); });
    const best = Object.values(bins).sort((a2, b2) => b2.length - a2.length)[0];
    const accent = best && best.length >= Math.max(40, use.length * 0.08) ? mid(best) : null;
    return { main, accent };
  }
  async function colorsFor(items) {
    const cache = store.get(CKEY, {}); let changed = false;
    for (const g of items) {
      if (g.id in cache) continue;
      try { cache[g.id] = await thumbColors(g.thumb, g.cat === "Shoes"); } catch { cache[g.id] = null; }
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
    const cache = await colorsFor(items), list = []; let famList = [];
    // across all your pieces, not just the top ones
    const read = items.filter((g) => cache[g.id]), labs = read.filter((g) => cache[g.id].accent).map((g) => ({ g, l: cache[g.id].accent }));
    if (labs.length >= 4 && labs.length >= read.length * 0.4) {
      // one color family runs through your pieces
      const fam = {}; labs.forEach((x) => { const f = family(x.l); (fam[f] = fam[f] || []).push(x.l); });
      const fams = Object.entries(fam).sort((a, b) => b[1].length - a[1].length);
      famList = fams.map(([f2, ls2]) => { const avg = [0, 1, 2].map((k) => ls2.reduce((t, l) => t + l[k], 0) / ls2.length);
        const deep = DEEP[f2] && ls2.filter((l) => l[0] < 38).length / ls2.length >= 0.6; return { name: deep ? DEEP[f2] : PLURAL[f2], n: ls2.length, hex: labHex(avg) }; });
      const [f, ls] = fams[0];
      const share = ls.length / labs.length;
      if (ls.length >= 3 && share >= 0.35) {
        const avg = [0, 1, 2].map((k) => ls.reduce((t, l) => t + l[k], 0) / ls.length);
        const deep = DEEP[f] && ls.filter((l) => l[0] < 38).length / ls.length >= 0.6;
        list.push({ kind: "color", w: share, hex: labHex(avg), text: deep ? DEEP[f] : PLURAL[f] });
      }
      // a warm or cool lean across the colorful ones
      const chroma = labs.filter((x) => C(x.l) >= 10), warm = chroma.filter((x) => { const h = H(x.l); return h < 100 || h >= 330; }).length;
      const cool = chroma.filter((x) => { const h = H(x.l); return h >= 150 && h < 300; }).length;
      if (warm + cool >= 4) { const w = Math.max(warm, cool) / (warm + cool); if (w >= 0.7) list.push({ kind: "lean", w: w * 0.9, text: warm > cool ? "warm" : "cool" }); }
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
    const neutrals = top.filter((g) => cache[g.id] && !cache[g.id].accent).length;
    // across all your pieces: your top colors right now, and how much of your palette shows up
    const allFam = {}; items.forEach((g) => { const c = cache[g.id]; if (c && c.accent) { const f = family(c.accent); (allFam[f] = allFam[f] || []).push(c.accent); } });
    const top3 = Object.entries(allFam).sort((a, b) => b[1].length - a[1].length).slice(0, 3).map(([f2, ls2]) => {
      const avg = [0, 1, 2].map((k) => ls2.reduce((t, l) => t + l[k], 0) / ls2.length), deep = DEEP[f2] && ls2.filter((l) => l[0] < 38).length / ls2.length >= 0.6;
      return { name: deep ? DEEP[f2] : PLURAL[f2], n: ls2.length, hex: labHex(avg) }; });
    let palette = [];
    const T = window.THEME, FP = window.FriendPalette;
    if (T && FP && FP.lab) {
      palette = [...(T.core || []), ...(T.support || [])].filter((c) => c && /^#[0-9a-f]{6}$/i.test(c[1])).map(([nm, hx]) => ({ name: nm, hex: hx, lab: FP.lab(hx), n: 0 }));
      items.forEach((g) => { const c = cache[g.id]; const l = c && (c.accent || c.main); if (!l || !palette.length) return;
        let best = null, bd = 1e9; for (const q of palette) { const dd = Math.hypot(l[0] - q.lab[0], l[1] - q.lab[1], l[2] - q.lab[2]); if (dd < bd) { bd = dd; best = q; } }
        if (bd < 20) best.n++; });
    }
    return { n: items.length, list, families: famList, neutrals, topN: top.length, top3, palette, read: items.filter((g) => cache[g.id] && cache[g.id].accent).length };
  }

  // ---------- the quiet note under the My picks title, which opens your colors ----------
  let seq = 0;
  async function paint(groups, ctx) {
    const mine = ++seq, title = document.getElementById("picksTitle") || document.querySelector("#picks h2");
    if (!title || !ctx) return;
    let btn = document.getElementById("picksSay");
    if (!btn) { btn = document.createElement("button"); btn.type = "button"; btn.id = "picksSay"; btn.className = "say"; title.after(btn); }   // right under "My picks", above Pieces / Outfits
    const o = await observe(groups); if (mine !== seq) return;
    const get = (k) => o.list.find((x) => x.kind === k);
    let text = "";
    if (ctx.filter === "Bottoms") { const c = get("cut"); if (c) text = "Mostly " + c.text; }
    else if (ctx.filter === "All") {
      const c = get("color"), l = get("lean");
      if (c) text = "Mostly " + c.text + (l ? ", leaning " + l.text : "");
      else if (l) text = "Leaning " + l.text;
      else if (o.top3 && o.top3.length) text = "Your top colors";
    }
    btn.hidden = !text; if (!text) return;
    // your top three colors as little overlapping dots after the words, like the My colors button
    const dots = ctx.filter !== "All" ? "" : (o.top3 || []).map((q) => `<i style="background:${esc(q.hex)}"></i>`).join("");
    btn.innerHTML = `<span>${esc(text)}</span>${dots ? `<em class="dots" aria-hidden="true">${dots}</em>` : ""}<b aria-hidden="true">›</b>`;
    btn.onclick = () => open(o);
  }

  // your top 3 colors right now, and the palette colors you've barely picked yet
  function open(o) {
    let d = document.getElementById("colorsSheet");
    if (!d) { d = document.createElement("dialog"); d.className = "sheet"; d.id = "colorsSheet"; d.innerHTML = `<form method="dialog"></form>`; document.body.appendChild(d);
      d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); }
    const f = d.querySelector("form"), pal = (o.palette || []).slice().sort((a, b) => b.n - a.n), low = pal.slice(-3).reverse();   // most picked first; the three least picked get the nudge
    const lean = o.list.find((x) => x.kind === "lean"), cut = o.list.find((x) => x.kind === "cut");
    const nm = (q) => q.name.charAt(0).toLowerCase() + q.name.slice(1);
    const list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
    f.innerHTML = `<div tabindex="-1" autofocus style="outline:none"></div>
      <h3>Your top <em>colors</em></h3>
      <p class="note cs-sub">From the ${o.read} of your ${o.n} pieces with a clear color.${lean ? " Leaning " + esc(lean.text) + "." : ""}</p>
      <div class="cs-top">${(o.top3 || []).map((q, i) => `<div><span style="background:${esc(q.hex)}"></span><strong>${i + 1} · ${esc(q.name.charAt(0).toUpperCase() + q.name.slice(1))}</strong><small>${q.n} piece${q.n === 1 ? "" : "s"}</small></div>`).join("")}</div>
      ${cut ? `<p class="note">Pants: mostly ${esc(cut.text)}.</p>` : ""}
      ${pal.length ? `<h3 style="margin-top:6px">Your <em>palette</em> in your picks</h3>
      <div class="cs-pal">${pal.map((q) => `<div><span style="background:${esc(q.hex)}"></span><small>${esc(q.name)}</small><b>${q.n}</b></div>`).join("")}</div>
      ${low.length ? `<p class="cs-nudge">${low.every((q) => q.n <= 1) ? "Barely in your picks yet" : "Least in your picks so far"}: ${esc(list(low.map(nm)))}. Worth a look next time you're shopping.</p>` : ""}` : ""}
      <div class="btns" style="grid-template-columns:1fr;padding-bottom:calc(env(safe-area-inset-bottom) + 16px)"><button type="button" class="solid" id="csClose">Close</button></div>`;
    f.querySelector("#csClose").onclick = () => d.close();
    if (!d.open) d.showModal();
  }

  const css = document.createElement("style");
  css.textContent = `#picksSay[hidden]{display:none}
#picksSay{display:flex;align-items:center;gap:8px;margin:6px 0 4px 2px;padding:0;min-height:0;background:none;box-shadow:none;font:inherit;font-size:15px;color:var(--muted);text-align:left;cursor:pointer}
#picksSay .dots{display:inline-flex;font-style:normal;margin-left:2px}
#picksSay .dots i{width:18px;height:18px;border-radius:50%;flex:none;box-shadow:0 0 0 2px var(--cream)}
#picksSay .dots i+i{margin-left:-5px}
#picksSay b{font-weight:400;font-size:19px;line-height:1;margin-left:2px}
#colorsSheet form{gap:10px}
#colorsSheet h3{font-size:24px}
#colorsSheet .cs-sub{margin:-6px 0 0;font-size:15px}
#colorsSheet .cs-top{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
#colorsSheet .cs-top>div{display:grid;gap:3px;align-content:start}
#colorsSheet .cs-top span{width:100%;aspect-ratio:1/.8;border-radius:16px;margin-bottom:4px;box-shadow:0 8px 20px rgba(0,0,0,.14),inset 0 0 0 1px rgba(0,0,0,.08)}
#colorsSheet .cs-top strong{font-weight:500;font-size:16px;line-height:1.2}#colorsSheet .cs-top small{color:var(--muted);font-size:14px}
#colorsSheet .cs-pal{display:grid;grid-template-columns:repeat(5,1fr);gap:10px 4px}
#colorsSheet .cs-pal div{display:grid;justify-items:center;gap:3px;text-align:center;font-size:12px;line-height:1.15;color:var(--muted)}
#colorsSheet .cs-pal span{width:38px;height:38px;border-radius:50%;box-shadow:0 5px 12px rgba(0,0,0,.14),inset 0 0 0 1px rgba(0,0,0,.08)}
#colorsSheet .cs-pal b{font-weight:500;color:var(--ink);font-size:14px}
#colorsSheet .cs-nudge{margin:0;font-size:16px;line-height:1.35;color:var(--ink)}`;
  document.head.appendChild(css);

  window.FriendInsights = { observe, paint, family };
})();
// the picks list may have drawn before this file loaded
setTimeout(() => { try { if (typeof window.render === "function") window.render(); } catch {} }, 0);
