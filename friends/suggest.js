// Weekly finds: a button in the top right corner, just above-right of your name, that opens its own page. Every Monday a new drop lands in suggestions.json:
// items picked out for one person (by username or first name) and already scored on their profile, 80% or more only.
// The first visit plays it as a search: searching, found one, search for more, best one last. Then it's a list.
// Each find is re-scored on the phone's own profile first, and only shows if it still scores 80% or more there.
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
#top{position:relative}
#mySuggest{position:absolute;top:-46px;right:4px;margin:0;white-space:nowrap;display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:6px 14px 6px 10px;font-weight:500;font-size:16px;color:var(--plum);background:rgba(255,255,255,.6);box-shadow:inset 0 0 0 1px var(--line)}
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

#finds{position:fixed;inset:0;z-index:300;overflow:hidden;touch-action:manipulation;user-select:none;-webkit-user-select:none;font-family:var(--sans);background:var(--cream);color:var(--plum)}
#finds .fx-bars{position:absolute;z-index:6;top:calc(env(safe-area-inset-top) + 10px);left:12px;right:56px;display:flex;gap:4px;pointer-events:none}
#finds .fx-bars i{flex:1;height:3px;border-radius:3px;background:var(--fx-track,rgba(31,42,68,.16));overflow:hidden}
#finds .fx-bars i b{display:block;height:100%;width:0;background:var(--fx-ink,#1F2A44);transition:width .5s ease}
#finds .fx-bars i.done b{width:100%}
#finds .fx-x{position:absolute;z-index:7;top:calc(env(safe-area-inset-top) + 2px);right:6px;width:44px;height:44px;min-height:0;padding:0;border-radius:50%;display:grid;place-items:center;background:none;color:var(--fx-ink,#1F2A44)}
#finds .fx-slide{position:absolute;inset:0;display:grid;align-content:center;gap:14px;padding:calc(env(safe-area-inset-top) + 64px) 28px calc(env(safe-area-inset-bottom) + 70px);animation:fxIn .45s ease both}
#finds .fx-kick{margin:0;font-size:13px;letter-spacing:.16em;text-transform:uppercase;opacity:.7}
#finds .fx-hey{margin:0;font-family:var(--serif);font-weight:400;font-size:76px;line-height:.95}
#finds .fx-say{margin:0;font-family:var(--serif);font-size:32px;line-height:1.12}
#finds .fx-say em,#finds .fx-hey em{font-style:italic}
#finds .fx-hint{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 26px);margin:0;text-align:center;font-size:15px;opacity:0;animation:fxHint 2.4s ease infinite;animation-delay:var(--hd,1.6s)}
#finds .up{opacity:0;animation:fxUp .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--d,0ms)}
/* searching: a radar sweep over the stores */
#finds .fx-radar{width:min(64vw,260px);aspect-ratio:1;border-radius:50%;position:relative;justify-self:center;margin-bottom:10px;background:radial-gradient(circle,rgba(255,255,255,.06) 0 22%,transparent 22.5% 44%,rgba(255,255,255,.06) 44.5% 45%,transparent 45.5% 69%,rgba(255,255,255,.06) 69.5% 70%,transparent 70.5%);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.22)}
#finds .fx-radar::before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,rgba(255,255,255,0) 0 70%,rgba(255,255,255,.5) 100%);animation:fxSpin 1.6s linear infinite}
#finds .fx-radar i{position:absolute;width:10px;height:10px;border-radius:50%;background:var(--cream);opacity:0;animation:fxBlip 1.6s ease-out infinite}
#finds .fx-status{margin:0;text-align:center;font-family:var(--serif);font-size:30px;min-height:1.3em}
#finds .fx-status.got{animation:fxPop .5s cubic-bezier(.2,.9,.25,1.4) both}
/* the mystery card, then the find floods in from your finger */
#finds .fx-num{font-family:var(--serif);font-size:150px;line-height:.85;margin:0 0 0 -4px}
#finds .fx-num em{font-size:.42em;vertical-align:.95em;margin-right:4px}
#finds .fx-press{margin:34px 0 0;font-size:17px;letter-spacing:.08em;animation:fxUp .7s cubic-bezier(.2,.8,.2,1) both,fxBreathe 2.4s ease-in-out 1.2s infinite}
#finds .fx-flood{--x:50%;--y:50%;position:absolute;inset:0;clip-path:circle(0px at var(--x) var(--y));transition:clip-path .9s cubic-bezier(.65,0,.25,1);display:grid;align-content:center;gap:10px;padding:calc(env(safe-area-inset-top) + 58px) 26px calc(env(safe-area-inset-bottom) + 64px)}
#finds .fx-flood.open{clip-path:circle(160vmax at var(--x) var(--y))}
#finds .fx-flood::before{content:"";position:absolute;inset:-20%;background:radial-gradient(circle at 30% 25%,rgba(255,255,255,.14),transparent 45%),radial-gradient(circle at 75% 80%,rgba(0,0,0,.22),transparent 50%);animation:fxDrift 9s ease-in-out infinite alternate;pointer-events:none}
#finds .fx-flood>*{position:relative;opacity:0}
#finds .fx-flood.open>*{animation:fxUp .7s cubic-bezier(.2,.8,.2,1) both}
#finds .fx-flood.open>:nth-child(1){animation-delay:.35s}#finds .fx-flood.open>:nth-child(2){animation-delay:.5s}#finds .fx-flood.open>:nth-child(3){animation-delay:.8s}
#finds .fx-flood.open>:nth-child(4){animation-delay:1s}#finds .fx-flood.open>:nth-child(5){animation-delay:1.2s}#finds .fx-flood.open>:nth-child(6){animation-delay:1.4s}
#finds .fx-flood .fx-hint{position:absolute;opacity:0;animation:fxHint 2.4s ease infinite;animation-delay:3s}
#finds .fx-flood img{width:100%;max-height:36vh;object-fit:contain;background:#fff;border-radius:24px;box-shadow:0 16px 40px rgba(0,0,0,.28)}
#finds .fx-score{font-family:var(--serif);font-size:84px;line-height:.9}
#finds .fx-verdict{font-size:15px;letter-spacing:.14em;text-transform:uppercase;opacity:.75}
#finds .fx-name{font-size:19px;font-weight:500;line-height:1.25}
#finds .fx-sub{font-size:14px;opacity:.75}
#finds .fx-b{display:flex;gap:8px;flex-wrap:wrap}
#finds .fx-b a,#finds .fx-b button{min-height:38px;padding:0 18px;border-radius:999px;font-size:15px;display:inline-flex;align-items:center;text-decoration:none;margin:0;background:rgba(255,255,255,.16);color:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}
#finds .fx-flood.best::after{content:"";position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 120px 14px rgba(214,177,92,.55);opacity:0;animation:fxGlow 2.8s ease 1.2s infinite}
#finds .fx-flood.best .fx-verdict{color:#E7C77B;opacity:1}
/* finale */
#finds .fx-row{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:12px;align-items:center;background:rgba(255,255,255,.6);border-radius:20px;padding:8px 12px 8px 8px}
#finds .fx-row img{width:64px;height:64px;object-fit:contain;background:#fff;border-radius:14px}
#finds .fx-row .p{font-family:var(--serif);font-size:28px}
#finds .fx-row .t{font-weight:500;line-height:1.2;font-size:15px}
#finds .fx-done{margin-top:18px;width:100%;min-height:52px;font-size:17px}
@keyframes fxIn{from{opacity:0}to{opacity:1}}
@keyframes fxUp{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
@keyframes fxPop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
@keyframes fxHint{0%,100%{opacity:0}40%,70%{opacity:.6}}
@keyframes fxBreathe{0%,100%{opacity:1}50%{opacity:.45}}
@keyframes fxDrift{from{transform:translate(-4%,-3%)}to{transform:translate(4%,3%)}}
@keyframes fxGlow{0%,100%{opacity:0}50%{opacity:1}}
@keyframes fxSpin{to{transform:rotate(360deg)}}
@keyframes fxBlip{0%{opacity:0;transform:scale(.4)}15%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.8)}}
@media (prefers-reduced-motion:reduce){#finds *{animation-duration:.01s!important;animation-delay:0ms!important;transition:none!important}}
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

  // already yours: in My picks (same link, or every key word in a saved pick's name) or marked "I have this"
  const HAVE = "friendstyle.finds.have";
  const haveIds = () => { try { return JSON.parse(localStorage.getItem(HAVE) || "[]"); } catch { return []; } };
  const norm = (x) => String(x || "").toLowerCase().replace(/https?:\/\/(www\.)?/, "").replace(/[?#].*$/, "").replace(/\/$/, "");
  function have(it) {
    if (haveIds().includes(it.id)) return true;
    let gs = []; try { gs = (window.StylePicks && window.StylePicks.groups()) || []; } catch {}
    const key = Array.isArray(it.key) ? it.key.map((w) => String(w).toLowerCase()) : [];
    return gs.some((g) => (it.link && g.link && norm(g.link) === norm(it.link)) || (key.length && key.every((w) => String(g.name || "").toLowerCase().includes(w))));
  }
  // the exact profile this phone scores with, so Weekly finds can be picked with the same numbers you see
  async function copyProfile() {
    let t = ""; try { t = JSON.stringify({ kind: "caleb-style-profile", copied: new Date().toISOString(), profile: window.FRIEND.profile }); } catch { return false; }
    try { await navigator.clipboard.writeText(t); return true; } catch {}
    try { const ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok; } catch { return false; }
  }
  function markHave(id) { const h = haveIds(); if (!h.includes(id)) h.push(id); try { localStorage.setItem(HAVE, JSON.stringify(h)); } catch {} items = items.filter((x) => x.id !== id); pending = pending.filter((x) => x.id !== id); addButton(); }

  let mine = false;
  async function load() {
    if (!window.FRIEND || !window.FRIEND.profile) return;
    let data = null;
    try { data = await (await fetch("suggestions.json?t=" + Date.now(), { cache: "no-store" })).json(); } catch { return; }
    const all = (data && data.for) || {}, k = whoAmI().find((x) => Array.isArray(all[x]));
    mine = !!k;
    pending = (k ? all[k] : []).filter(shown).filter((it) => !have(it));
    drop = String((data && data.drop) || "");
    sig = profileSig(); cache = loadCache();
    settle(); addButton(); verify();
  }

  // ---------- the phone check: every find is re-scored on this phone's own profile before it can show ----------
  // finds are picked with a copy of the profile, so the phone confirms each one and shows its own score; under 80 here, it never shows
  const VKEY = "friendstyle.finds.verified.v1";
  let pending = [], cache = {}, sig = "", checking = false;
  function profileSig() {
    let t = ""; try { t = JSON.stringify(window.FRIEND && window.FRIEND.profile) || ""; } catch {}
    let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return String(h);
  }
  function loadCache() { try { const o = JSON.parse(localStorage.getItem(VKEY) || "{}"); return o.sig === sig ? o.scores || {} : {}; } catch { return {}; } }
  function saveCache() { try { localStorage.setItem(VKEY, JSON.stringify({ sig, scores: cache })); } catch {} }
  function settle() {   // only finds checked on this phone at 80% or more, with this phone's numbers
    items = pending.filter((it) => cache[it.id] && isFinite(cache[it.id].s) && cache[it.id].s >= FLOOR)
      .map((it) => ({ ...it, score: { ...cache[it.id] } })).filter((it) => !have(it)).sort((a, b) => b.score.s - a.score.s);
  }
  async function verify() {
    if (checking) return; checking = true;
    try {
      const todo = pending.filter((it) => !cache[it.id]); if (!todo.length) return;
      while (!S() || !S().ready()) await new Promise((r) => setTimeout(r, 1500));
      await new Promise((r) => setTimeout(r, 4000));   // after the app's own start-up work
      for (const it of todo) {
        while (S().busy()) await new Promise((r) => setTimeout(r, 2000));   // the piece finder keeps one photo at a time
        let r = null; try { r = await scoreOne(okImg(it.img), it.piece); } catch {}
        if (r && !r.error && isFinite(r.s)) { cache[it.id] = { s: r.s, f: r.f, v: r.v, why: r.why || (it.score && it.score.why) || "" }; saveCache(); }
      }
      settle(); addButton();
    } finally { checking = false; }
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
  const btns = (it) => { const link = okLink(it.link); return `<div class="ss-b">${link ? `<a class="soft" href="${e(link)}" target="_blank" rel="noopener">Shop</a>` : ""}<button type="button" class="soft" data-open="${e(it.id)}">See why</button><button type="button" class="soft" data-have="${e(it.id)}">I have this</button></div>`; };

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
    const cp = document.createElement("button"); cp.type = "button"; cp.className = "ss-replay"; cp.style.display = "block"; cp.style.margin = "18px auto 0"; cp.textContent = "Copy my profile for Claude";
    cp.onclick = async () => { const ok = await copyProfile(); cp.textContent = ok ? "Copied. Paste it in your chat with Claude" : "Couldn't copy on this phone"; };
    f.appendChild(cp);
    f.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => openInScorer(b)));
    f.querySelectorAll("[data-have]").forEach((b) => (b.onclick = () => { markHave(b.dataset.have); if (items.length) list(); else openSheet(); }));
    d.scrollTop = 0; f.scrollTop = 0; return f;
  }

  function openSheet() {
    token++; const d = sheet();
    if (!items.length) paint(`<h2>Weekly <em>finds</em></h2><p class="ss-meta">No new finds right now. A new search runs every Monday morning, and only things scoring 80% or more on your profile make it here.</p>`);
    else if (seen()) list(); else { play(); return; }
    if (!d.open) d.showModal();
  }

  // ---------- the full-screen story: hello, then for each find a search, a mystery card, and the reveal ----------
  const hapt = (k) => { try { if (typeof window.buzz === "function") window.buzz(k); } catch {} };
  const FLOODS = () => { const T = window.THEME, c = T && T.core ? T.core.map((x) => x[1]) : ["#1F2A44", "#1F4E8C", "#2F4A35", "#3A2A22"]; return c.length > 1 ? c.slice(1) : c; };   // the searching screens are the darkest core color, so each find floods in one of the others
  const order = () => items.slice().sort((a, b) => a.score.s - b.score.s);   // countdown order: the best one comes last
  const LINES = ["Searching stores…", "Checking your colors…", "Scoring on your profile…", "Keeping only 80% and up…"];
  const first = () => String((window.FRIEND && (window.FRIEND.profile && window.FRIEND.profile.name || window.FRIEND.name)) || "").trim().split(/\s+/)[0];

  function play() {
    const d = el("suggestSheet"); if (d && d.open) d.close();
    let root = el("finds"); if (root) root.remove();
    root = document.createElement("div"); root.id = "finds"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Weekly finds");
    document.body.appendChild(root); document.documentElement.style.overflow = "hidden";
    const list0 = order(), n = list0.length, steps = n + 2, floods = FLOODS();
    let step = -1, onTap = null, t = 0;
    root.innerHTML = `<div class="fx-bars">${Array.from({ length: steps }, () => "<i><b></b></i>").join("")}</div>
      <button type="button" class="fx-x" aria-label="Close"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button><div class="fx-stage"></div>`;
    const stage = root.querySelector(".fx-stage");
    const close = () => { t++; root.remove(); document.documentElement.style.overflow = ""; };
    root.querySelector(".fx-x").onclick = (ev) => { ev.stopPropagation(); close(); };
    const bars = (k, ink, track) => { root.querySelectorAll(".fx-bars i").forEach((x, q) => x.classList.toggle("done", q < k)); root.style.setProperty("--fx-ink", ink); root.style.setProperty("--fx-track", track); };
    const show = (bg, fg, html) => { root.style.background = bg; root.style.color = fg; stage.innerHTML = `<div class="fx-slide">${html}</div>`; return stage.firstElementChild; };
    root.addEventListener("click", (ev) => {
      if (ev.target.closest("a,button")) return;
      if (onTap) { const f = onTap; onTap = null; f(ev); }
    });

    // 1. hello
    step = 0; bars(0, "#1F2A44", "rgba(31,42,68,.16)");
    show("var(--cream)", "var(--plum)", `<p class="fx-kick up" style="--d:100ms">Weekly finds · week of ${e(when(drop))}</p>
      <h2 class="fx-hey up" style="--d:300ms">Hey${first() ? " " + e(first()) : ""}.</h2>
      <p class="fx-say up" style="--d:900ms">Let's see what's out there for you this week.</p>
      <p class="fx-hint" style="--hd:2s">Tap to start the search</p>`);
    onTap = () => search(0);

    // 2. searching, then "found one"
    async function search(i) {
      const my = ++t; step = i + 1; bars(step, "#F3EEE3", "rgba(255,255,255,.22)"); hapt("light");
      const sl = show("var(--plum)", "var(--cream)", `<div class="fx-radar" aria-hidden="true"><i style="left:62%;top:28%;animation-delay:.5s"></i><i style="left:30%;top:60%;animation-delay:1.1s"></i><i style="left:70%;top:66%;animation-delay:1.5s"></i></div>
        <p class="fx-status" aria-live="polite">${LINES[0]}</p>`);
      const st = sl.querySelector(".fx-status"), k = i === 0 ? 3 : 2;
      for (let q = 1; q <= k; q++) { await wait(850); if (my !== t) return; st.textContent = LINES[(i + q) % LINES.length]; }
      await wait(800); if (my !== t) return;
      const last = i === n - 1;
      st.classList.add("got"); st.textContent = last && n > 1 ? "Found your best one." : n > 1 && i > 0 ? "Found another." : "Found one."; hapt("success");
      await wait(1000); if (my !== t) return;
      mystery(i);
    }

    // 3. the mystery card: tap anywhere and the find floods in from your finger
    function mystery(i) {
      const last = i === n - 1;
      show("var(--plum)", "var(--cream)", `<p class="fx-kick up" style="--d:0ms">${last && n > 1 ? "Your best one this week" : n > 1 ? "Find" : "This week's find"}</p>
        <p class="fx-num up" style="--d:150ms">${n > 1 ? `<em>#</em>${i + 1}` : "<em>#</em>1"}</p>
        <p class="fx-press">Tap to reveal</p>`);
      onTap = (ev) => reveal(i, ev);
    }

    function reveal(i, ev) {
      const it = list0[i], last = i === n - 1, my = ++t, bg = floods[i % floods.length];
      const sl = stage.firstElementChild, fl = document.createElement("div");
      fl.className = "fx-flood" + (last ? " best" : ""); fl.style.background = bg; fl.style.color = "#F3EEE3";
      const r = root.getBoundingClientRect(); fl.style.setProperty("--x", (ev ? ev.clientX - r.left : r.width / 2) + "px"); fl.style.setProperty("--y", (ev ? ev.clientY - r.top : r.height / 2) + "px");
      fl.innerHTML = `<img src="${e(okImg(it.img))}" alt="">
        <div><span class="fx-score">0.0%</span></div>
        <div class="fx-verdict">${e(S() ? S().verdict(it.score.s) : "")}${last && n > 1 ? " · best this week" : ""}</div>
        <div class="fx-name">${e(it.name)}</div>
        <div class="fx-sub">${sub(it)}</div>
        <div class="fx-b">${okLink(it.link) ? `<a href="${e(okLink(it.link))}" target="_blank" rel="noopener">Shop</a>` : ""}<button type="button" data-open="${e(it.id)}">See why</button><button type="button" data-have="${e(it.id)}">I have this</button></div>
        <p class="fx-hint">${last ? "Tap to see all your finds" : "Tap to search for more"}</p>`;
      sl.appendChild(fl); root.style.setProperty("--fx-ink", "#F3EEE3");
      fl.querySelector("[data-open]").onclick = (e2) => { e2.stopPropagation(); close(); openInScorer(e2.currentTarget); };
      fl.querySelector("[data-have]").onclick = (e2) => { e2.stopPropagation(); markHave(it.id); e2.currentTarget.textContent = "Got it, hidden from your finds"; e2.currentTarget.disabled = true; };
      requestAnimationFrame(() => requestAnimationFrame(() => fl.classList.add("open"))); hapt("heavy");
      const num = fl.querySelector(".fx-score"), target = Number(it.score.s);
      setTimeout(() => { const t0 = performance.now(), dur = calm ? 1 : 1200;
        const go = (now) => { if (my !== t) return; const p = Math.min(1, (now - t0) / dur), v = target * (1 - Math.pow(1 - p, 3)); num.textContent = v.toFixed(1) + "%"; if (p < 1) requestAnimationFrame(go); else if (target >= 85) hapt("success"); };
        requestAnimationFrame(go); }, calm ? 0 : 700);
      setTimeout(() => { if (my === t) onTap = () => (last ? finale() : search(i + 1)); }, calm ? 0 : 900);
    }

    // 4. finale: everything this week, best first
    function finale() {
      t++; markSeen(); bars(steps, "#1F2A44", "rgba(31,42,68,.16)");
      const sl = show("var(--cream)", "var(--plum)", `<p class="fx-kick up">Week of ${e(when(drop))}</p>
        <h2 class="fx-hey up" style="--d:150ms;font-size:56px">Your <em>finds</em></h2>
        ${items.map((it, q) => `<div class="fx-row up" style="--d:${350 + q * 140}ms"><img src="${e(okImg(it.img))}" alt=""><div><div class="t">${e(it.name)}</div><div class="fx-sub">${sub(it)}</div></div><div class="p">${Number(it.score.s).toFixed(1)}%</div></div>`).join("")}
        <p class="fx-sub up" style="--d:${400 + n * 140}ms">New finds every Monday morning.</p>
        <button type="button" class="solid fx-done up" style="--d:${500 + n * 140}ms">Done</button>`);
      sl.querySelector(".fx-done").onclick = () => { close(); };
    }
  }

  function intro() { play(); }

  function list() {
    const f = paint(`<h2>Weekly <em>finds</em></h2>
      <p class="ss-meta">Week of ${e(when(drop))}. Everything here scores 80% or more on your profile. New finds every Monday morning.</p>
      <div class="ss-list">${items.map((it, i) => `<div class="ss-it${i === 0 ? " top" : ""}"><img src="${e(okImg(it.img))}" alt="">
          <div><div><span class="ss-p">${Number(it.score.s).toFixed(1)}%</span><span class="ss-v">${e(S() ? S().verdict(it.score.s) : "")}</span></div>
            <div class="ss-t" style="font-size:16px;margin-top:4px">${e(it.name)}</div><div class="ss-s">${sub(it)}</div>
            ${it.note ? `<div class="ss-why" style="font-size:14px;margin-top:4px">${e(it.note)}</div>` : ""}<div style="margin-top:8px">${btns(it)}</div></div></div>`).join("")}</div>
      <div class="ss-go" style="margin-top:16px"><button type="button" class="ss-replay" id="ssReplay">Replay the search</button></div>`);
    f.querySelector("#ssReplay").onclick = () => play();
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
