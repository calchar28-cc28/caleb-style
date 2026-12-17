// Suggested for you: items picked out for one person (suggestions.json, by username or first name),
// scored on their own profile in the background and listed best match first.
// Uses the main page's scorer through window.StyleSuggest.
(() => {
  const el = (id) => document.getElementById(id);
  const e = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const okLink = (l) => (/^https:\/\//.test(String(l || "")) ? String(l) : "");
  const okImg = (p) => (/^suggest\/[a-z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(String(p || "")) ? String(p) : "");
  const KEY = "friendstyle.suggestScores.v1";
  let items = [], scores = {}, running = false, sig = "";
  const S = () => window.StyleSuggest;

  // scores are kept per profile, so redoing setup rescores everything
  function profileSig() {
    let s = ""; try { s = JSON.stringify(window.FRIEND && window.FRIEND.profile) || ""; } catch {}
    let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return String(h);
  }
  function loadScores() {
    try { const o = JSON.parse(localStorage.getItem(KEY) || "{}"); return o.sig === sig ? o.scores || {} : {}; } catch { return {}; }
  }
  function saveScores() { const keep = {}; for (const k in scores) if (!scores[k].err) keep[k] = scores[k]; try { localStorage.setItem(KEY, JSON.stringify({ sig, scores: keep })); } catch {} }   // misses are retried next time

  function whoAmI() {
    let u = ""; try { u = JSON.parse(localStorage.getItem("friendstyle.username") || '""'); } catch {}
    const n = String((window.FRIEND && window.FRIEND.name) || "").trim().split(/\s+/)[0];
    return [String(u || "").toLowerCase(), n.toLowerCase()].filter(Boolean);
  }

  async function load() {
    if (!window.FRIEND || !window.FRIEND.profile) return;
    let data = null;
    try { data = await (await fetch("suggestions.json", { cache: "no-cache" })).json(); } catch { return; }
    const keys = whoAmI(), all = (data && data.for) || {};
    const k = keys.find((x) => Array.isArray(all[x]));
    items = k ? all[k].filter((it) => it && it.id && okImg(it.img)) : [];
    sig = profileSig(); scores = loadScores();
    draw(); run();
  }

  function draw() {
    const card = el("suggest"); if (!card) return;
    card.hidden = !items.length; if (!items.length) return;
    const done = items.filter((it) => scores[it.id] && isFinite(scores[it.id].s));
    const order = items.slice().sort((a, b) => ((scores[b.id] && scores[b.id].s) ?? -1) - ((scores[a.id] && scores[a.id].s) ?? -1));
    el("sgMeta").textContent = done.length < items.length
      ? `${items.length} picked out for you. Scoring them on your profile…`
      : `${items.length} picked out for you, scored on your profile, best match first.`;
    el("sgList").innerHTML = order.map((it, i) => {
      const r = scores[it.id], link = okLink(it.link);
      const right = r && isFinite(r.s)
        ? `<div class="p">${r.s.toFixed(1)}%</div><div class="v">${e(S().verdict(r.s))}</div>`
        : r && r.err ? `<div class="p wait">Couldn't score</div>` : `<div class="p wait">Scoring…</div>`;
      const sub = [e(it.store), it.price ? e(it.price) : "", r && isFinite(r.f) ? "face " + Math.round(r.f) : "", r && isFinite(r.v) ? "favorites " + Math.round(r.v) : ""].filter(Boolean).map((x) => `<span>${x}</span>`).join(" · ");
      const why = r && r.why ? `<div class="note">${e(r.why)}</div>` : it.note ? `<div class="note">${e(it.note)}</div>` : "";
      return `<div class="pk${i === 0 && r && isFinite(r.s) && done.length === items.length ? " top" : ""}"><img src="${e(okImg(it.img))}" alt="">
        <div><div class="t">${e(it.name)}</div><div class="s">${sub}</div>${why}
          <div class="sgb">${link ? `<a class="soft" href="${e(link)}" target="_blank" rel="noopener">Shop</a>` : ""}<button type="button" class="soft" data-score="${e(it.id)}">See why</button></div></div>
        <div>${right}</div></div>`;
    }).join("");
  }

  // one suggestion, scored the way the Score button would: the named piece on a model, or the item boxed on a plain photo
  async function scoreOne(it) {
    const blob = await (await fetch(okImg(it.img))).blob();
    const bmp = await createImageBitmap(blob), colors = S().colors();
    const pr = await S().ask("pieces", S().pixels(bmp, 480)), P = pr && pr.pieces;
    if (P && P.person && P.pieces.length) {
      let idx = P.pieces.findIndex((p) => p.label === it.piece); if (idx < 0) idx = P.guess;
      return S().ask("piece", S().pixels(bmp, 1200), undefined, { seg: P.id, idx, bt: "auto", colors });
    }
    const k = Math.min(1, 320 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(bmp, 0, 0, c.width, c.height);
    const f = await S().ask("find", x.getImageData(0, 0, c.width, c.height));
    let b = f && f.found ? f.found.box : { x: .05, y: .05, w: .9, h: .9 }; const pad = .025;
    const bx = Math.max(0, b.x - pad), by = Math.max(0, b.y - pad), bw = Math.min(1 - bx, b.w + 2 * pad), bh = Math.min(1 - by, b.h + 2 * pad);
    const sx = Math.round(bx * bmp.width), sy = Math.round(by * bmp.height), sw = Math.max(40, Math.round(bw * bmp.width)), sh = Math.max(40, Math.round(bh * bmp.height));
    const cc = document.createElement("canvas"); cc.width = sw; cc.height = sh;
    const cx = cc.getContext("2d", { willReadFrequently: true }); cx.drawImage(bmp, sx, sy, sw, sh, 0, 0, sw, sh);
    return S().ask("score", cx.getImageData(0, 0, sw, sh), undefined, { bt: "auto", colors });
  }

  // waits while a model photo of your own is in the scorer, since the piece finder keeps one photo's pieces at a time
  async function run() {
    if (running) return; running = true;
    const tries = {};
    try {
      while (!S() || !S().ready()) await new Promise((r) => setTimeout(r, 1500));
      await new Promise((r) => setTimeout(r, 6000));   // let the app finish its own start-up rescoring first
      for (let pass = 0; pass < 3; pass++) {
        for (const it of items) {
          if (scores[it.id]) continue;
          while (S().busy()) await new Promise((r) => setTimeout(r, 2000));
          let r = null; try { r = await scoreOne(it); } catch { r = { error: "read" }; }
          if (r && !r.error && isFinite(r.s)) {
            let why = ""; try { const w = S().reasons(r); const g = w && w.good && w.good[0]; why = typeof g === "string" ? g : (g && g.t) || ""; } catch {}
            scores[it.id] = { s: r.s, f: r.f, v: r.v, why };
          } else if (!/find the pieces/.test(String(r && r.error)) || (tries[it.id] = (tries[it.id] || 0) + 1) >= 3) scores[it.id] = { err: 1 };
          saveScores(); draw();
        }
      }
    } finally { running = false; }
  }

  // See why: open it in the scorer with the name, store and link filled in, so it can be saved to My picks
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest && ev.target.closest("[data-score]"); if (!b) return;
    const it = items.find((x) => x.id === b.dataset.score); if (!it) return;
    try {
      const blob = await (await fetch(okImg(it.img))).blob();
      S().open(blob, { ...it, link: okLink(it.link) });
      el("stageCard").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch { b.textContent = "Couldn't open"; }
  });

  if (document.readyState === "loading") addEventListener("DOMContentLoaded", load); else setTimeout(load, 0);
})();
