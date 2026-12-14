// Style friends: add friends by code, see their colors, top picks and what they recently got, and choose what you share.
// Your card in the database only ever holds what you've switched on, and only accepted friends can read it (see supabase-friends.sql).
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (ms) => new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const okThumb = (t) => (t && String(t).startsWith("data:image/") ? t : "");
  const okLink = (l) => (/^https:\/\//.test(String(l || "")) ? String(l) : "");
  const initial = (n) => (window.FriendThemes ? window.FriendThemes.initials(n) : String(n || "?").trim().charAt(0).toUpperCase() || "?");
  const SHARES = "friendstyle.shares", CODE = "friendstyle.friendCode", SENT = "friendstyle.cardSent";
  const F = () => window.StyleCloud && window.StyleCloud.friends;
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

  let shares = store.get(SHARES, null);          // null until we know (a fresh install pulls them from the account first)
  let code = store.get(CODE, "");
  let people = [], cards = new Map(), msg = "", loadErr = "", booted = false;

  const signedIn = async () => { try { return !!(window.StyleCloud && window.StyleCloud.ready && (await window.StyleCloud.signedIn())); } catch { return false; } };
  const myName = () => (window.FRIEND && ((window.FRIEND.profile && window.FRIEND.profile.name) || window.FRIEND.name)) || "";
  const groups = () => (window.StylePicks ? window.StylePicks.groups() : []);

  // ---------- styles (built on the app's own sheet, chip and pick-row styles) ----------
  const css = document.createElement("style");
  css.textContent = `
#myFriends{display:flex;align-items:center;gap:8px;width:max-content;max-width:100%;min-height:40px;padding:6px 14px;margin:0 0 14px;font-weight:500;font-size:16px;color:var(--plum);background:rgba(255,255,255,.6);box-shadow:inset 0 0 0 1px var(--line)}
#myFriends::after{content:"›";opacity:.5}
#myFriends .badge{min-width:20px;height:20px;padding:0 6px;border-radius:99px;background:var(--dusk);color:var(--cream);font-size:13px;line-height:20px;text-align:center;font-weight:700}
#friendsSheet form,#friendSheet form{gap:12px;padding-bottom:0}
#friendsSheet h3{margin:0}
.fcode{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 12px;background:rgba(255,255,255,.62);border-radius:20px;padding:12px 12px 12px 16px;box-shadow:inset 0 0 0 1px var(--line)}
.fcode .lab{grid-column:1;margin:0}
.fcode b{grid-column:1;font-family:var(--serif);font-weight:400;font-size:38px;line-height:1;letter-spacing:.08em;color:var(--plum)}
.fcode button{grid-column:2;grid-row:1/3}
.fadd{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px}
.fadd input{text-transform:uppercase;letter-spacing:.08em}
.fadd input::placeholder{text-transform:none;letter-spacing:0}
.fmsg{margin:-4px 2px 0;font-size:15px;color:var(--muted);min-height:0}
.fmsg:empty{display:none}
.fmsg.err{color:var(--bad)}
.fsec{display:grid;gap:8px}
.fsec .lab{margin:4px 2px 0}
.fp{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:12px;align-items:center;background:rgba(255,255,255,.55);border-radius:18px;padding:8px 10px 8px 8px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.9);text-align:left;font:inherit;color:inherit;min-height:0;width:100%}
.fp.tap{cursor:pointer}
.fp .av{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-family:var(--serif);font-size:24px;color:#fff;background:var(--dusk);box-shadow:0 4px 10px rgba(31,42,68,.15)}
.fp .nm{font-weight:500;line-height:1.2;overflow-wrap:anywhere}
.fp .sb{font-size:14px;color:var(--muted);margin-top:2px}
.fp .dots{display:flex}.fp .dots i{width:16px;height:16px;border-radius:50%;margin-left:-4px;box-shadow:0 0 0 2px var(--cream)}
.fp .acts{display:flex;gap:6px;align-items:center}
.fp .acts button{min-height:36px;padding:0 14px;font-size:15px}
.fp .acts .lk{background:none;color:var(--muted);padding:0 4px;font-weight:400;text-decoration:underline;text-underline-offset:3px}
.fp::after{content:"›";color:var(--muted);opacity:.6;font-size:22px;display:none}
.fp.tap{grid-template-columns:44px minmax(0,1fr) auto auto}.fp.tap::after{display:block}
.fempty{margin:0;font-size:16px;color:var(--muted)}
.fsw{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 14px;align-items:center;background:rgba(255,255,255,.55);border-radius:18px;padding:10px 12px 10px 16px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.9)}
.fsw span{font-weight:500}.fsw small{grid-column:1;font-size:14px;color:var(--muted);line-height:1.25}
.fsw .tg{grid-column:2;grid-row:1/3}
.tg{position:relative;width:52px;height:32px;min-height:0;padding:0;border-radius:99px;background:rgba(31,42,68,.18);transition:background .2s ease}
.tg::after{content:"";position:absolute;top:3px;left:3px;width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 2px 5px rgba(0,0,0,.22);transition:transform .2s ease}
.tg[aria-checked=true]{background:var(--dusk)}.tg[aria-checked=true]::after{transform:translateX(20px)}
.tg:active{transform:none}
#friendSheet .fhd{display:flex;align-items:center;gap:14px}
#friendSheet .fhd .av{width:56px;height:56px;border-radius:50%;flex:none;display:grid;place-items:center;font-family:var(--serif);font-size:30px;color:#fff;background:var(--dusk)}
#friendSheet h2{font-size:40px}
#friendSheet .cr .cr-kind{font-size:28px}
#friendSheet .cr-tile{aspect-ratio:1/.5;padding:10px 12px;font-size:16px;border-radius:18px}
#friendSheet .cr-tile small{top:8px;left:12px}
#friendSheet .cr-dot span{width:36px;height:36px}
#friendSheet .pk{cursor:default}
#friendSheet .pk.top{box-shadow:inset 0 0 0 1.5px rgba(var(--gc),.7),0 6px 16px rgba(0,0,0,.1)}
#friendSheet .pk img{width:60px;height:60px}
#friendSheet .pk{grid-template-columns:60px minmax(0,1fr) auto}
.fgot{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 6px;margin:0 -2px;scrollbar-width:none}
.fgot::-webkit-scrollbar{display:none}
.fgot figure{flex:none;width:112px;margin:0;display:grid;gap:4px;font-size:14px;line-height:1.2}
.fgot img{width:112px;height:112px;object-fit:contain;background:#fff;border-radius:16px;box-shadow:0 4px 12px rgba(31,42,68,.12)}
.fgot figcaption b{display:block;font-weight:500;color:var(--ink);overflow-wrap:anywhere}
.fgot figcaption{color:var(--muted)}
.fgot a{color:inherit;text-decoration:none}
`;
  document.head.appendChild(css);

  // ---------- your card: only what you've switched on ----------
  function buildCard() {
    const card = {}, sh = shares || {};
    if (sh.colors && window.THEME) { const T = window.THEME; card.palette = { label: T.label, core: T.core, support: T.support, t: T.t }; }
    const gs = groups();
    const item = (g) => ({ name: g.name, s: g.s, cat: g.cat, store: g.store || "", link: okLink(g.link), thumb: okThumb(g.thumb), got: g.got || 0 });
    if (sh.picks) card.picks = gs.slice(0, 8).map(item);
    if (sh.got) card.got = gs.filter((g) => g.got).sort((a, b) => b.got - a.got).slice(0, 8).map(item);
    return card;
  }
  const hash = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return String(h >>> 0) + ":" + str.length; };
  let pubTimer = null, publishing = false;
  async function publish(force) {
    if (!booted || publishing || !(await signedIn())) return;
    const body = { name: myName(), shares: shares || {}, card: buildCard() };
    const h = hash(JSON.stringify(body));
    if (!force && h === store.get(SENT, "") && code) return;
    publishing = true;
    try { const c = await F().publish(body.name, body.shares, body.card); if (c) { code = c; store.set(CODE, c); } store.set(SENT, h); loadErr = ""; }
    catch (e) { loadErr = e.message || String(e); }
    finally { publishing = false; }
  }
  const publishSoon = (ms) => { clearTimeout(pubTimer); pubTimer = setTimeout(() => publish(false), ms ?? 2500); };

  // first run on this phone: pull your share settings and code from your account before writing anything, so a reinstall keeps them
  async function boot() {
    if (!(await signedIn())) {   // signed out: forget this account's code and settings on this phone (they come back from the account on sign-in)
      if (booted || code) { booted = false; shares = null; code = ""; people = []; cards = new Map(); for (const k of [SHARES, CODE, SENT]) try { localStorage.removeItem(k); } catch {} }
      return false;
    }
    if (!booted) {
      try {
        const mine = await F().myCard();
        if (mine) { code = mine.code || code; store.set(CODE, code); if (shares === null && mine.shares) shares = { colors: !!mine.shares.colors, picks: !!mine.shares.picks, got: !!mine.shares.got }; }
        if (shares === null) shares = { colors: false, picks: false, got: false };
        store.set(SHARES, shares); booted = true; loadErr = "";
      } catch (e) { loadErr = e.message || String(e); return false; }
    }
    await publish(!code);
    return true;
  }

  async function refresh() {
    if (!(await boot())) { people = []; badge(); return; }
    try {
      people = await F().list();
      const ids = people.filter((p) => p.status === "accepted").map((p) => p.user_id);
      const got = await F().cards(ids); cards = new Map(got.map((c) => [c.user_id, c])); loadErr = "";
    } catch (e) { loadErr = e.message || String(e); }
    badge();
  }

  // ---------- the "See friends' picks" button, just under My picks (the account button sits at the bottom of the card) ----------
  function badge() {
    const b = $("myFriends"); if (!b) return;
    const n = people.filter((p) => p.status === "pending" && p.incoming).length;
    b.innerHTML = `See friends’ picks${n ? `<b class="badge">${n}</b>` : ""}`;
    b.setAttribute("aria-label", n ? `See friends’ picks, ${n} new friend request${n > 1 ? "s" : ""}` : "See friends’ picks");
  }
  function addButton() {
    if (!window.FRIEND || !window.FRIEND.profile || $("myFriends") || !$("pickMeta")) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "myFriends"; b.onclick = openFriends;
    $("pickMeta").after(b); badge();
  }

  // ---------- sheets ----------
  function sheet(id) {
    let d = $(id);
    if (!d) { d = document.createElement("dialog"); d.className = "sheet"; d.id = id; d.innerHTML = `<form method="dialog"></form>`; document.body.appendChild(d);
      d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); }
    return d;
  }
  const avatar = (p, card) => { const t = card && card.card && card.card.palette && card.card.palette.t; return `<span class="av"${t ? ` style="background:${esc(t.dusk)}"` : ""}>${esc(initial(p.name))}</span>`; };
  function summary(c) {
    const k = (c && c.card) || {}, bits = [];
    if (k.picks && k.picks.length) bits.push(`${k.picks.length} top pick${k.picks.length > 1 ? "s" : ""}`);
    if (k.got && k.got.length) bits.push(`got ${k.got.length} lately`);
    if (k.palette) bits.push("colors");
    return bits.length ? bits.join(" · ") : "Hasn't shared anything yet";
  }

  function renderFriends() {
    const d = sheet("friendsSheet"), f = d.querySelector("form");
    const head = `<div tabindex="-1" autofocus style="outline:none"></div><h3>Friends</h3>`;
    const foot = `<div class="btns foot"><span></span><button type="button" class="solid" id="fClose">Close</button></div>`;
    if (!booted) {
      f.innerHTML = head + (loadErr
        ? `<p class="note err">${esc(loadErr)}</p>`
        : `<p class="note">Friends need an account, so they can find you and you can find them. Your picks stay private until you choose to share them.</p>
           <button type="button" class="solid" id="fAcct">Create account or sign in</button>`) + foot;
      if ($("fAcct")) $("fAcct").onclick = () => { d.close(); window.FriendSetup.account(); };
      $("fClose").onclick = () => d.close(); return;
    }
    const incoming = people.filter((p) => p.status === "pending" && p.incoming);
    const sent = people.filter((p) => p.status === "pending" && !p.incoming);
    const friends = people.filter((p) => p.status === "accepted").sort((a, b) => a.name.localeCompare(b.name));
    const sw = (k, label, sub) => `<div class="fsw"><span>${label}</span><small>${sub}</small><button type="button" class="tg" role="switch" data-k="${k}" aria-checked="${!!(shares && shares[k])}" aria-label="${label}"></button></div>`;
    f.innerHTML = head + `
      <div class="fcode"><span class="lab">Your friend code</span><b>${esc(code || "…")}</b><button type="button" class="soft" id="fShare">Share</button></div>
      <div class="fadd"><input id="fCode" placeholder="Friend's code" maxlength="8" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" aria-label="Friend's code"><button type="button" class="solid" id="fAdd">Add friend</button></div>
      <p class="fmsg${/^(No one|That|Sign|Friends aren|Can't)/.test(msg) ? " err" : ""}" id="fMsg">${esc(msg)}</p>
      ${loadErr ? `<p class="fmsg err">${esc(loadErr)}</p>` : ""}
      ${incoming.length ? `<div class="fsec"><p class="lab">Requests</p>${incoming.map((p) => `<div class="fp">${avatar(p)}<div><div class="nm">${esc(p.name || "Someone")}</div><div class="sb">Wants to be friends</div></div>
        <div class="acts"><button type="button" class="lk" data-no="${esc(p.user_id)}">Decline</button><button type="button" class="solid" data-yes="${esc(p.user_id)}">Accept</button></div></div>`).join("")}</div>` : ""}
      <div class="fsec"><p class="lab">Your friends</p>${friends.length ? friends.map((p) => { const c = cards.get(p.user_id), pal = c && c.card && c.card.palette;
        return `<button type="button" class="fp tap" data-open="${esc(p.user_id)}">${avatar(p, c)}<div><div class="nm">${esc(p.name || "Friend")}</div><div class="sb">${esc(summary(c))}</div></div>
          <span class="dots">${pal ? pal.core.map(([, h]) => `<i style="background:${esc(h)}"></i>`).join("") : ""}</span></button>`; }).join("")
        : `<p class="fempty">No friends yet. Share your code, or type a friend's code above.</p>`}</div>
      ${sent.length ? `<div class="fsec"><p class="lab">Sent</p>${sent.map((p) => `<div class="fp">${avatar(p)}<div><div class="nm">${esc(p.name || "Friend")}</div><div class="sb">Waiting for them to accept</div></div>
        <div class="acts"><button type="button" class="lk" data-no="${esc(p.user_id)}">Cancel</button></div></div>`).join("")}</div>` : ""}
      <div class="fsec"><p class="lab">What friends can see</p>
        ${sw("colors", "My colors", "Your palette and app colors")}
        ${sw("picks", "My top picks", "Your 8 best matches")}
        ${sw("got", "Recently got", "Items you've marked Got it")}
        <p class="fempty" style="font-size:14px">Friends always see your name. Everything else stays off until you switch it on.</p></div>` + foot;

    $("fClose").onclick = () => d.close();
    $("fShare").onclick = shareCode;
    const add = async () => {
      const v = $("fCode").value.trim(); if (!v) { $("fCode").focus(); return; }
      $("fAdd").disabled = true; $("fAdd").textContent = "Adding…";
      try { const r = await F().add(v); msg = r.status === "friends" ? `You and ${r.name} are friends now.` : `Request sent to ${r.name}. You'll be friends once they accept.`; await refresh(); }
      catch (e) { msg = e.message || String(e); }
      renderFriends();
    };
    $("fAdd").onclick = add;
    $("fCode").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } };
    f.querySelectorAll("[data-yes]").forEach((b) => (b.onclick = async () => { b.disabled = true; try { await F().accept(b.dataset.yes); msg = ""; await refresh(); } catch (e) { msg = e.message; } renderFriends(); }));
    f.querySelectorAll("[data-no]").forEach((b) => (b.onclick = async () => {
      if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Tap again"; return; }
      try { await F().remove(b.dataset.no); msg = ""; await refresh(); } catch (e) { msg = e.message; } renderFriends();
    }));
    f.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => openFriend(b.dataset.open)));
    f.querySelectorAll(".tg").forEach((b) => (b.onclick = () => {
      const on = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", String(on));
      shares = { ...(shares || {}), [b.dataset.k]: on }; store.set(SHARES, shares); publishSoon(300);
    }));
  }

  async function shareCode() {
    if (!code) return;
    const link = location.origin + location.pathname;
    const text = `Add me as a friend on Style. My code is ${code}.\n\nDon't have the app yet? Open this in Safari: ${link}`;
    const b = $("fShare");
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text); b.textContent = "Copied ✓"; setTimeout(() => (b.textContent = "Share"), 2000);
    } catch (e) { if (!e || e.name !== "AbortError") { try { await navigator.clipboard.writeText(text); b.textContent = "Copied ✓"; setTimeout(() => (b.textContent = "Share"), 2000); } catch {} } }
  }

  async function openFriends() {
    msg = ""; const d = sheet("friendsSheet");
    await boot();
    renderFriends(); if (!d.open) d.showModal(); d.scrollTop = 0;
    refresh().then(() => { if (d.open) { const y = d.querySelector("form").scrollTop; renderFriends(); d.querySelector("form").scrollTop = y; } });
  }

  // a friend's profile, shown in their own app colors when they share their colors
  function openFriend(id) {
    const p = people.find((x) => x.user_id === id), c = cards.get(id); if (!p) return;
    const k = (c && c.card) || {}, pal = k.palette, d = sheet("friendSheet"), f = d.querySelector("form");
    d.removeAttribute("style");
    if (pal && pal.t) {
      const t = pal.t, set = { "--cream": t.cream, "--plum": t.plum, "--ink": t.ink, "--muted": t.muted, "--coral": t.coral, "--dusk": t.dusk, "--good": t.good, "--bad": t.bad, "--gc": t.glow, "--line": t.line ? `rgba(${t.line},.16)` : "" };
      for (const [v, val] of Object.entries(set)) if (val && /^[#0-9a-zA-Z,.() ]+$/.test(val)) d.style.setProperty(v, val);
    }
    const row = (g, i) => { const l = okLink(g.link), nm = l ? `<a href="${esc(l)}" target="_blank" rel="noopener">${esc(g.name)}</a>` : esc(g.name);
      return `<div class="pk${i < 3 ? " top" : ""}"><img src="${esc(okThumb(g.thumb))}" alt=""><div><div class="t">#${i + 1} · ${nm}</div><div class="s">${[g.got ? `<b class="gotTag">✓ Got it</b>` : "", g.store ? esc(g.store) : "", esc(g.cat || "")].filter(Boolean).map((x) => `<span>${x}</span>`).join(" · ")}</div></div><div><div class="p">${Number(g.s).toFixed(1)}%</div></div></div>`; };
    const gotFig = (g) => { const l = okLink(g.link), inner = `<img src="${esc(okThumb(g.thumb))}" alt=""><figcaption><b>${esc(g.name)}</b>${g.got ? fmtDate(g.got) : ""}</figcaption>`;
      return `<figure>${l ? `<a href="${esc(l)}" target="_blank" rel="noopener">${inner}</a>` : inner}</figure>`; };
    const nothing = !pal && !(k.picks && k.picks.length) && !(k.got && k.got.length);
    const T = pal ? { label: pal.label, core: pal.core || [], support: pal.support || [], t: pal.t, why: "", easy: "" } : null;
    f.innerHTML = `<div tabindex="-1" autofocus style="outline:none"></div>
      <div class="fhd">${avatar(p, c)}<h2>${esc(p.name || "Friend")} <em>Style</em></h2></div>
      ${nothing ? `<p class="fempty">${esc(p.name || "Your friend")} hasn't shared anything yet. Once they switch on their colors, top picks or Recently got, it shows up here.</p>` : ""}
      ${k.got && k.got.length ? `<div class="fsec"><p class="lab">Recently got</p><div class="fgot">${k.got.map(gotFig).join("")}</div></div>` : ""}
      ${k.picks && k.picks.length ? `<div class="fsec"><p class="lab">Top picks</p>${k.picks.map(row).join("")}</div>` : ""}
      ${T && window.FriendColors && window.FriendColors.panel ? window.FriendColors.panel(T, { who: p.name || "Their" }) : ""}
      <div class="btns foot three" style="grid-template-columns:auto 1fr"><button type="button" class="rm" id="ffRemove">Remove friend</button><button type="button" class="solid" id="ffClose">Close</button></div>`;
    $("ffClose").onclick = () => d.close();
    $("ffRemove").onclick = async (e) => {
      const b = e.currentTarget; if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Tap again"; return; }
      try { await F().remove(id); d.close(); await refresh(); renderFriends(); } catch (err) { b.textContent = err.message || "Couldn't remove"; }
    };
    d.showModal(); d.scrollTop = 0; f.scrollTop = 0;
  }

  // ---------- keep things current ----------
  window.addEventListener("pickschanged", () => { if (booted) publishSoon(); });
  window.addEventListener("themechanged", () => { if (booted) publishSoon(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refresh(); });
  const start = () => { setTimeout(addButton, 0); setTimeout(refresh, 1500); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  window.FriendList = { open: openFriends, refresh, publish: () => publish(true) };
})();
