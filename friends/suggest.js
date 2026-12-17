// Suggested for you: a "Suggested for you" button next to My colors that opens its own page.
// Items come from suggestions.json, picked out for one person (by username or first name) and already scored
// on their profile before they're added. The page only shows finished scores of 80% or more, best match first.
(() => {
  const el = (id) => document.getElementById(id);
  const e = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const okLink = (l) => (/^https:\/\//.test(String(l || "")) ? String(l) : "");
  const okImg = (p) => (/^suggest\/[a-z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(String(p || "")) ? String(p) : "");
  const S = () => window.StyleSuggest;
  const FLOOR = 80;
  const shown = (it) => it && it.id && okImg(it.img) && it.score && isFinite(it.score.s) && it.score.s >= FLOOR;
  let items = [], updated = "";

  const css = document.createElement("style");
  css.textContent = `
#mySuggest{justify-self:start;display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:6px 14px 6px 8px;font-weight:500;font-size:16px;color:var(--plum);background:rgba(255,255,255,.6);box-shadow:inset 0 0 0 1px var(--line)}
#mySuggest b{min-width:24px;height:24px;padding:0 6px;border-radius:999px;display:grid;place-items:center;background:var(--plum);color:var(--cream);font-size:13px;font-weight:700}
#mySuggest::after{content:"›";opacity:.5}
#suggestSheet .ss-xbar{position:sticky;top:0;height:0;z-index:3}
#suggestSheet .ss-x{position:absolute;right:-4px;top:-2px;width:40px;height:40px;min-height:0;padding:0;border-radius:50%;display:grid;place-items:center;background:rgba(31,42,68,.08);color:var(--plum)}
#suggestSheet h2{font-family:var(--serif);font-weight:400;font-size:40px;line-height:1.05;color:var(--plum);margin:0 44px 4px 0}
#suggestSheet h2 em{font-style:italic}
#suggestSheet .ss-meta{color:var(--muted);margin:0 0 14px;font-size:15px}
#suggestSheet .ss-list{display:grid;gap:12px}
#suggestSheet .ss-it{display:grid;grid-template-columns:84px minmax(0,1fr);gap:12px;background:rgba(255,255,255,.55);border-radius:22px;padding:10px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.9)}
#suggestSheet .ss-it.top{background:rgba(255,255,255,.88);box-shadow:inset 0 0 0 1.5px rgba(31,78,140,.5),0 6px 16px rgba(31,42,68,.12)}
#suggestSheet .ss-it img{width:84px;height:104px;object-fit:contain;background:#fff;border-radius:14px;box-shadow:0 0 0 2px #fff,0 4px 12px rgba(31,42,68,.12)}
#suggestSheet .ss-p{font-family:var(--serif);font-size:32px;line-height:1;color:var(--plum)}
#suggestSheet .ss-v{font-size:14px;color:var(--muted);margin-left:6px}
#suggestSheet .ss-t{font-weight:500;line-height:1.25;margin-top:4px;overflow-wrap:anywhere}
#suggestSheet .ss-s{font-size:14px;color:var(--muted);margin-top:2px}
#suggestSheet .ss-s span{white-space:nowrap}
#suggestSheet .ss-why{font-size:14px;margin-top:5px;line-height:1.3}
#suggestSheet .ss-b{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
#suggestSheet .ss-b a,#suggestSheet .ss-b button{min-height:34px;padding:0 14px;border-radius:999px;font-size:14px;display:inline-flex;align-items:center;text-decoration:none;margin:0}
`;
  document.head.appendChild(css);

  function whoAmI() {
    let u = ""; try { u = JSON.parse(localStorage.getItem("friendstyle.username") || '""'); } catch {}
    const n = String((window.FRIEND && (window.FRIEND.profile && window.FRIEND.profile.name || window.FRIEND.name)) || "").trim().split(/\s+/)[0];
    return [String(u || "").toLowerCase(), n.toLowerCase()].filter(Boolean);
  }

  async function load() {
    if (!window.FRIEND || !window.FRIEND.profile) return;
    let data = null;
    try { data = await (await fetch("suggestions.json", { cache: "no-cache" })).json(); } catch { return; }
    const all = (data && data.for) || {}, k = whoAmI().find((x) => Array.isArray(all[x]));
    items = (k ? all[k] : []).filter(shown).sort((a, b) => b.score.s - a.score.s);
    updated = (data && data.updated) || "";
    addButton();
  }

  function addButton() {
    let b = el("mySuggest");
    if (!items.length) { if (b) b.remove(); return; }
    const top = el("top"); if (!top) return;
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "mySuggest"; b.onclick = openSheet; top.appendChild(b); }
    b.innerHTML = `<b>${items.length}</b>Suggested for you`;
  }

  const when = (d) => { const t = new Date(d + "T12:00:00"); return isNaN(t) ? "" : t.toLocaleDateString(undefined, { month: "short", day: "numeric" }); };

  function openSheet() {
    let d = el("suggestSheet");
    if (!d) { d = document.createElement("dialog"); d.className = "sheet"; d.id = "suggestSheet"; d.innerHTML = `<form method="dialog"></form>`; document.body.appendChild(d);
      d.addEventListener("click", (ev) => { if (ev.target === d) d.close(); }); }
    const f = d.querySelector("form");
    f.innerHTML = `<div tabindex="-1" autofocus style="outline:none"></div>
      <div class="ss-xbar"><button type="button" class="ss-x" id="ssClose" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div>
      <h2>Suggested <em>for you</em></h2>
      <p class="ss-meta">Things you don't have yet, all scoring 80% or more on your profile${updated ? " (scored " + e(when(updated)) + ")" : ""}. Best match first.</p>
      <div class="ss-list">${items.map((it, i) => {
        const r = it.score, link = okLink(it.link);
        const sub = [e(it.store), it.price ? e(it.price) : "", isFinite(r.f) ? "face " + Math.round(r.f) : "", isFinite(r.v) ? "favorites " + Math.round(r.v) : ""].filter(Boolean).map((x) => `<span>${x}</span>`).join(" · ");
        return `<div class="ss-it${i === 0 ? " top" : ""}"><img src="${e(okImg(it.img))}" alt="">
          <div><div><span class="ss-p">${Number(r.s).toFixed(1)}%</span><span class="ss-v">${e(S() ? S().verdict(r.s) : "")}</span></div>
            <div class="ss-t">${e(it.name)}</div><div class="ss-s">${sub}</div>
            ${r.why || it.note ? `<div class="ss-why">${e(r.why || it.note)}</div>` : ""}
            <div class="ss-b">${link ? `<a class="soft" href="${e(link)}" target="_blank" rel="noopener">Shop</a>` : ""}<button type="button" class="soft" data-open="${e(it.id)}">See why</button></div></div></div>`;
      }).join("")}</div>`;
    f.querySelector("#ssClose").onclick = () => d.close();
    f.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => openInScorer(b)));
    d.showModal(); d.scrollTop = 0; f.scrollTop = 0;
  }

  // See why: close the page and load it in the scorer with the name, store, link and category filled in, ready to save
  async function openInScorer(b) {
    const it = items.find((x) => x.id === b.dataset.open); if (!it || !S()) return;
    try {
      const blob = await (await fetch(okImg(it.img))).blob();
      el("suggestSheet").close();
      S().open(blob, { ...it, link: okLink(it.link) });
      el("stageCard").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch { b.textContent = "Couldn't open"; }
  }

  // used when adding suggestions (score-suggestions.py): score one photo the way the Score button would,
  // the named piece on a model or the item boxed on a plain photo
  async function scoreOne(img, piece) {
    const blob = await (await fetch(img)).blob();
    const bmp = await createImageBitmap(blob), colors = S().colors();
    const pr = await S().ask("pieces", S().pixels(bmp, 480)), P = pr && pr.pieces;
    let r;
    if (P && P.person && P.pieces.length) {
      let idx = P.pieces.findIndex((p) => p.label === piece); if (idx < 0) idx = P.guess;
      r = await S().ask("piece", S().pixels(bmp, 1200), undefined, { seg: P.id, idx, bt: "auto", colors });
    } else {
      const k = Math.min(1, 320 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(bmp, 0, 0, c.width, c.height);
      const f = await S().ask("find", x.getImageData(0, 0, c.width, c.height));
      const bx0 = f && f.found ? f.found.box : { x: .05, y: .05, w: .9, h: .9 }, pad = .025;
      const bx = Math.max(0, bx0.x - pad), by = Math.max(0, bx0.y - pad), bw = Math.min(1 - bx, bx0.w + 2 * pad), bh = Math.min(1 - by, bx0.h + 2 * pad);
      const sx = Math.round(bx * bmp.width), sy = Math.round(by * bmp.height), sw = Math.max(40, Math.round(bw * bmp.width)), sh = Math.max(40, Math.round(bh * bmp.height));
      const cc = document.createElement("canvas"); cc.width = sw; cc.height = sh;
      const cx = cc.getContext("2d", { willReadFrequently: true }); cx.drawImage(bmp, sx, sy, sw, sh, 0, 0, sw, sh);
      r = await S().ask("score", cx.getImageData(0, 0, sw, sh), undefined, { bt: "auto", colors });
    }
    if (!r || r.error || !isFinite(r.s)) return { error: (r && r.error) || "couldn't score" };
    let why = ""; try { const w = S().reasons(r); const g = w && w.good && w.good[0]; why = typeof g === "string" ? g : (g && g.t) || ""; } catch {}
    return { s: r.s, f: r.f, v: r.v, why };
  }

  window.FriendSuggest = { open: openSheet, scoreOne };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", load); else setTimeout(load, 0);
})();
