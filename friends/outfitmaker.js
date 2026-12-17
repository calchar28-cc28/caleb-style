// Outfit builder: puts outfits together from your own picks (a top, bottoms and shoes) and ranks every combination.
// Unlocks once My picks has 5 tops, 5 bottoms and 5 shoes. Each outfit's score is an estimate from its pieces: their own
// scores, weighted by how close each sits to your face, plus how well they go together (colors, contrast, texture),
// blended the same way Outfit mode blends a whole-look photo. It only reads your picks; it never changes or removes one.
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NEED = 5, TOP = 25;   // the arrows step through your best 25; anything you build past that is "Your mix"
  const SLOTS = [{ cat: "Tops", label: "Top", w: .5 }, { cat: "Bottoms", label: "Bottoms", w: .3 }, { cat: "Shoes", label: "Shoes", w: .2 }];
  const SKEY = "friendstyle.swatch.v1";
  const isAre = (l) => (l === "Top" ? "is" : "are");
  const r1 = (x) => Math.round(x * 10) / 10;
  const thumbSrc = (t) => (t && String(t).startsWith("data:image/") ? esc(t) : "");

  // ---------- styles (built on the app's own card, sheet, pick-row and bar styles, so every look carries over) ----------
  const css = document.createElement("style");
  css.textContent = `
#obCard{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"t b" "s s";align-items:center;gap:8px 16px;padding:20px 20px 20px 26px}
#obCard.open{cursor:pointer}
#obCard h2{grid-area:t;font-size:36px;line-height:1.05;white-space:nowrap;overflow:hidden;padding-right:4px}
#obCard .obBtn{grid-area:b;display:flex;align-items:center;gap:6px;width:max-content;min-height:40px;padding:6px 14px;margin:0;font-weight:500;font-size:16px;color:var(--plum);background:rgba(255,255,255,.6);box-shadow:inset 0 0 0 1px var(--line);white-space:nowrap}
#obCard .obBtn::after{content:"›";font-size:22px;line-height:1;font-weight:400;margin-top:-2px}
#obCard .obLock{grid-area:b;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);white-space:nowrap}
#obCard .obSub{grid-area:s;margin:0;color:var(--muted);font-size:13.5px;line-height:1.3}
#obCard .obProg{grid-area:s;display:grid;gap:8px}
#obCard .obProg p{margin:0;color:var(--muted);font-size:13.5px;line-height:1.3}
#obCard .obMeters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#obCard .obM{display:grid;gap:4px;font-size:13.5px;color:var(--plum)}
#obCard .obM span{display:flex;justify-content:space-between;gap:4px;white-space:nowrap}
#obCard .obM i{display:block;height:6px;border-radius:99px;background:rgba(31,42,68,.1);overflow:hidden}
#obCard .obM b{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--coral),var(--dusk))}
#obCard .obM.done span{font-weight:700}
:root[data-look=romantic] #obCard,:root[data-look=dreamy] #obCard{padding:24px 20px 24px 32px}
:root[data-look=editorial] #obCard .obBtn{letter-spacing:.08em;font-size:13px;padding-left:10px;padding-right:10px}
#obSheet form{gap:10px;padding:16px 18px 0}
#obSheet .obHd{display:flex;align-items:center;justify-content:space-between;gap:10px}
#obSheet .obHd h3{margin:0;white-space:nowrap}
#obSheet .obNav{display:flex;align-items:center;gap:2px;font-size:15px;color:var(--muted);white-space:nowrap}
#obSheet .obNav button{min-height:38px;width:38px;padding:0;font-size:24px;line-height:1;background:rgba(255,255,255,.6);color:var(--plum);box-shadow:inset 0 0 0 1px var(--line)}
#obSheet .obNav span{min-width:6.4em;text-align:center;font-variant-numeric:tabular-nums}
#obSheet .obTop{display:flex;align-items:center;flex-wrap:wrap;gap:4px 16px}
#obSheet .obBig{font-family:var(--serif);font-size:60px;line-height:.95;color:var(--plum);font-variant-numeric:tabular-nums;white-space:nowrap}
#obSheet .obV{font-family:var(--serif);font-style:italic;font-size:26px;line-height:1.05;color:var(--plum)}
#obSheet .obV.gold{font-family:var(--sans);font-style:normal;font-weight:700;font-size:17px;color:#4A3006;padding:5px 14px 6px;border-radius:999px;background:linear-gradient(100deg,#D9A030 0%,#F3C95C 30%,#FFF1C4 50%,#F3C95C 70%,#D9A030 100%);box-shadow:0 0 0 1px rgba(160,110,20,.35),0 0 16px 1px rgba(246,190,70,.6)}
#obSheet .obV.gold::before{content:"★ "}
#obSheet .obEstRow{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:-4px 0 0;min-height:30px}
#obSheet .obEst{margin:0;font-size:13.5px;color:var(--muted);min-width:0}
#obSheet .obFirst{flex:none;min-height:30px;padding:0 12px;font-size:14px;font-weight:500;white-space:nowrap;color:var(--plum);background:rgba(255,255,255,.6);box-shadow:inset 0 0 0 1px var(--line)}
#obSheet .obRows{display:grid;gap:8px}
#obSheet .pk{grid-template-columns:60px minmax(0,1fr) auto;padding:7px 10px 7px 7px;text-align:left;width:100%;min-height:0;font-weight:400;color:var(--ink);border-radius:18px}
#obSheet .pk img{width:60px;height:60px}
#obSheet .pk .t{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#obSheet .pk .lb{display:block;font-size:12.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}
#obSheet .pk .p{display:block;font-size:26px}
#obSheet .pk .sw{display:block;font-size:13px;color:var(--muted);text-align:right;margin-top:3px;white-space:nowrap}
#obSheet .pk[aria-expanded=true]{background:rgba(255,255,255,.88);box-shadow:inset 0 0 0 1.5px rgba(var(--gc),.7)}
#obSheet .obStrip{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 6px;margin:-2px -2px 0;scrollbar-width:none;overscroll-behavior-x:contain}
#obSheet .obStrip::-webkit-scrollbar{display:none}
#obSheet .obStrip button{flex:none;display:grid;justify-items:center;gap:3px;width:70px;min-height:0;padding:5px 0 6px;border-radius:16px;background:rgba(255,255,255,.55);color:var(--plum);font-size:14px;font-weight:500;box-shadow:inset 0 0 0 1px var(--line)}
#obSheet .obStrip button img{width:56px;height:56px;object-fit:contain;background:#fff;border-radius:12px}
#obSheet .obStrip button[aria-pressed=true]{background:var(--plum);color:var(--cream);box-shadow:none}
#obSheet .obStrip button small{font-size:11.5px;font-weight:400;opacity:.8;margin-top:-3px}
#obSheet .obMatch .bar{margin-top:0;grid-template-columns:6.6em minmax(0,1fr) 2.2em}#obSheet .obMatch .bar span:first-child{white-space:nowrap}
#obSheet .obMatch .bar i b{transition:width .6s cubic-bezier(.2,.8,.2,1)}
#obSheet .obWhy{display:grid;gap:3px}
#obSheet .obWhy .why li{font-size:16px}
#obSheet .obWait{display:grid;justify-items:center;gap:6px;padding:30px 0 40px;color:var(--muted);font-size:16px;text-align:center}
#obSheet .foot{margin-top:0}
`;
  document.head.appendChild(css);

  // ---------- each pick's color and busyness, measured once from its small photo and kept on this phone ----------
  let SW = {}; try { SW = JSON.parse(localStorage.getItem(SKEY) || "{}") || {}; } catch {}
  const keepSW = () => { try { localStorage.setItem(SKEY, JSON.stringify(SW)); } catch {} };
  const swKey = (g) => g.ps[0].id;
  function pixelsOf(src) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); res(x.getImageData(0, 0, c.width, c.height)); };
      im.onerror = () => rej(new Error("photo didn't load")); im.src = src;
    });
  }
  async function measure(list, onStep) {
    let n = 0;
    for (const g of list) {
      const k = swKey(g); if (SW[k] || !thumbSrc(g.thumb)) continue;
      try { const d = await pixelsOf(g.thumb); const r = await window.StylePicks.swatch(d); if (r && r.sw) SW[k] = r.sw; } catch {}
      if (++n % 6 === 0) { keepSW(); onStep && onStep(); }
    }
    if (n) keepSW();
  }

  // ---------- your pieces, and every outfit they make ----------
  function pieces() {
    const all = (window.StylePicks && window.StylePicks.groups()) || [];
    return SLOTS.map((sl) => all.filter((g) => g.cat === sl.cat && g.kind !== "outfit"));
  }
  function scoreCombo(gs) {
    const P = window.FRIEND && window.FRIEND.profile;
    const whole = gs.reduce((t, g, i) => t + SLOTS[i].w * g.s, 0);
    const f = gs.reduce((t, g, i) => t + SLOTS[i].w * g.f, 0), v = gs.reduce((t, g, i) => t + SLOTS[i].w * g.v, 0);
    let tg = null;
    const sws = gs.map((g) => SW[swKey(g)]);
    if (P && P.coloring_lab && window.Pieces && sws.every(Boolean)) tg = window.Pieces.together(gs.map((g, i) => ({ label: SLOTS[i].label, color: sws[i].c, busy: sws[i].b })), P);
    const s = r1(tg ? .75 * whole + .25 * tg.score : whole);
    return { gs, s, whole, f, v, tg };
  }
  let RANKED = [], RKEY = "";
  function rank() {
    const [T, B, S] = pieces(), out = [];
    for (const t of T) for (const b of B) for (const sh of S) out.push(scoreCombo([t, b, sh]));
    out.sort((a, b) => b.s - a.s);
    RANKED = out; RKEY = "";
    return out;
  }
  const comboKey = (gs) => gs.map((g) => g.id).join("|");

  function why(o) {
    const good = [], bad = [], ps = o.gs.map((g, i) => ({ label: SLOTS[i].label, s: g.s })).sort((a, b) => b.s - a.s), best = ps[0], worst = ps[ps.length - 1], tg = o.tg;
    if (tg) {
      if (tg.pair >= .95) good.push("Colors pair well across the pieces"); else if (tg.pair < .7 && tg.worst) bad.push(`${tg.worst[0]} and ${tg.worst[1].toLowerCase()} clash in color`);
      if (tg.contrast >= .75) good.push("Light-to-dark contrast suits your face");
      else if (tg.contrast < .45) bad.push(tg.outfitC < tg.yours * .7 ? "Lower contrast than your face carries" : "More contrast than your face carries");
      if (tg.texture < 1) bad.push("Two busy textures fighting each other");
      else if (tg.nBusy === 1) good.push("One statement texture, the rest stays quiet");
    }
    if (best.s >= 75 && good.length < 3) good.push(`${best.label} ${isAre(best.label)} carrying it (${Math.round(best.s)})`);
    if (worst.s < 70 && best.s - worst.s >= 8) bad.unshift(`${worst.label} ${isAre(worst.label)} pulling this down (${Math.round(worst.s)})`);
    return { good: good.slice(0, 2), bad: bad.slice(0, 1) };
  }

  // ---------- the card: locked until there are enough pieces, then it opens the builder ----------
  function fit(el, min, step) { if (!el) return; el.style.fontSize = ""; let px = parseFloat(getComputedStyle(el).fontSize); while (el.scrollWidth > el.clientWidth + 1 && px > min) { px -= step; el.style.fontSize = px + "px"; } }
  function card() {
    if (!window.FRIEND || !window.FRIEND.profile || !$("picks")) return;
    let c = $("obCard");
    if (!c) {
      c = document.createElement("section"); c.className = "card"; c.id = "obCard";
      c.onclick = () => { if (c.classList.contains("open")) openBuilder(); };
    }
    if (c.nextElementSibling !== $("picks")) $("picks").before(c);   // always right above My picks, under Friends
    const ps = pieces(), have = ps.map((l) => l.length), open = have.every((n) => n >= NEED);
    c.classList.toggle("open", open);
    if (open) {
      const n = have[0] * have[1] * have[2];
      c.innerHTML = `<h2>Outfit <em>builder</em></h2><button type="button" class="obBtn">Build</button><p class="obSub">${n > TOP ? `Your top ${TOP} outfits, made from your picks` : "Your best outfits, made from your picks"}</p>`;
    } else {
      const left = ps.map((l, i) => [Math.max(0, NEED - l.length), SLOTS[i].cat.toLowerCase()]).filter(([k]) => k > 0);
      const txt = left.map(([k, w]) => `${k} more ${k === 1 ? w.replace(/s$/, "").replace("bottom", "pair of bottoms").replace("shoe", "pair of shoes") : w}`);
      const say = txt.length > 1 ? txt.slice(0, -1).join(", ") + " and " + txt[txt.length - 1] : txt[0];
      c.innerHTML = `<h2>Outfit <em>builder</em></h2><span class="obLock">Locked</span>
        <div class="obProg"><p>Save ${esc(say)} to unlock outfits made from your picks.</p><div class="obMeters">${SLOTS.map((sl, i) => {
          const k = Math.min(NEED, have[i]);
          return `<div class="obM${k >= NEED ? " done" : ""}"><span>${sl.cat}<em>${k >= NEED ? "✓" : `${k}/${NEED}`}</em></span><i><b style="width:${(100 * k) / NEED}%"></b></i></div>`;
        }).join("")}</div></div>`;
    }
    fit(c.querySelector("h2"), 24, 1);
  }

  // ---------- the builder sheet ----------
  let cur = null, openSlot = -1, busy = false;
  function sheet() {
    let d = $("obSheet");
    if (!d) {
      d = document.createElement("dialog"); d.className = "sheet compact"; d.id = "obSheet"; d.innerHTML = `<form method="dialog"></form>`; document.body.appendChild(d);
      d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
      d.addEventListener("close", () => document.documentElement.classList.remove("held"));
    }
    return d;
  }
  async function openBuilder() {
    if (busy) return; busy = true;
    const d = sheet(), f = d.querySelector("form");
    openSlot = -1;
    const [T, B, S] = pieces(), all = [...T, ...B, ...S], missing = all.filter((g) => !SW[swKey(g)] && thumbSrc(g.thumb));
    if (missing.length) {
      f.innerHTML = `<div class="obHd"><h3>Outfit <em>builder</em></h3></div><div class="obWait"><div class="spin"></div><span id="obProg">Looking over your pieces…</span></div>
        <div class="btns foot"><button class="soft" value="close">Close</button><button class="solid" type="button" disabled>Save outfit</button></div>`;
    }
    if (!d.open) { d.showModal(); document.documentElement.classList.add("held"); }
    try {
      if (missing.length) {
        for (let i = 0; i < 60 && !window.StylePicks.ready(); i++) await new Promise((r) => setTimeout(r, 500));   // wait for the scorer to start
        const total = missing.length;
        await measure(missing, () => { const el = $("obProg"); if (el) el.textContent = `Looking over your pieces… ${Math.min(total, total - all.filter((g) => !SW[swKey(g)] && thumbSrc(g.thumb)).length)} of ${total}`; });
      }
      rank();
      if (!RANKED.length) { d.close(); return; }
      cur = RANKED[0];   // every visit starts on your #1
      draw(true);
    } finally { busy = false; }
  }
  const rankOf = (o) => RANKED.findIndex((x) => comboKey(x.gs) === comboKey(o.gs));
  function savedAlready(o) {
    const k = comboKey(o.gs);
    return ((window.StylePicks.outfits && window.StylePicks.outfits()) || []).some((g) => g.ps.some((p) => Array.isArray(p.built) && p.built.join("|") === k));
  }
  function draw(fresh) {
    const d = sheet(), f = d.querySelector("form"), o = cur, i = rankOf(o), n = Math.min(TOP, RANKED.length), inTop = i >= 0 && i < n;
    const V = window.StylePicks.verdict(o.s), w = why(o), done = savedAlready(o);
    const strip = (si) => {
      const opts = pieces()[si].map((g) => { const gs = o.gs.slice(); gs[si] = g; return { g, c: RANKED.find((x) => comboKey(x.gs) === comboKey(gs)) }; }).filter((x) => x.c).sort((a, b) => b.c.s - a.c.s);
      return `<div class="obStrip" role="listbox" aria-label="Swap the ${SLOTS[si].label.toLowerCase()}">${opts.map(({ g, c }) => `<button type="button" data-sw="${esc(g.id)}" aria-pressed="${g.id === o.gs[si].id}" title="${esc(g.name)}"><img src="${thumbSrc(g.thumb)}" alt="">${c.s.toFixed(1)}</button>`).join("")}</div>`;
    };
    const rows = o.gs.map((g, si) => `<button type="button" class="pk" data-slot="${si}" aria-expanded="${openSlot === si}"><img src="${thumbSrc(g.thumb)}" alt=""><span><span class="lb">${SLOTS[si].label}</span><span class="t">${esc(g.name)}</span></span><span><span class="p">${g.s.toFixed(1)}</span><span class="sw">${openSlot === si ? "Done" : "Swap"}</span></span></button>${openSlot === si ? strip(si) : ""}`).join("");
    const tg = o.tg ? Math.round(o.tg.score) : null;
    const whyH = (w.good.length ? `<ul class="why good">${w.good.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "") + (w.bad.length ? `<ul class="why bad">${w.bad.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "");
    f.innerHTML = `<div class="obHd"><h3>Outfit <em>builder</em></h3><div class="obNav"><button type="button" data-go="-1" aria-label="Better outfit"${!inTop || i <= 0 ? " disabled" : ""}>‹</button><span>${inTop ? `#${i + 1} of ${n}` : "Your mix"}</span><button type="button" data-go="1" aria-label="Next outfit"${!inTop || i >= n - 1 ? " disabled" : ""}>›</button></div></div>
      <div class="obTop"><span class="obBig">${o.s.toFixed(1)}%</span><span class="obV${o.s >= 85 ? " gold" : ""}">${esc(V)}</span></div>
      <div class="obEstRow"><p class="obEst">An estimate from your picks' own scores</p>${i !== 0 ? `<button type="button" class="obFirst" data-first>Back to #1</button>` : ""}</div>
      <div class="obRows">${rows}</div>
      ${tg != null ? `<div class="obMatch"><div class="bar"><span>Pieces match</span><i><b style="width:${fresh ? 0 : tg}%" data-w="${tg}"></b></i><span>${tg}</span></div></div>` : ""}
      ${openSlot < 0 && whyH ? `<div class="obWhy">${whyH}</div>` : ""}
      <div class="btns foot"><button class="soft" value="close">Close</button><button class="solid" type="button" id="obSave"${done ? " disabled" : ""}>${done ? "Saved ✓" : "Save outfit"}</button></div>`;
    if (fresh) requestAnimationFrame(() => requestAnimationFrame(() => f.querySelectorAll(".obMatch b[data-w]").forEach((b) => (b.style.width = b.dataset.w + "%"))));
    const st = f.querySelector(".obStrip [aria-pressed=true]"); if (st) st.scrollIntoView({ block: "nearest", inline: "center" });
    f.onclick = (e) => {
      const go = e.target.closest("[data-go]"), sl = e.target.closest("[data-slot]"), sw = e.target.closest("[data-sw]"), sv = e.target.closest("#obSave");
      if (e.target.closest("[data-first]")) { cur = RANKED[0]; openSlot = -1; draw(false); }
      else if (go) { const j = Math.max(0, Math.min(Math.min(TOP, RANKED.length) - 1, rankOf(cur) + Number(go.dataset.go))); cur = RANKED[j]; draw(false); }
      else if (sw) { const si = openSlot, gs = cur.gs.slice(), g = pieces()[si].find((x) => x.id === sw.dataset.sw); if (!g) return; gs[si] = g; cur = RANKED.find((x) => comboKey(x.gs) === comboKey(gs)) || cur; draw(false); }
      else if (sl) { const si = Number(sl.dataset.slot); openSlot = openSlot === si ? -1 : si; draw(false); }
      else if (sv) save(sv);
    };
  }

  // A square photo for My outfits: each piece cut down to the item itself (no white margins), drawn from the sharp
  // full-size copy when this phone has one. The top fills the left side; bottoms and shoes stack on the right.
  const CV = 4;   // photo layout version, so outfits saved with an older layout get the new one
  const loadImg = (src) => new Promise((res) => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  function trim(im) {   // the box around everything that isn't the white background
    const k = Math.min(1, 300 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const o = (y * w + i) * 4; if (d[o] < 236 || d[o + 1] < 236 || d[o + 2] < 236) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 < 0) return { sx: 0, sy: 0, sw: im.naturalWidth, sh: im.naturalHeight };
    const p = 2; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(w - 1, x1 + p); y1 = Math.min(h - 1, y1 + p);
    return { sx: x0 / k, sy: y0 / k, sw: (x1 - x0 + 1) / k, sh: (y1 - y0 + 1) / k };
  }
  async function collage(gs) {
    const S = 720, pad = 20, gap = 14, c = document.createElement("canvas"); c.width = c.height = S;
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, S, S); x.imageSmoothingQuality = "high";
    const L = pad, R = S - pad, T = pad, B = S - pad, mid = Math.round(S * .58), cut = T + Math.round((B - T) * .6);
    const spots = [[L, T, mid - gap / 2 - L, cut - gap / 2 - T],              // top: upper left, where it's biggest
                   [mid + gap / 2, T, R - mid - gap / 2, B - T],               // bottoms: the whole right side, since they're tall
                   [L, cut + gap / 2, mid - gap / 2 - L, B - cut - gap / 2]];  // shoes: under the top, since they're wide
    const drawn = [];
    for (let i = 0; i < gs.length; i++) {
      const g = gs[i], hd = window.StylePicks.photo && g.hd ? await window.StylePicks.photo(g.hdId) : null;
      const im = (await loadImg(hd)) || (await loadImg(thumbSrc(g.thumb) ? g.thumb : null)); if (!im) continue;
      const t = trim(im), [bx, by, bw, bh] = spots[i], k = Math.min(bw / t.sw, bh / t.sh), w = t.sw * k, h = t.sh * k;
      // pull each piece toward the middle, so the three sit together instead of in their corners
      const dx = i === 1 ? bx : bx + bw - w, dy = i === 0 ? by + bh - h : i === 2 ? by : by + (bh - h) / 2;
      x.drawImage(im, t.sx, t.sy, t.sw, t.sh, dx, dy, w, h); drawn.push([dx, dy, dx + w, dy + h]);
    }
    if (!drawn.length) return c.toDataURL("image/jpeg", .9);
    // crop to the pieces with a small even border, kept square so it fills the photo spot in My outfits
    let x0 = Math.min(...drawn.map((b) => b[0])), y0 = Math.min(...drawn.map((b) => b[1])), x1 = Math.max(...drawn.map((b) => b[2])), y1 = Math.max(...drawn.map((b) => b[3]));
    const side = Math.max(x1 - x0, y1 - y0) + 2 * pad, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const out = document.createElement("canvas"); out.width = out.height = 600; const o = out.getContext("2d");
    o.fillStyle = "#fff"; o.fillRect(0, 0, 600, 600); o.imageSmoothingQuality = "high";
    o.drawImage(c, cx - side / 2, cy - side / 2, side, side, 0, 0, 600, 600);
    return out.toDataURL("image/jpeg", .9);
  }
  // outfits saved before this layout: redraw their photo once, as long as their pieces are still in My picks
  let upgrading = false;
  async function upgradeOld() {
    if (upgrading || !window.StylePicks.outfits) return; upgrading = true;
    try {
      const items = window.StylePicks.groups();
      for (const og of window.StylePicks.outfits()) for (const p of og.ps) {
        if (!Array.isArray(p.built) || (p.cv || 0) >= CV) continue;
        const gs = p.built.map((id) => items.find((g) => g.id === id)); if (gs.some((g) => !g)) continue;
        const thumb = await collage(gs); await window.StylePicks.save({ ...p, thumb, cv: CV });
      }
    } catch {} finally { upgrading = false; }
  }
  async function save(btn) {
    const o = cur; if (savedAlready(o)) return;
    btn.disabled = true; btn.textContent = "Saving…";
    try {
      const thumb = await collage(o.gs);
      const w = why(o);
      await window.StylePicks.save({
        id: "p" + Date.now().toString(36), name: o.gs.map((g) => g.name).join(" + "), cat: "Outfits", store: "", link: "",
        s: o.s, f: r1(o.f), v: r1(o.v), top: null, thumb, why: w, saved: Date.now(),
        cv: CV, kind: "outfit", pieces: o.gs.map((g, i) => ({ label: SLOTS[i].label, s: g.s, name: g.name })), tg: o.tg ? Math.round(o.tg.score) : null, whole: null, built: o.gs.map((g) => g.id),
      });
      btn.textContent = "Saved ✓"; window.StylePicks.toast("Saved to My outfits");
    } catch (err) { btn.disabled = false; btn.textContent = "Save outfit"; window.StylePicks.toast("Couldn't save: " + (err.message || err)); }
  }

  // ---------- keep the card in step with your picks ----------
  addEventListener("pickschanged", () => { card(); if (RANKED.length) RANKED = []; });
  const refit = () => fit(document.querySelector("#obCard h2"), 24, 1);
  addEventListener("resize", refit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
  // a new look brings new fonts and sizes: fit the title again once they're in
  new MutationObserver(() => { refit(); setTimeout(refit, 350); if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-look"] });
  card(); setTimeout(upgradeOld, 1500);
  // Friends adds its card just above My picks once it loads; keep this one between it and My picks
  new MutationObserver(() => { const c = $("obCard"); if (c && $("picks") && c.nextElementSibling !== $("picks")) $("picks").before(c); }).observe(document.querySelector("main"), { childList: true });
  window.OutfitMaker = { open: openBuilder, card };
})();
