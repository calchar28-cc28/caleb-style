// Weekly finds: a button next to My colors that opens its own page. Every Monday a new drop lands in suggestions.json:
// items picked out for one person (by username or first name) and already scored on their profile, 80% or more only.
// The first visit plays it as a search: searching, found one, search for more, best one last. Then it's a list.
(() => {
  const el = (id) => document.getElementById(id);
  const e = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const okLink = (l) => (/^https:\/\//.test(String(l || "")) ? String(l) : "");
  const okImg = (p) => (/^suggest\/[a-z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(String(p || "")) ? String(p) : "");
  const S = () => window.StyleSuggest;
  const FLOOR = 80;
  const shown = (it) => it && it.id && okImg(it.img) && it.score && isFinite(it.score.s) && it.score.s >= FLOOR;
  let items = [];

  const css = document.createElement("style");
  css.textContent = `
#mySuggest{justify-self:start;display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:6px 14px 6px 10px;font-weight:500;font-size:16px;color:var(--plum);background:rgba(255,255,255,.6);box-shadow:inset 0 0 0 1px var(--line)}
#mySuggest b{height:22px;padding:0 8px;border-radius:999px;display:grid;place-items:center;background:var(--plum);color:var(--cream);font-size:12px;font-weight:700;letter-spacing:.04em}
#mySuggest::after{content:"›";opacity:.5}
#suggestSheet[open]{display:flex;flex-direction:column}
#suggestSheet form{flex:1 1 auto;display:flex;flex-direction:column;min-height:min(640px,80vh)}
#suggestSheet .ss-xbar{position:sticky;top:0;height:0;z-index:3}
#suggestSheet .ss-x{position:absolute;right:-4px;top:-2px;width:40px;height:40px;min-height:0;padding:0;border-radius:50%;display:grid;place-items:center;background:rgba(31,42,68,.08);color:var(--plum)}
#suggestSheet h2{font-family:var(--serif);font-weight:400;font-size:42px;line-height:1.05;color:var(--plum);margin:0 44px 6px 0}
#suggestSheet h2 em{font-style:italic}
#suggestSheet .ss-meta{color:var(--muted);margin:0 0 14px;font-size:15px;line-height:1.4}
#suggestSheet .ss-go{margin-top:auto;display:grid;gap:8px}
#suggestSheet .ss-go button{width:100%;margin:0;min-height:52px;font-size:17px}
#suggestSheet .ss-center{flex:1 1 auto;display:grid;place-items:center;text-align:center;align-content:center;gap:22px;padding:30px 0}
#suggestSheet .ss-ring{width:120px;height:120px;border-radius:50%;position:relative}
#suggestSheet .ss-ring i{position:absolute;inset:0;border-radius:50%;border:3px solid var(--dusk);opacity:0;animation:ssPulse 1.8s ease-out infinite}
#suggestSheet .ss-ring i:nth-child(2){animation-delay:.6s}#suggestSheet .ss-ring i:nth-child(3){animation-delay:1.2s}
#suggestSheet .ss-ring b{position:absolute;inset:38px;border-radius:50%;background:var(--plum)}
#suggestSheet .ss-status{font-family:var(--serif);font-size:26px;color:var(--plum);min-height:1.2em}
@keyframes ssPulse{0%{transform:scale(.35);opacity:.9}100%{transform:scale(1.15);opacity:0}}
#suggestSheet .ss-found{display:grid;gap:10px;animation:ssIn .55s cubic-bezier(.2,.9,.25,1.2) both}
#suggestSheet .ss-found .lab{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
#suggestSheet .ss-found img{width:100%;max-height:42vh;object-fit:contain;background:#fff;border-radius:22px;box-shadow:0 10px 28px rgba(31,42,68,.16)}
#suggestSheet .ss-big{font-family:var(--serif);font-size:64px;line-height:1;color:var(--plum)}
#suggestSheet .ss-v{font-size:16px;color:var(--muted);margin-left:8px}
#suggestSheet .ss-t{font-weight:500;font-size:18px;line-height:1.25}
#suggestSheet .ss-s{font-size:14px;color:var(--muted)}
#suggestSheet .ss-s span{white-space:nowrap}
#suggestSheet .ss-why{font-size:15px;line-height:1.35}
#suggestSheet .ss-b{display:flex;gap:8px;flex-wrap:wrap}
#suggestSheet .ss-b a,#suggestSheet .ss-b button{min-height:36px;padding:0 16px;border-radius:999px;font-size:15px;display:inline-flex;align-items:center;text-decoration:none;margin:0}
@keyframes ssIn{from{opacity:0;transform:translateY(16px) scale(.96)}to{opacity:1;transform:none}}
#suggestSheet .ss-list{display:grid;gap:12px}
#suggestSheet .ss-it{display:grid;grid-template-columns:84px minmax(0,1fr);gap:12px;background:rgba(255,255,255,.55);border-radius:22px;padding:10px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.9)}
#suggestSheet .ss-it.top{background:rgba(255,255,255,.88);box-shadow:inset 0 0 0 1.5px rgba(31,78,140,.5),0 6px 16px rgba(31,42,68,.12)}
#suggestSheet .ss-it img{width:84px;height:104px;object-fit:contain;background:#fff;border-radius:14px;box-shadow:0 0 0 2px #fff,0 4px 12px rgba(31,42,68,.12)}
#suggestSheet .ss-p{font-family:var(--serif);font-size:32px;line-height:1;color:var(--plum)}
#suggestSheet .ss-replay{background:none;color:var(--muted);text-decoration:underline;min-height:36px;padding:0;font-size:15px;font-weight:400;justify-self:center}
`;
  document.head.appendChild(css);

  const SEEN = "friendstyle.finds.seen";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? Math.min(ms, 250) : ms));
  let drop = "";
  const seen = () => { try { return localStorage.getItem(SEEN) === drop; } catch { return false; } };
  const markSeen = () => { try { localStorage.setItem(SEEN, drop); } catch {} addButton(); };

  function whoAmI() {
    let u = ""; try { u = JSON.parse(localStorage.getItem("friendstyle.username") || '""'); } catch {}
    const n = String((window.FRIEND && (window.FRIEND.profile && window.FRIEND.profile.name || window.FRIEND.name)) || "").trim().split(/\s+/)[0];
    return [String(u || "").toLowerCase(), n.toLowerCase()].filter(Boolean);
  }

  let mine = false;
  async function load() {
    if (!window.FRIEND || !window.FRIEND.profile) return;
    let data = null;
    try { data = await (await fetch("suggestions.json", { cache: "no-cache" })).json(); } catch { return; }
    const all = (data && data.for) || {}, k = whoAmI().find((x) => Array.isArray(all[x]));
    mine = !!k;
    items = (k ? all[k] : []).filter(shown).sort((a, b) => b.score.s - a.score.s);
    drop = String((data && data.drop) || "");
    addButton();
  }

  function addButton() {
    let b = el("mySuggest");
    if (!mine) { if (b) b.remove(); return; }
    const top = el("top"); if (!top) return;
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "mySuggest"; b.onclick = openSheet; top.appendChild(b); }
    b.innerHTML = `${items.length && !seen() ? "<b>NEW</b>" : ""}Weekly finds`;
  }

  const when = (d) => { const t = new Date(d + "T12:00:00"); return isNaN(t) ? "" : t.toLocaleDateString(undefined, { month: "long", day: "numeric" }); };
  const xBtn = `<div class="ss-xbar"><button type="button" class="ss-x" id="ssClose" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div>`;
  const sub = (it) => [e(it.store), it.price ? e(it.price) : "", isFinite(it.score.f) ? "face " + Math.round(it.score.f) : "", isFinite(it.score.v) ? "favorites " + Math.round(it.score.v) : ""].filter(Boolean).map((x) => `<span>${x}</span>`).join(" · ");
  const btns = (it) => { const link = okLink(it.link); return `<div class="ss-b">${link ? `<a class="soft" href="${e(link)}" target="_blank" rel="noopener">Shop</a>` : ""}<button type="button" class="soft" data-open="${e(it.id)}">See why</button></div>`; };

  let token = 0;
  function sheet() {
    let d = el("suggestSheet");
    if (!d) { d = document.createElement("dialog"); d.className = "sheet"; d.id = "suggestSheet"; d.innerHTML = `<form method="dialog"></form>`; document.body.appendChild(d);
      d.addEventListener("click", (ev) => { if (ev.target === d) d.close(); }); d.addEventListener("close", () => token++); }
    return d;
  }
  function paint(html) {
    const d = sheet(), f = d.querySelector("form");
    f.innerHTML = `<div tabindex="-1" autofocus style="outline:none"></div>${xBtn}${html}`;
    f.querySelector("#ssClose").onclick = () => d.close();
    f.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => openInScorer(b)));
    d.scrollTop = 0; f.scrollTop = 0; return f;
  }

  function openSheet() {
    token++; const d = sheet();
    if (!items.length) paint(`<h2>Weekly <em>finds</em></h2><p class="ss-meta">Nothing cleared 80% for you this week. A new search runs every Monday morning.</p>`);
    else if (seen()) list(); else intro();
    if (!d.open) d.showModal();
  }

  function intro() {
    const f = paint(`<h2>Weekly <em>finds</em></h2>
      <p class="ss-meta">Week of ${e(when(drop))}. Stores searched for things you don't have yet, and only what scores 80% or more on your profile makes it here.</p>
      <div class="ss-go"><button type="button" class="solid" id="ssGo">Search for my matches</button></div>`);
    f.querySelector("#ssGo").onclick = () => reveal(0);
  }

  // countdown order: the best match comes last
  const order = () => items.slice().sort((a, b) => a.score.s - b.score.s);
  const LINES = ["Looking through stores…", "Checking your colors…", "Scoring on your profile…", "Keeping only 80% and up…"];

  async function reveal(i) {
    const t = ++token, list0 = order(), it = list0[i], last = i === list0.length - 1;
    const f = paint(`<div class="ss-center"><div class="ss-ring" aria-hidden="true"><i></i><i></i><i></i><b></b></div><div class="ss-status" id="ssStatus" aria-live="polite">${LINES[0]}</div></div>`);
    const st = f.querySelector("#ssStatus"), n = i === 0 ? 3 : 2;
    for (let k = 1; k <= n; k++) { await wait(900); if (t !== token) return; st.textContent = LINES[(i + k) % LINES.length]; }
    await wait(800); if (t !== token) return;
    st.textContent = last && list0.length > 1 ? "Found your best one." : "Found one.";
    await wait(700); if (t !== token) return;
    const g = paint(`<div class="ss-found">
        <div class="lab">${list0.length > 1 ? `Match ${i + 1} of ${list0.length}${last ? " · best this week" : ""}` : "Best this week"}</div>
        <img src="${e(okImg(it.img))}" alt="">
        <div><span class="ss-big" id="ssNum">0.0%</span><span class="ss-v">${e(S() ? S().verdict(it.score.s) : "")}</span></div>
        <div class="ss-t">${e(it.name)}</div><div class="ss-s">${sub(it)}</div>
        ${it.note ? `<div class="ss-why">${e(it.note)}</div>` : ""}${btns(it)}</div>
      <div class="ss-go" style="margin-top:18px"><button type="button" class="solid" id="ssNext">${last ? "See all my finds" : "Search for more"}</button></div>`);
    const num = g.querySelector("#ssNum"), target = Number(it.score.s), t0 = performance.now(), dur = calm ? 1 : 1100;
    const step = (now) => { if (t !== token) return; const p = Math.min(1, (now - t0) / dur), v = target * (1 - Math.pow(1 - p, 3)); num.textContent = v.toFixed(1) + "%"; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    g.querySelector("#ssNext").onclick = () => { if (last) { markSeen(); list(); } else reveal(i + 1); };
  }

  function list() {
    const f = paint(`<h2>Weekly <em>finds</em></h2>
      <p class="ss-meta">Week of ${e(when(drop))}. Everything here scores 80% or more on your profile. New finds every Monday morning.</p>
      <div class="ss-list">${items.map((it, i) => `<div class="ss-it${i === 0 ? " top" : ""}"><img src="${e(okImg(it.img))}" alt="">
          <div><div><span class="ss-p">${Number(it.score.s).toFixed(1)}%</span><span class="ss-v">${e(S() ? S().verdict(it.score.s) : "")}</span></div>
            <div class="ss-t" style="font-size:16px;margin-top:4px">${e(it.name)}</div><div class="ss-s">${sub(it)}</div>
            ${it.note ? `<div class="ss-why" style="font-size:14px;margin-top:4px">${e(it.note)}</div>` : ""}<div style="margin-top:8px">${btns(it)}</div></div></div>`).join("")}</div>
      <div class="ss-go" style="margin-top:16px"><button type="button" class="ss-replay" id="ssReplay">Replay the search</button></div>`);
    f.querySelector("#ssReplay").onclick = () => reveal(0);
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
