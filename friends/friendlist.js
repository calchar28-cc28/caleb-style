// Style friends: pick a username, search for people, and follow them (they approve first, like a private Instagram).
// Following is one-way: approving someone lets them see what you share, but you don't see theirs unless you follow them too.
// Your card in the database only ever holds what you've switched on, and only approved followers can read it (see supabase-follows.sql).
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (ms) => new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const okThumb = (t) => (t && (String(t).startsWith("data:image/") || /^demo\/[a-z0-9-]+\.jpg$/.test(String(t))) ? t : "");   // demo/ holds sample photos for test accounts
  const okLink = (l) => (/^https:\/\//.test(String(l || "")) ? String(l) : "");
  const initial = (n) => (window.FriendThemes ? window.FriendThemes.initials(n) : String(n || "?").trim().charAt(0).toUpperCase() || "?");
  const SHARES = "friendstyle.shares", USER = "friendstyle.username", SENT = "friendstyle.cardSent", ASKED = "friendstyle.askedUsername";
  const F = () => window.StyleCloud && window.StyleCloud.friends;
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} } };

  let shares = store.get(SHARES, null);          // null until we know (a fresh install pulls them from the account first)
  let username = store.get(USER, "");
  let people = [], cards = new Map(), notes = [], results = null, query = "", msg = "", loadErr = "", booted = false;

  const signedIn = async () => { try { return !!(window.StyleCloud && window.StyleCloud.ready && (await window.StyleCloud.signedIn())); } catch { return false; } };
  const myName = () => (window.FRIEND && ((window.FRIEND.profile && window.FRIEND.profile.name) || window.FRIEND.name)) || "";
  const groups = () => (window.StylePicks ? window.StylePicks.groups() : []);
  const rel = (id) => {   // how you and this person are connected
    const out = people.find((p) => p.user_id === id && p.direction === "out"), inn = people.find((p) => p.user_id === id && p.direction === "in");
    return { iFollow: out ? out.status : null, followsMe: inn ? inn.status : null };
  };

  // ---------- styles (built on the app's own sheet, chip and pick-row styles) ----------
  const css = document.createElement("style");
  css.textContent = `
#friendsCard{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"t b" "s s";align-items:center;gap:8px 16px;padding:20px 20px 20px 26px;cursor:pointer}
#friendsCard h2{grid-area:t}#friendsCard #myFriends{grid-area:b}#friendsCard #fcSub{grid-area:s;margin:0}
:root[data-look=romantic] #friendsCard,:root[data-look=dreamy] #friendsCard{padding:24px 20px 24px 32px}   /* extra room inside the very round corners */
:root[data-look=romantic] #friendsCard #myFriends,:root[data-look=dreamy] #friendsCard #myFriends{font-size:15px;padding-left:14px;padding-right:14px;gap:6px}
#friendsCard h2{font-size:36px;line-height:1.05;white-space:nowrap;overflow:hidden;padding-right:4px}
#fcSub{margin:6px 0 0;color:var(--muted);font-size:13.5px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#myFriends{display:flex;align-items:center;gap:8px;width:max-content;max-width:100%;min-height:40px;padding:6px 14px;margin:0;font-weight:500;font-size:16px;color:var(--plum);background:rgba(255,255,255,.6);box-shadow:inset 0 0 0 1px var(--line);white-space:nowrap}
:root[data-look=editorial] #friendsCard #myFriends{letter-spacing:.08em;font-size:13px;padding-left:10px;padding-right:10px;gap:6px}   /* keeps the line beside it on one line */
#myFriends::after{content:"+";font-size:22px;line-height:1;font-weight:400;margin-top:-2px}
#myFriends .badge,.fbadge{min-width:20px;height:20px;padding:0 6px;border-radius:99px;background:var(--dusk);color:var(--cream);font-size:13px;line-height:20px;text-align:center;font-weight:700}
#friendsSheet form,#friendSheet form,#unameSheet form{gap:12px;padding-bottom:0}
#friendsSheet h3,#unameSheet h3{margin:0}
.fcode{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:2px 12px;background:rgba(255,255,255,.62);border-radius:20px;padding:12px 12px 12px 16px;box-shadow:inset 0 0 0 1px var(--line)}
.fcode .lab{grid-column:1;margin:0}
.fcode b{grid-column:1;font-family:var(--serif);font-weight:400;font-size:32px;line-height:1.05;color:var(--plum);overflow-wrap:anywhere}
.fcode small{grid-column:1;font-size:14px;color:var(--muted)}
.fcode button{grid-column:2;grid-row:1/4}
.fadd{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px}
.fsrch{position:relative}
.sheet .fsrch input{width:100%;min-height:48px;border:0;box-shadow:inset 0 0 0 1px var(--line);border-radius:16px;padding:0 14px 0 40px;background:rgba(255,255,255,.7);color:var(--ink);font-size:17px;-webkit-appearance:none;appearance:none}
/* keep room for the magnifying glass in every look (some looks set their own padding on all text boxes) */
:root .sheet .fsrch input,:root[data-look] .sheet .fsrch input{padding-left:44px;padding-right:16px}
:root[data-look=romantic] .sheet .fsrch input,:root[data-look=dreamy] .sheet .fsrch input{padding-left:48px}
:root[data-look=romantic] .fsrch::before,:root[data-look=dreamy] .fsrch::before{left:19px}
:root[data-look=romantic] .fsrch::after,:root[data-look=dreamy] .fsrch::after{left:32px}
:root[data-look=editorial] .sheet .fsrch input{padding-left:36px}
:root[data-look=editorial] .fsrch::before{left:4px}
:root[data-look=editorial] .fsrch::after{left:17px}
.fsrch::before{content:"";position:absolute;left:15px;top:50%;width:13px;height:13px;margin-top:-9px;border:2px solid var(--muted);border-radius:50%;pointer-events:none}
.fsrch::after{content:"";position:absolute;left:28px;top:50%;width:7px;height:2px;margin-top:5px;background:var(--muted);transform:rotate(45deg);pointer-events:none}
.fmsg{margin:-4px 2px 0;font-size:15px;color:var(--muted)}
.fmsg:empty{display:none}
.fmsg.err{color:var(--bad)}
.fsec{display:grid;gap:8px}
.fsec:empty{display:none}
.fsec .lab{margin:4px 2px 0;display:flex;align-items:center;gap:8px}
.fp{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:12px;align-items:center;background:rgba(255,255,255,.55);border-radius:18px;padding:8px 10px 8px 8px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.9);text-align:left;font:inherit;color:inherit;min-height:0;width:100%}
.fp.tap{cursor:pointer}
.fp .av{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-family:var(--serif);font-size:24px;color:#fff;background:var(--dusk);box-shadow:0 4px 10px rgba(31,42,68,.15)}
.fp .nm{font-weight:500;line-height:1.2;overflow-wrap:anywhere}
.fp .sb{font-size:14px;color:var(--muted);margin-top:2px;overflow-wrap:anywhere}
.av{overflow:hidden}.av img{width:100%;height:100%;object-fit:cover;display:block}
.fp .dots{display:flex}.fp .dots i{width:16px;height:16px;border-radius:50%;margin-left:-4px;box-shadow:0 0 0 2px var(--cream)}
.fp .acts{display:flex;gap:6px;align-items:center}
.fp .acts button{min-height:36px;padding:0 14px;font-size:15px;white-space:nowrap}
.fp .acts .lk{background:none;color:var(--muted);padding:0 4px;font-weight:400;text-decoration:underline;text-underline-offset:3px}
.fp .acts .on{background:rgba(255,255,255,.55);color:var(--plum);box-shadow:inset 0 0 0 1px var(--line)}
.fp::after{content:"›";color:var(--muted);opacity:.6;font-size:22px;display:none}
.fp.tap{grid-template-columns:44px minmax(0,1fr) auto auto}.fp.tap::after{display:block}
.fempty{margin:0;font-size:16px;color:var(--muted)}
.fnote{min-height:36px;padding:0 14px;font-size:15px;background:rgba(255,255,255,.7);color:var(--plum);box-shadow:inset 0 0 0 1px var(--line)}
#noteSheet form{gap:12px;padding-bottom:0}#noteSheet h3{margin:0}#noteSheet .chips{gap:8px}
#noteSheet textarea{width:100%;min-height:76px;border:0;box-shadow:inset 0 0 0 1px var(--line);border-radius:16px;padding:12px 14px;background:rgba(255,255,255,.7);color:var(--ink);font:inherit;font-size:17px;resize:none;-webkit-appearance:none;appearance:none}
.nt{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:12px;align-items:start;background:rgba(255,255,255,.55);border-radius:18px;padding:10px 10px 10px 8px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.9)}
.nt .av{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-family:var(--serif);font-size:24px;color:#fff;background:var(--dusk)}
.nt .nb{font-family:var(--serif);font-size:22px;line-height:1.15;color:var(--plum)}.nt .nw{font-size:14px;color:var(--muted);margin-top:2px}
.nt .nm2{margin:6px 0 0;font-size:16px;color:var(--ink);overflow-wrap:anywhere}
.nt .on{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:14px;color:var(--muted)}.nt .on img{width:36px;height:36px;object-fit:contain;background:#fff;border-radius:9px}
.nt .x{min-height:32px;width:32px;padding:0;border-radius:50%;background:transparent;color:var(--muted);font-size:20px;box-shadow:none}
.nt.new{background:rgba(255,255,255,.85);box-shadow:inset 0 0 0 1.5px var(--dusk)}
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
#friendSheet .fhd small{display:block;font-size:15px;color:var(--muted);margin-top:4px}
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
#forBanner{display:flex;align-items:center;gap:10px;margin:0 0 12px;padding:8px 8px 8px 10px;border-radius:999px;background:var(--fd,var(--dusk));color:#fff;font-size:15px}
#forBanner .av{width:30px;height:30px;border-radius:50%;flex:none;display:grid;place-items:center;font-family:var(--serif);font-size:17px;background:rgba(255,255,255,.22);overflow:hidden}
#forBanner span:not(.av){flex:1;min-width:0}
#forBanner button{min-height:32px;padding:0 14px;font-size:14px;background:rgba(255,255,255,.92);color:var(--plum)}
#ffScore{width:100%}
#friendSheet .pk .rm{background:none;color:var(--muted);font-size:13px;padding:2px 0 0;min-height:0;font-weight:400;text-decoration:underline;text-underline-offset:3px}
.uname{position:relative}
.sheet .uname input,.uname input{width:100%;min-height:48px;border:0;box-shadow:inset 0 0 0 1px var(--line);border-radius:16px;padding:0 14px 0 34px;background:rgba(255,255,255,.7);color:var(--ink);font-size:17px;text-transform:lowercase}
#setup .uname input{padding-left:36px;text-transform:lowercase}
.uname::before{content:"@";position:absolute;left:16px;top:50%;transform:translateY(-52%);color:var(--muted);font-size:18px;pointer-events:none}
`;
  document.head.appendChild(css);

  // ---------- your card: only what you've switched on ----------
  function buildCard() {
    const card = {}, sh = shares || {};
    if (sh.colors && window.THEME) { const T = window.THEME; card.palette = { label: T.label, core: T.core, support: T.support, t: T.t }; }
    const gs = groups();
    const item = (g) => ({ name: g.name, cat: g.cat, store: g.store || "", link: okLink(g.link), thumb: okThumb(g.thumb), got: g.got || 0 });   // no score: friends see picks, never numbers
    if (sh.picks) card.picks = gs.slice(0, 8).map(item);
    if (sh.got) card.got = gs.filter((g) => g.got).sort((a, b) => b.got - a.got).slice(0, 8).map(item);
    // Let friends score for me: only the numbers the scorer needs (face levels, coloring, favorites), never the selfie or photos
    const FP = window.FRIEND && window.FRIEND.profile;
    if (sh.score && FP && FP.weights && FP.fav_profile) card.scoring = { weights: FP.weights, metric_ranges: FP.metric_ranges, face_levels: FP.face_levels, coloring_lab: FP.coloring_lab, fav_profile: FP.fav_profile, measures: FP.measures || null,
      colors: window.THEME ? [...(window.THEME.core || []), ...(window.THEME.support || [])].map((c) => c[1]).filter((h) => /^#[0-9a-f]{6}$/i.test(h)) : [] };   // their palette, for judging pants
    return card;
  }
  const hash = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return String(h >>> 0) + ":" + str.length; };
  let pubTimer = null, publishing = false;
  async function publish(force) {
    if (!booted || publishing || !(await signedIn())) return;
    const body = { name: myName(), shares: shares || {}, card: buildCard() };
    const h = hash(JSON.stringify(body));
    if (!force && h === store.get(SENT, "")) return;
    publishing = true;
    try { await F().publish(body.name, body.shares, body.card); store.set(SENT, h); loadErr = ""; }
    catch (e) { loadErr = e.message || String(e); }
    finally { publishing = false; }
  }
  const publishSoon = (ms) => { clearTimeout(pubTimer); pubTimer = setTimeout(() => publish(false), ms ?? 2500); };

  // first run on this phone: pull your username and share settings from your account before writing anything, so a reinstall keeps them
  async function boot() {
    if (!(await signedIn())) {   // signed out: forget this account's settings on this phone (they come back from the account on sign-in)
      if (booted || username) { booted = false; shares = null; username = ""; people = []; cards = new Map(); results = null; for (const k of [SHARES, USER, SENT]) store.del(k); }
      return false;
    }
    if (!booted) {
      try {
        const mine = await F().myCard();
        if (mine) { username = mine.username || ""; if (shares === null && mine.shares) shares = { colors: !!mine.shares.colors, picks: !!mine.shares.picks, got: !!mine.shares.got, score: !!mine.shares.score }; }
        if (shares === null) shares = { colors: false, picks: false, got: false, score: false };
        store.set(SHARES, shares); store.set(USER, username); booted = true; loadErr = "";
      } catch (e) { loadErr = e.message || String(e); return false; }
    }
    await publish(false);
    return true;
  }

  async function refresh() {
    if (!(await boot())) { people = []; badge(); return; }
    try {
      people = await F().people();
      const ids = people.filter((p) => p.direction === "out" && p.status === "accepted").map((p) => p.user_id);
      const got = await F().cards(ids); cards = new Map(got.map((c) => [c.user_id, c])); loadErr = "";
      try { notes = await F().notes(); } catch { notes = []; }
    } catch (e) { loadErr = e.message || String(e); }
    badge();
  }

  // ---------- the Friends card, between the scorer and My picks ----------
  function badge() {
    const b = $("myFriends"); if (!b) return;
    const n = people.filter((p) => p.direction === "in" && p.status === "pending").length, nn = notes.filter((x) => !x.seen).length;
    const following = people.filter((p) => p.direction === "out" && p.status === "accepted").length, followers = people.filter((p) => p.direction === "in" && p.status === "accepted").length;
    const sub = $("fcSub");
    if (sub) sub.textContent = nn ? `${nn} new note${nn > 1 ? "s" : ""}${n ? ` · ${n} request${n > 1 ? "s" : ""}` : ""}` : n ? `${n} new follow request${n > 1 ? "s" : ""}` : following || followers ? `${following} following · ${followers} follower${followers === 1 ? "" : "s"}` : "See what friends pick";
    fitSub();
    b.innerHTML = `Add friends${n + nn ? `<b class="badge">${n + nn}</b>` : ""}`;
    b.setAttribute("aria-label", n ? `Add friends, ${n} follow request${n > 1 ? "s" : ""}` : "Add friends");
  }
  // keep the line under "Friends" on one line: shrink its text a little (down to 12px) if a look or long counts would cut it off
  function fitSub() {
    const fit = (el, min, step) => { if (!el) return; el.style.fontSize = ""; let px = parseFloat(getComputedStyle(el).fontSize) || 15;
      while (el.scrollWidth > el.clientWidth + 1 && px > min) { px -= step; el.style.fontSize = px + "px"; } };
    fit(document.querySelector("#friendsCard h2"), 26, 1);   // the title too, so it never runs into the button
    fit($("fcSub"), 12, 0.5);
  }
  addEventListener("resize", () => fitSub());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitSub());
  function addButton() {
    if (!window.FRIEND || !window.FRIEND.profile || $("myFriends") || !$("picks")) return;
    const card = document.createElement("section"); card.className = "card"; card.id = "friendsCard";
    card.innerHTML = `<h2>Friends</h2><button type="button" id="myFriends">Add friends</button><p id="fcSub">See what friends pick</p>`;
    card.onclick = openFriends;   // the whole card opens Friends
    $("picks").before(card); badge(); fitSub();
  }

  // ---------- sheets ----------
  function sheet(id) {
    let d = $(id);
    if (!d) { d = document.createElement("dialog"); d.className = "sheet"; d.id = id; d.innerHTML = `<form method="dialog"></form>`; document.body.appendChild(d);
      d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); }
    return d;
  }
  // a profile picture when the person has one (only approved followers can read it), otherwise their initial in their color
  const avatar = (name, card) => {
    const k = card && card.card, t = k && k.palette && k.palette.t, pic = k && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(k.avatar || "") ? k.avatar : "";
    return `<span class="av"${t ? ` style="background:${esc(t.dusk)}"` : ""}>${pic ? `<img src="${pic}" alt="">` : esc(initial(name))}</span>`;
  };
  const handle = (u) => (u ? "@" + u : "");
  function summary(c) {
    const k = (c && c.card) || {}, bits = [];
    if (k.picks && k.picks.length) bits.push(`${k.picks.length} top pick${k.picks.length > 1 ? "s" : ""}`);
    if (k.got && k.got.length) bits.push(`got ${k.got.length} lately`);
    if (k.palette) bits.push("colors");
    return bits.length ? bits.join(" · ") : "Hasn't shared anything yet";
  }
  // the one button that fits where you stand with someone
  function followBtn(id, r) {
    if (r.iFollow === "accepted") return `<button type="button" class="on" data-unfollow="${esc(id)}">Following</button>`;
    if (r.iFollow === "pending") return `<button type="button" class="on" data-unfollow="${esc(id)}">Requested</button>`;
    return `<button type="button" class="solid" data-follow="${esc(id)}">${r.followsMe === "accepted" ? "Follow back" : "Follow"}</button>`;
  }
  const unameBox = (id) => `<div class="fadd"><div class="uname"><input id="${id}" placeholder="username" maxlength="20" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" aria-label="Username"></div><button type="button" class="solid" id="${id}Go">Save</button></div>`;
  async function saveUsername(input, btn, out, done) {
    const v = input.value.trim().replace(/^@/, "").toLowerCase();
    if (!/^[a-z0-9._]{3,20}$/.test(v)) { out.className = "fmsg err"; out.textContent = "Use 3 to 20 letters, numbers, periods or underscores."; return; }
    btn.disabled = true; btn.textContent = "Saving…";
    try { username = await F().setUsername(v, myName()); store.set(USER, username); store.set(ASKED, true); done(); }
    catch (e) { out.className = "fmsg err"; out.textContent = e.message || String(e); btn.disabled = false; btn.textContent = "Save"; }
  }

  function renderFriends() {
    const d = sheet("friendsSheet"), f = d.querySelector("form");
    const head = `<div tabindex="-1" autofocus style="outline:none"></div><h3>Friends</h3>`;
    const foot = `<div class="btns foot"><span></span><button type="button" class="solid" id="fClose">Close</button></div>`;
    if (!booted) {
      f.innerHTML = head + (loadErr
        ? `<p class="note err">${esc(loadErr)}</p>`
        : `<p class="note">You need an account to follow friends and see their picks. Your picks stay private until you choose to share them.</p>
           <button type="button" class="solid" id="fAcct">Create account or sign in</button>`) + foot;
      if ($("fAcct")) $("fAcct").onclick = () => { d.close(); window.FriendSetup.account(); };
      $("fClose").onclick = () => d.close(); return;
    }
    const mine = (dir, st) => people.filter((p) => p.direction === dir && p.status === st);
    const requests = mine("in", "pending"), followers = mine("in", "accepted"), following = mine("out", "accepted"), asked = mine("out", "pending");
    const byName = (a, b) => (a.name || a.username || "").localeCompare(b.name || b.username || "");
    const sw = (k, label, sub) => `<div class="fsw"><span>${label}</span><small>${sub}</small><button type="button" class="tg" role="switch" data-k="${k}" aria-checked="${!!(shares && shares[k])}" aria-label="${label}"></button></div>`;
    const personRow = (p, acts, sub) => `<div class="fp">${avatar(p.name || p.username)}<div><div class="nm">${esc(p.name || handle(p.username))}</div><div class="sb">${esc(sub || handle(p.username))}</div></div><div class="acts">${acts}</div></div>`;
    const resultsHTML = results === null ? "" : results.length
      ? results.map((p) => personRow(p, followBtn(p.user_id, { iFollow: p.i_follow, followsMe: p.follows_me }), handle(p.username) + (p.follows_me === "accepted" ? " · follows you" : ""))).join("")
      : `<p class="fempty">No one found. Check the spelling, or ask them for their username.</p>`;
    f.innerHTML = head + `
      ${username
        ? `<div class="fcode"><span class="lab">Your username</span><b>@${esc(username)}</b><small>${followers.length} follower${followers.length === 1 ? "" : "s"} · ${following.length} following</small><button type="button" class="soft" id="fShare">Share</button></div>`
        : `<div class="fsec"><p class="lab">Pick a username</p><p class="fempty" style="font-size:15px">So friends can find you. Letters, numbers, periods and underscores.</p>${unameBox("fUname")}<p class="fmsg" id="fUnameMsg"></p></div>`}
      <div class="fsrch"><input id="fQ" type="search" value="${esc(query)}" placeholder="Search by username or name" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" aria-label="Search people"></div>
      <div class="fsec" id="fResults">${resultsHTML}</div>
      <p class="fmsg${/taken|Use 3|Couldn|isn't|Can't|Sign/.test(msg) ? " err" : ""}">${esc(msg)}</p>
      ${loadErr ? `<p class="fmsg err">${esc(loadErr)}</p>` : ""}
      ${requests.length ? `<div class="fsec"><p class="lab">Follow requests <b class="fbadge">${requests.length}</b></p>${requests.map((p) => personRow(p,
        `<button type="button" class="lk" data-decline="${esc(p.user_id)}">Decline</button><button type="button" class="solid" data-approve="${esc(p.user_id)}">Approve</button>`, handle(p.username) + " wants to follow you")).join("")}</div>` : ""}
      ${notes.length ? `<div class="fsec"><p class="lab">Notes for you</p>${notes.map(noteRow).join("")}</div>` : ""}
      <div class="fsec"><p class="lab">Following</p>${following.length || asked.length ? following.sort(byName).map((p) => { const c = cards.get(p.user_id), pal = c && c.card && c.card.palette;
          return `<button type="button" class="fp tap" data-open="${esc(p.user_id)}">${avatar(p.name || p.username, c)}<div><div class="nm">${esc(p.name || handle(p.username))}</div><div class="sb">${esc(summary(c))}</div></div>
            <span class="dots">${pal ? pal.core.map(([, h]) => `<i style="background:${esc(h)}"></i>`).join("") : ""}</span></button>`; }).join("")
          + asked.sort(byName).map((p) => personRow(p, `<button type="button" class="on" data-unfollow="${esc(p.user_id)}">Requested</button>`, "Waiting for them to approve")).join("")
        : `<p class="fempty">You're not following anyone yet. Search for a friend above.</p>`}</div>
      ${followers.length ? `<div class="fsec"><p class="lab">Followers</p>${followers.sort(byName).map((p) => { const r = rel(p.user_id);
          return personRow(p, `<button type="button" class="lk" data-remove="${esc(p.user_id)}">Remove</button>${r.iFollow ? "" : followBtn(p.user_id, r)}`); }).join("")}</div>` : ""}
      <div class="fsec"><p class="lab">What followers can see</p>
        ${sw("colors", "My colors", "Your palette and app colors")}
        ${sw("picks", "My top picks", "Your 8 best matches")}
        ${sw("got", "Recently got", "Items you've marked Got it")}
        ${sw("score", "Let friends score for me", "They can check items against your profile. Your selfie and photos stay private.")}
        <p class="fempty" style="font-size:14px">Only followers you approve see these. Anyone signed in can find your name and username in search. Everything else stays off until you switch it on.</p></div>` + foot;

    $("fClose").onclick = () => d.close();
    if ($("fShare")) $("fShare").onclick = shareMe;
    if ($("fUname")) {
      const go = () => saveUsername($("fUname"), $("fUnameGo"), $("fUnameMsg"), () => { msg = `You're @${username}. Friends can find you now.`; renderFriends(); });
      $("fUnameGo").onclick = go; $("fUname").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); go(); } };
    }
    // live search as you type
    let t = null, seq = 0;
    $("fQ").oninput = () => {
      query = $("fQ").value; clearTimeout(t);
      if (query.trim().replace(/^@/, "").length < 2) { results = null; $("fResults").innerHTML = ""; return; }
      t = setTimeout(async () => {
        const mine = ++seq;
        try { const r = await F().search(query.trim()); if (mine !== seq) return; results = r; } catch (e) { results = []; msg = e.message || String(e); }
        const y = f.scrollTop, focused = document.activeElement === $("fQ"), pos = $("fQ").selectionStart;
        renderFriends(); f.scrollTop = y; if (focused) { $("fQ").focus({ preventScroll: true }); try { $("fQ").setSelectionRange(pos, pos); } catch {} }
      }, 280);
    };
    $("fQ").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); $("fQ").blur(); } };
    const act = (sel, fn, sure) => f.querySelectorAll(sel).forEach((b) => (b.onclick = async (e) => {
      e.stopPropagation();
      if (sure && b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = sure; return; }
      b.disabled = true;
      try { await fn(b); msg = ""; await refresh(); if (query.trim().length >= 2) { try { results = await F().search(query.trim()); } catch {} } }
      catch (err) { msg = err.message || String(err); }
      const y = f.scrollTop; renderFriends(); f.scrollTop = y;
    }));
    act("[data-follow]", async (b) => { await F().follow(b.dataset.follow); });
    act("[data-unfollow]", async (b) => { await F().unfollow(b.dataset.unfollow); }, "Unfollow?");
    act("[data-approve]", async (b) => { await F().approve(b.dataset.approve); });
    act("[data-decline]", async (b) => { await F().removeFollower(b.dataset.decline); }, "Tap again");
    act("[data-remove]", async (b) => { await F().removeFollower(b.dataset.remove); }, "Tap again");
    f.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => openFriend(b.dataset.open)));
    f.querySelectorAll("[data-noterm]").forEach((b) => (b.onclick = async (e) => {
      e.stopPropagation(); const id = Number(b.dataset.noterm); b.disabled = true;
      try { await F().removeNote(id); notes = notes.filter((x) => x.id !== id); } catch (err) { msg = err.message || String(err); }
      const y = f.scrollTop; renderFriends(); f.scrollTop = y; badge();
    }));
    // opening Friends counts as reading your notes (they stay highlighted until the next time)
    if (notes.some((x) => !x.seen)) F().seenNotes().then(() => { notes.forEach((x) => (x.seen = true)); badge(); }).catch(() => {});
    f.querySelectorAll(".tg").forEach((b) => (b.onclick = () => {
      const on = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", String(on));
      shares = { ...(shares || {}), [b.dataset.k]: on }; store.set(SHARES, shares); publishSoon(300);
    }));
  }

  // ---------- notes ----------
  const PRESETS = ["This is so you!", "That color on you though", "You'd look so good in this!", "That's clean", "This one hits", "Looks sharp on you!", "Fit's hard", "That's a W!"];
  function noteRow(n) {
    const who = n.name || handle(n.username) || "A friend", key = (x) => String(x || "").trim().toLowerCase();
    const mine = groups().find((g) => key(g.name) === key(n.pick_name)), th = mine && okThumb(mine.thumb);
    return `<div class="nt${n.seen ? "" : " new"}">${avatar(who)}<div><div class="nb">${esc(n.preset)}</div><div class="nw">${esc(who)} · ${fmtDate(new Date(n.created_at).getTime())}</div>
      ${n.message ? `<p class="nm2">${esc(n.message)}</p>` : ""}
      ${n.pick_name ? `<div class="on">${th ? `<img src="${esc(th)}" alt="">` : ""}<span>On ${esc(n.pick_name)}</span></div>` : ""}</div>
      <button type="button" class="x" data-noterm="${esc(n.id)}" aria-label="Remove note">×</button></div>`;
  }
  // send a note on one of a friend's top picks: pick one line, add a message if you want
  function openNote(toId, toName, pick) {
    const d = sheet("noteSheet"), f = d.querySelector("form"); let chosen = null;
    f.innerHTML = `<div tabindex="-1" autofocus style="outline:none"></div><h3>A note for ${esc(toName)}</h3>
      <p class="fempty" style="font-size:15px">On ${esc(pick.name)}. Only ${esc(toName)} sees it.</p>
      <div class="chips" id="nPre">${PRESETS.map((t) => `<button type="button" class="chip" aria-pressed="false">${esc(t)}</button>`).join("")}</div>
      <textarea id="nMsg" maxlength="140" placeholder="Add a message (optional)" aria-label="Message"></textarea>
      <p class="fmsg" id="nOut"></p>
      <div class="btns foot"><button type="button" class="soft" id="nCancel">Cancel</button><button type="button" class="solid" id="nSend" disabled>Send</button></div>`;
    $("nPre").onclick = (e) => { const b = e.target.closest(".chip"); if (!b) return; chosen = b.textContent; $("nPre").querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); $("nSend").disabled = false; };
    $("nCancel").onclick = () => d.close();
    $("nSend").onclick = async () => {
      if (!chosen) return; const b = $("nSend"); b.disabled = true; b.textContent = "Sending…";
      try { await F().sendNote(toId, pick.name, chosen, $("nMsg").value); b.textContent = "Sent ✓"; setTimeout(() => d.close(), 700); }
      catch (e) { $("nOut").className = "fmsg err"; $("nOut").textContent = /notes|does not exist|schema cache/i.test(e.message || "") ? "Notes aren't switched on yet." : (e.message || String(e)); b.disabled = false; b.textContent = "Send"; }
    };
    if (!d.open) d.showModal();
  }

  async function shareMe() {
    if (!username) return;
    const link = location.origin + location.pathname;
    const text = `Follow me on Style: @${username}\n\nDon't have the app yet? Open this in Safari: ${link}`;
    const b = $("fShare");
    const copied = async () => { try { await navigator.clipboard.writeText(text); b.textContent = "Copied ✓"; setTimeout(() => (b.textContent = "Share"), 2000); } catch {} };
    try { if (navigator.share) { await navigator.share({ text }); return; } await copied(); }
    catch (e) { if (!e || e.name !== "AbortError") await copied(); }
  }

  async function openFriends() {
    msg = ""; const d = sheet("friendsSheet");
    await boot();
    renderFriends(); if (!d.open) d.showModal(); d.scrollTop = 0;
    refresh().then(() => { if (d.open && document.activeElement !== $("fQ")) { const f = d.querySelector("form"), y = f.scrollTop; renderFriends(); f.scrollTop = y; } });
  }

  // someone you follow, shown in their own app colors when they share their colors
  function openFriend(id) {
    const p = people.find((x) => x.user_id === id && x.direction === "out"), c = cards.get(id); if (!p) return;
    const name = p.name || handle(p.username) || "Friend";
    const k = (c && c.card) || {}, pal = k.palette, d = sheet("friendSheet"), f = d.querySelector("form");
    d.removeAttribute("style");
    if (pal && pal.t) {
      const t = pal.t, set = { "--cream": t.cream, "--plum": t.plum, "--ink": t.ink, "--muted": t.muted, "--coral": t.coral, "--dusk": t.dusk, "--good": t.good, "--bad": t.bad, "--gc": t.glow, "--line": t.line ? `rgba(${t.line},.16)` : "" };
      for (const [v, val] of Object.entries(set)) if (val && /^[#0-9a-zA-Z,.() ]+$/.test(val)) d.style.setProperty(v, val);
    }
    const row = (g, i) => { const l = okLink(g.link), nm = l ? `<a href="${esc(l)}" target="_blank" rel="noopener">${esc(g.name)}</a>` : esc(g.name);
      return `<div class="pk${i < 3 ? " top" : ""}"><img src="${esc(okThumb(g.thumb))}" alt=""><div><div class="t">#${i + 1} · ${nm}</div><div class="s">${[g.got ? `<b class="gotTag">✓ Got it</b>` : "", g.store ? esc(g.store) : "", esc(g.cat || "")].filter(Boolean).map((x) => `<span>${x}</span>`).join(" · ")}</div></div><div><button type="button" class="fnote" data-note="${i}">Note</button></div></div>`; };
    const gotFig = (g) => { const l = okLink(g.link), inner = `<img src="${esc(okThumb(g.thumb))}" alt=""><figcaption><b>${esc(g.name)}</b>${g.got ? fmtDate(g.got) : ""}</figcaption>`;
      return `<figure>${l ? `<a href="${esc(l)}" target="_blank" rel="noopener">${inner}</a>` : inner}</figure>`; };
    const nothing = !pal && !(k.picks && k.picks.length) && !(k.got && k.got.length) && !k.scoring;
    const first = esc(p.name || handle(p.username) || "them"), mineFor = forList(id);
    const forRow = (g) => { const l = okLink(g.link), nm = l ? `<a href="${esc(l)}" target="_blank" rel="noopener">${esc(g.name)}</a>` : esc(g.name);
      return `<div class="pk"><img src="${esc(okThumb(g.thumb))}" alt=""><div><div class="t">${nm}</div><div class="s">${[g.store ? esc(g.store) : "", esc(g.cat || ""), fmtDate(g.saved)].filter(Boolean).map((x) => `<span>${x}</span>`).join(" · ")}</div></div><div><div class="p">${Number(g.s).toFixed(1)}%</div><button type="button" class="rm" data-forrm="${esc(g.id)}">Remove</button></div></div>`; };
    const T = pal ? { label: pal.label, core: pal.core || [], support: pal.support || [], t: pal.t, why: "", easy: "" } : null;
    f.innerHTML = `<div tabindex="-1" autofocus style="outline:none"></div>
      <div class="fhd">${avatar(name, c)}<div><h2>${esc(p.name || "Friend")} <em>Style</em></h2>${p.username ? `<small>@${esc(p.username)}</small>` : ""}</div></div>
      ${nothing ? `<p class="fempty">${esc(p.name || "They")} hasn't shared anything yet. Once they switch on their colors, top picks or Recently got, it shows up here.</p>` : ""}
      ${k.scoring ? `<button type="button" class="solid" id="ffScore">Score something for ${first}</button>` : ""}
      ${mineFor.length ? `<div class="fsec"><p class="lab">For ${first} <span style="text-transform:none;letter-spacing:0">· only you see this</span></p>${mineFor.slice().sort((a, b) => b.s - a.s).map(forRow).join("")}</div>` : ""}
      ${k.got && k.got.length ? `<div class="fsec"><p class="lab">Recently got</p><div class="fgot">${k.got.map(gotFig).join("")}</div></div>` : ""}
      ${k.picks && k.picks.length ? `<div class="fsec"><p class="lab">Top picks</p>${k.picks.map(row).join("")}</div>` : ""}
      ${T && window.FriendColors && window.FriendColors.panel ? window.FriendColors.panel(T, { who: p.name || "Their" }) : ""}
      <div class="btns foot" style="grid-template-columns:auto 1fr"><button type="button" class="rm" id="ffRemove">Unfollow</button><button type="button" class="solid" id="ffClose">Close</button></div>`;
    $("ffClose").onclick = () => d.close();
    f.querySelectorAll("[data-note]").forEach((b) => (b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); const g = k.picks && k.picks[+b.dataset.note]; if (g) openNote(id, p.name || handle(p.username) || "them", g); }));
    if ($("ffScore")) $("ffScore").onclick = () => { StyleFor.start({ id, name: p.name || handle(p.username) || "Friend", scoring: k.scoring, t: pal && pal.t, avatar: avatar(name, c) }); };
    f.querySelectorAll("[data-forrm]").forEach((b) => (b.onclick = () => {
      if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Tap again"; return; }
      forRemove(id, b.dataset.forrm); const y = f.scrollTop; openFriend(id); d.querySelector("form").scrollTop = y;
    }));
    $("ffRemove").onclick = async (e) => {
      const b = e.currentTarget; if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Tap again"; return; }
      try { await F().unfollow(id); d.close(); await refresh(); if ($("friendsSheet") && $("friendsSheet").open) renderFriends(); } catch (err) { b.textContent = err.message || "Couldn't unfollow"; }
    };
    if (!d.open) { d.showModal(); d.scrollTop = 0; f.scrollTop = 0; }
  }

  // ---------- scoring for a friend ----------
  // Your private lists of things you scored for friends live in your own profile (synced to your account, never shared).
  const FP = () => window.FRIEND && window.FRIEND.profile;
  function forList(id) { const p = FP(); return (p && p.forFriends && p.forFriends[id]) || []; }
  function keepProfile() {
    const p = FP(); if (!p) return;
    try { localStorage.setItem("friendstyle.profile", JSON.stringify(p)); } catch {}
    (async () => { try { if (await signedIn()) await window.StyleCloud.saveProfile(p); } catch {} })();
  }
  function forRemove(id, itemId) { const p = FP(); if (!p || !p.forFriends || !p.forFriends[id]) return; p.forFriends[id] = p.forFriends[id].filter((x) => x.id !== itemId); keepProfile(); }
  const shrink = (url, px) => new Promise((res) => {
    if (!url) return res("");
    const im = new Image(); im.onload = () => { const k = Math.min(1, px / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", .72)); }; im.onerror = () => res(""); im.src = url;
  });
  const ON = [];   // the friend you're scoring for right now (at most one)
  const VARS = ["--cream", "--plum", "--ink", "--muted", "--coral", "--dusk", "--good", "--bad", "--gc", "--line"];
  const StyleFor = window.StyleFor = {
    active: () => ON[0] || null,
    start(friend) {
      ON[0] = friend;
      document.querySelectorAll("dialog[open]").forEach((x) => x.close());
      banner(); window.scrollTo({ top: 0, behavior: "smooth" });
      const file = $("file"); if (file) { file.value = ""; file.click(); }   // straight to picking a photo, like New photo
    },
    stop() { ON.length = 0; banner(); StyleFor.paint($("result")); },
    // the result panel wears the friend's colors while scoring for them
    paint(el) {
      if (!el) return; VARS.forEach((v) => el.style.removeProperty(v));
      const t = ON[0] && ON[0].t; if (!t) return;
      const set = { "--cream": t.cream, "--plum": t.plum, "--ink": t.ink, "--muted": t.muted, "--coral": t.coral, "--dusk": t.dusk, "--good": t.good, "--bad": t.bad, "--gc": t.glow, "--line": t.line ? `rgba(${t.line},.16)` : "" };
      for (const [v, val] of Object.entries(set)) if (val && /^[#0-9a-zA-Z,.() ]+$/.test(val)) el.style.setProperty(v, val);
    },
    // "your coloring" → "Emily's coloring", "suits you" → "suits Emily"
    reword(why) {
      const n = (ON[0] && ON[0].name) || "them", fix = (t) => t.replace(/\byour\b/g, n + "\u2019s").replace(/\bYour\b/g, n + "\u2019s").replace(/\byou\b/g, n);
      return why ? { good: why.good.map(fix), bad: why.bad.map(fix) } : why;
    },
    async save(id, item) {
      const p = FP(); if (!p) throw new Error("set up your profile first");
      const f = ON[0] && ON[0].id === id ? ON[0] : null;
      p.forFriends = p.forFriends || {}; const list = (p.forFriends[id] = p.forFriends[id] || []);
      list.push({ id: "f" + Date.now().toString(36), name: item.name, cat: item.cat, store: item.store, link: okLink(item.link), s: item.s, f: item.f, v: item.v, thumb: await shrink(item.thumb, 140), saved: Date.now() });
      if (list.length > 30) list.splice(0, list.length - 30);   // keeps your profile small: the 30 newest per friend
      keepProfile(); return (f && f.name) || "them";
    },
  };
  function banner() {
    let b = $("forBanner"); const f = ON[0];
    if (!f) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "forBanner"; const card = $("stageCard"); if (card) card.prepend(b); else return; }
    b.innerHTML = `${f.avatar || ""}<span>Scoring for <b>${esc(f.name)}</b></span><button type="button" id="forDone">Done</button>`;
    if (f.t && f.t.dusk) b.style.setProperty("--fd", f.t.dusk); else b.style.removeProperty("--fd");
    $("forDone").onclick = () => StyleFor.stop();
  }

  // ---------- once, for people who had an account before usernames: ask for one ----------
  function askUsername() {
    if (username || store.get(ASKED, false) || !booted) return;
    if (document.querySelector("dialog[open]") || document.body.classList.contains("setting-up")) return;
    store.set(ASKED, true);
    const d = sheet("unameSheet"), f = d.querySelector("form");
    f.innerHTML = `<div tabindex="-1" autofocus style="outline:none"></div><h3>Pick a <em>username</em></h3>
      <p class="note">Friends can now find you and follow you by username. Only people you approve see anything you share.</p>
      ${unameBox("uName")}<p class="fmsg" id="uMsg"></p>
      <div class="btns foot"><button type="button" class="soft" id="uLater">Later</button><span></span></div>`;
    const go = () => saveUsername($("uName"), $("uNameGo"), $("uMsg"), () => d.close());
    $("uNameGo").onclick = go; $("uName").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); go(); } };
    $("uLater").onclick = () => d.close();
    d.showModal();
  }

  // ---------- keep things current ----------
  window.addEventListener("pickschanged", () => { if (booted) publishSoon(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refresh(); });
  const start = () => { setTimeout(addButton, 0); setTimeout(() => refresh().then(() => setTimeout(askUsername, 400)), 1500); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  window.FriendList = { open: openFriends, refresh, publish: () => publish(true) };
})();
