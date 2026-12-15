// Friend Style colors: the palette reveal at the end of setup, a story-sized share card, and a "My colors" button to see them again.
// Uses whatever palette is applied (window.THEME), so it works for exact palettes and the six fallback families.
(function () {
  "use strict";
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (hex) => { const [r, g, b] = hexRGB(hex).map((c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (x, y) => { const a = lum(x), b = lum(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const textOn = (hex, T) => (ratio(T.t.cream, hex) >= ratio(T.t.plum, hex) ? T.t.cream : T.t.plum);
  const cap = (s) => String(s || "").replace(/^./, (m) => m.toUpperCase());
  const name = () => (window.FRIEND && (window.FRIEND.profile && window.FRIEND.profile.name || window.FRIEND.name)) || "";

  // ---------- styles ----------
  const css = document.createElement("style");
  css.textContent = `
.cr{display:grid;gap:12px}
.cr .cr-kind{font-family:var(--serif);font-size:34px;line-height:1.05;color:var(--plum);margin:0}
.cr .cr-kind em{font-style:italic}
.cr-core{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.cr-tile{position:relative;aspect-ratio:1/.72;border-radius:22px;display:flex;align-items:flex-end;padding:14px 16px;font-size:18px;font-weight:500;line-height:1.15;box-shadow:0 10px 26px rgba(0,0,0,.16),inset 0 0 0 1px rgba(0,0,0,.06)}
.cr-tile small{position:absolute;top:12px;left:16px;font-size:13px;font-weight:400;opacity:.75;letter-spacing:.05em}
.cr-sup{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 8px}
.cr-dot{display:grid;justify-items:center;gap:6px;text-align:center;font-size:15px;line-height:1.15;color:var(--ink)}
.cr-dot span{width:46px;height:46px;border-radius:50%;box-shadow:0 4px 12px rgba(0,0,0,.12),inset 0 0 0 1px rgba(0,0,0,.08)}
.cr .lab{display:block;margin:6px 0 0;font-size:13px;color:var(--muted);letter-spacing:.06em;text-transform:uppercase}
.cr .note{margin:0;font-size:16px;color:var(--muted)}
.cr .note{line-height:1.5;text-wrap:pretty}.cr .cr-sup+.note{margin-top:4px}
/* My colors fits on one screen: a little less space up top and around the dots pays for the room the text needs */
#colorsSheet[open]{display:flex;flex-direction:column;overflow:hidden}#colorsSheet form{gap:10px;flex:1 1 auto;min-height:0}#colorsSheet .cr{gap:9px}#colorsSheet .cr .lab{margin-top:2px}
#colorsSheet .cr-sup{gap:8px 8px}#colorsSheet .cr-dot{gap:4px}#colorsSheet .cr-dot span{width:40px;height:40px}
#colorsSheet .cs-xbar{position:sticky;top:0;height:0;z-index:3}
#colorsSheet .cs-x{position:absolute;right:-4px;top:-2px;width:40px;height:40px;min-height:0;padding:0;border-radius:50%;display:grid;place-items:center;background:rgba(31,42,68,.08);color:var(--plum)}
#colorsSheet .btns{margin-top:6px;position:sticky;bottom:0;padding:26px 0 2px;display:grid;grid-template-columns:1fr 1fr;gap:8px;background:linear-gradient(rgba(var(--cream-rgb,243,238,227),0),var(--cream) 24px)}
#colorsSheet .btns button{width:100%;margin:0}
.cr-btns{display:grid;gap:10px}
.cr.go .cr-tile{animation:crPop .62s cubic-bezier(.2,.9,.25,1.25) both;animation-delay:calc(var(--i) * 260ms + 350ms)}
.cr.go .cr-dot{animation:crUp .5s ease both;animation-delay:calc(var(--i) * 90ms + 1500ms)}
.cr.go .cr-kind,.cr.go .cr-after{animation:crUp .6s ease both;animation-delay:var(--d,0ms)}
@keyframes crPop{from{opacity:0;transform:scale(.55) translateY(18px)}to{opacity:1;transform:none}}
@keyframes crUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
#myColors{justify-self:start;display:inline-flex;align-items:center;gap:10px;min-height:40px;padding:6px 14px 6px 8px;font-weight:500;font-size:16px;color:var(--plum);background:rgba(255,255,255,.6);box-shadow:inset 0 0 0 1px var(--line)}
#myColors i{display:flex}
#myColors i b{width:20px;height:20px;border-radius:50%;margin-right:-5px;box-shadow:0 0 0 2px var(--cream)}
#myColors i b:last-child{margin-right:0}
#myColors::after{content:"›";opacity:.5}
#colorsSheet form{padding-bottom:calc(env(safe-area-inset-bottom) + 18px);overflow-y:auto}
/* icon color picker on the name screen */
.icp{display:flex;align-items:center;gap:16px}
.icp img{width:72px;height:72px;border-radius:17px;flex:none;box-shadow:0 6px 18px rgba(0,0,0,.18)}
.icp-sw{display:flex;flex-wrap:wrap;gap:8px}
.icp-sw button{width:34px;height:34px;min-height:0;padding:0;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}
.icp-sw button[aria-checked=true]{box-shadow:0 0 0 3px var(--cream),0 0 0 5px var(--plum)}
/* setup screens: soft blooms of the palette drift slowly across the background */
#flow{position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0;transition:opacity 1.2s ease}
body.setting-up #flow{opacity:1}
#flow i{position:absolute;width:85vmax;height:85vmax;border-radius:50%;will-change:transform}
#flow i:nth-child(1){left:-35vmax;top:-20vmax;background:radial-gradient(closest-side,rgba(var(--gc),.42),rgba(var(--gc),0));animation:fl1 24s ease-in-out infinite alternate}
#flow i:nth-child(2){right:-40vmax;top:20vh;background:radial-gradient(closest-side,color-mix(in srgb,var(--good) 34%,transparent),transparent);animation:fl2 31s ease-in-out infinite alternate}
#flow i:nth-child(3){left:-20vmax;bottom:-45vmax;background:radial-gradient(closest-side,color-mix(in srgb,var(--dusk) 30%,transparent),transparent);animation:fl3 37s ease-in-out infinite alternate}
#flow i:nth-child(4){right:-30vmax;top:-40vmax;background:radial-gradient(closest-side,color-mix(in srgb,var(--cream) 70%,transparent),transparent);animation:fl2 43s ease-in-out infinite alternate-reverse}
@keyframes fl1{from{transform:translate(0,0) scale(1)}50%{transform:translate(28vw,18vh) scale(1.15)}to{transform:translate(10vw,42vh) scale(.95)}}
@keyframes fl2{from{transform:translate(0,0) scale(1.05)}50%{transform:translate(-30vw,-12vh) scale(.9)}to{transform:translate(-12vw,24vh) scale(1.12)}}
@keyframes fl3{from{transform:translate(0,0) scale(.95)}50%{transform:translate(22vw,-26vh) scale(1.12)}to{transform:translate(-8vw,-10vh) scale(1)}}
#cardView{position:fixed;inset:0;z-index:100;display:grid;place-items:center;gap:12px;align-content:center;background:rgba(16,22,36,.94);padding:calc(env(safe-area-inset-top) + 20px) 24px calc(env(safe-area-inset-bottom) + 20px)}
#cardView img{max-width:100%;max-height:78vh;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.4);-webkit-touch-callout:default}
#cardView p{margin:0;color:#fff;font-size:16px;text-align:center;opacity:.9}
`;
  document.head.appendChild(css);

  // ---------- the palette panel (used by the reveal and the My colors sheet) ----------
  function panel(T, opts = {}) {
    const core = T.core.map(([n, h], i) => `<div class="cr-tile" style="--i:${i};background:${h};color:${textOn(h, T)}"><small>${i + 1}</small>${esc(n)}</div>`).join("");
    const sup = T.support.map(([n, h], i) => `<div class="cr-dot" style="--i:${i}"><span style="background:${h}"></span>${esc(n)}</div>`).join("");
    return `<div class="cr${opts.animate ? " go" : ""}">
      <p class="lab">${opts.who ? esc(opts.who) + "’s colors" : "Your colors"}</p>
      <h2 class="cr-kind" style="--d:150ms">${esc(cap(T.label)).replace(/(\S+-\S+)/g, '<span style="white-space:nowrap">$1</span>')}</h2>
      <p class="lab">${opts.who ? "Core four" : "Your core four"}</p>
      <div class="cr-core">${core}</div>
      <p class="lab cr-after" style="--d:1400ms">Also great</p>
      <div class="cr-sup">${sup}</div>
      ${opts.who ? "" : `<p class="note cr-after" style="--d:2100ms">${esc(T.why)}</p>
      <p class="note cr-after" style="--d:2200ms">Go easy on: ${esc(T.easy)}.</p>`}
    </div>`;
  }

  // ---------- the share card: 1080 x 1920, sized for a story or a camera roll ----------
  function wrap(x, text, maxW) {
    const words = String(text).split(" "), lines = []; let line = "";
    for (const w of words) { const t = line ? line + " " + w : w; if (line && x.measureText(t).width > maxW) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line); return lines;
  }
  function rr(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
  async function cardBlob(T, who) {
    try { await Promise.all(['400 100px "Instrument Serif"', 'italic 400 100px "Instrument Serif"', '400 40px "Alegreya Sans"', '500 40px "Alegreya Sans"'].map((f) => document.fonts.load(f))); } catch {}
    const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"), t = T.t;
    const serif = '"Instrument Serif", Georgia, serif', sans = '"Alegreya Sans", system-ui, sans-serif';
    // background: their light color, warmed by a soft glow of their accent at the top
    x.fillStyle = t.cream; x.fillRect(0, 0, W, H);
    const g = x.createRadialGradient(W / 2, 120, 40, W / 2, 120, 1000); g.addColorStop(0, `rgba(${t.glow},.38)`); g.addColorStop(1, `rgba(${t.glow},0)`); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // title
    x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = t.plum;
    x.font = `500 34px ${sans}`; x.globalAlpha = .7; x.fillText("M Y   C O L O R S", W / 2, 190); x.globalAlpha = 1;
    const nm = who || "My"; let size = 150;
    const measure = () => { x.font = `400 ${size}px ${serif}`; const a = x.measureText(nm + " ").width; x.font = `italic 400 ${size}px ${serif}`; return a + x.measureText("Style").width; };
    while (measure() > W - 140 && size > 80) size -= 6;
    const total = measure(); x.textAlign = "left"; let X0 = (W - total) / 2;
    x.font = `400 ${size}px ${serif}`; x.fillText(nm + " ", X0, 340); X0 += x.measureText(nm + " ").width;
    x.font = `italic 400 ${size}px ${serif}`; x.fillText("Style", X0, 340);
    x.textAlign = "center"; x.font = `italic 400 60px ${serif}`; x.fillStyle = t.dusk; x.fillText(cap(T.label), W / 2, 440);
    // core four: big tiles
    const pad = 90, gap = 30, tw = (W - pad * 2 - gap) / 2, th = 400, top = 520;
    T.core.forEach(([n, h], i) => {
      const X = pad + (i % 2) * (tw + gap), Y = top + Math.floor(i / 2) * (th + gap);
      x.save(); x.shadowColor = "rgba(0,0,0,.18)"; x.shadowBlur = 40; x.shadowOffsetY = 14; rr(x, X, Y, tw, th, 44); x.fillStyle = h; x.fill(); x.restore();
      const ink = textOn(h, T); x.fillStyle = ink; x.textAlign = "left";
      x.font = `400 30px ${sans}`; x.globalAlpha = .75; x.fillText(String(i + 1), X + 34, Y + 60); x.globalAlpha = 1;
      x.font = `500 46px ${sans}`; const ls = wrap(x, n, tw - 68);
      ls.forEach((l, k) => x.fillText(l, X + 34, Y + th - 40 - (ls.length - 1 - k) * 52));
    });
    // also great: six dots
    const sy = top + th * 2 + gap + 110; x.textAlign = "center"; x.fillStyle = t.plum;
    x.font = `500 30px ${sans}`; x.globalAlpha = .7; x.fillText("A L S O   G R E A T", W / 2, sy); x.globalAlpha = 1;
    const cols = Math.min(6, T.support.length), cw = (W - 120) / cols;
    T.support.slice(0, 6).forEach(([n, h], i) => {
      const cx = 60 + cw * i + cw / 2, cy = sy + 100;
      x.save(); x.shadowColor = "rgba(0,0,0,.14)"; x.shadowBlur = 18; x.shadowOffsetY = 6; x.beginPath(); x.arc(cx, cy, 52, 0, Math.PI * 2); x.fillStyle = h; x.fill(); x.restore();
      x.beginPath(); x.arc(cx, cy, 52, 0, Math.PI * 2); x.strokeStyle = "rgba(0,0,0,.08)"; x.lineWidth = 2; x.stroke();
      x.fillStyle = t.ink; x.font = `400 27px ${sans}`; wrap(x, n, cw - 14).forEach((l, k) => x.fillText(l, cx, cy + 100 + k * 32));
    });
    // footer mark: their initial and an italic s, like the app icon
    const fy = H - 120, L = (window.FriendThemes && window.FriendThemes.initials(who)) || "S";
    x.font = `400 64px ${serif}`; const w1 = x.measureText(L).width; x.font = `italic 400 64px ${serif}`; const w2 = x.measureText("s").width;
    const bw = 104, bx = W / 2 - bw / 2, by = fy - 76; const bg = x.createLinearGradient(0, by, 0, by + bw); bg.addColorStop(0, t.dusk); bg.addColorStop(1, t.plum);
    rr(x, bx, by, bw, bw, 26); x.fillStyle = bg; x.fill();
    x.fillStyle = t.cream; x.textAlign = "left"; const mx = W / 2 - (w1 + w2 - 3) / 2;
    x.font = `400 64px ${serif}`; x.fillText(L, mx, by + 72); x.font = `italic 400 64px ${serif}`; x.fillText("s", mx + w1 - 3, by + 72);
    return new Promise((res) => c.toBlob((b) => res(b), "image/png"));
  }

  // ---------- sharing ----------
  let ready = null;   // made ahead of time, so the tap can open the share menu right away
  function prepare() { const T = window.THEME, who = name(); ready = cardBlob(T, who).then((b) => b && new File([b], `${who || "My"} Style colors.png`, { type: "image/png" })); return ready; }
  function showImage(file) {
    const url = URL.createObjectURL(file), v = document.createElement("div"); v.id = "cardView";
    v.innerHTML = `<img alt="Your colors card" src="${url}"><p>Press and hold the card to save or share it.<br>Tap outside it to close.</p>`;
    v.onclick = (e) => { if (e.target.tagName !== "IMG") { v.remove(); URL.revokeObjectURL(url); } };
    document.body.appendChild(v);
  }
  async function share(btn) {
    const label = btn.textContent; btn.textContent = "Making your card…";
    try {
      const file = await (ready || prepare()); btn.textContent = label;
      if (!file) throw new Error("no card");
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; } catch (e) { if (e && e.name === "AbortError") return; }
      }
      showImage(file);
    } catch { btn.textContent = "Couldn't make the card"; setTimeout(() => (btn.textContent = label), 2500); }
  }

  // ---------- the reveal at the end of setup ----------
  function reveal(p, faceText) {
    const T = window.THEME;
    prepare();
    return `<p class="kick">You're all set</p><h1>${esc(p.name)} <em>Style</em></h1>
      <div class="card su-card">${panel(T, { animate: true })}
        <div class="cr-btns cr cr-after go" style="--d:2300ms"><button class="soft" id="crShare" type="button">Share my colors</button></div></div>
      <div class="card su-card"><h3>Your <em>face</em></h3><p class="note">${esc(faceText)}</p></div>
      ${window.FriendLooks ? `<div class="card su-card" id="lkCard"><h3>Your <em>look</em></h3>
        <p class="lk-why">We picked <b id="lkName">${esc(window.FriendLooks.name(p.look))}</b> from your face reading. Tap any look to try it. You can change it anytime from your account.</p>
        ${window.FriendLooks.tiles(p.look, p.lookSuggested)}</div>` : ""}
      <p class="note">The app now uses your colors, and its background is shaped from your face. You can see your colors again anytime with <b>My colors</b> at the top.</p>`;
  }
  function wireReveal() {
    const b = document.getElementById("crShare"); if (b) b.onclick = () => share(b);
    const c = document.getElementById("lkCard"); if (c && window.FriendLooks) window.FriendLooks.wire(c);
  }

  // ---------- My colors: a button at the top of the app and a sheet ----------
  function openSheet() {
    let d = document.getElementById("colorsSheet");
    if (!d) { d = document.createElement("dialog"); d.className = "sheet"; d.id = "colorsSheet"; d.innerHTML = `<form method="dialog"></form>`; document.body.appendChild(d);
      d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); }
    const f = d.querySelector("form");
    f.innerHTML = `<div tabindex="-1" autofocus style="outline:none"></div><div class="cs-xbar"><button type="button" class="cs-x" id="csClose" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div>${panel(window.THEME, { animate: true })}
      <div class="btns"><button type="button" class="solid" id="csShare">Share my colors</button>${window.FriendStory ? `<button type="button" class="soft" id="csPlay">Play my reveal</button>` : ""}</div>`;
    f.querySelector("#csShare").onclick = (e) => share(e.target);
    f.querySelector("#csClose").onclick = () => d.close();
    const pl = f.querySelector("#csPlay"); if (pl) pl.onclick = () => { d.close(); window.FriendStory.play({ name: name(), doneLabel: "Done" }); };
    prepare(); d.showModal(); d.scrollTop = 0; f.scrollTop = 0; requestAnimationFrame(() => { d.scrollTop = 0; f.scrollTop = 0; });
  }
  function addButton() {
    if (!window.FRIEND || !window.FRIEND.profile || !window.THEME || document.getElementById("myColors")) return;
    const top = document.getElementById("top"); if (!top) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "myColors";
    b.innerHTML = `<i>${window.THEME.core.map(([, h]) => `<b style="background:${h}"></b>`).join("")}</i>My colors`;
    b.onclick = openSheet; top.appendChild(b);
  }
  function addFlow() { const sky = document.getElementById("sky"); if (!sky || document.getElementById("flow")) return; const f = document.createElement("div"); f.id = "flow"; f.setAttribute("aria-hidden", "true"); f.innerHTML = "<i></i><i></i><i></i><i></i>"; sky.appendChild(f); }
  const boot = () => { addButton(); addFlow(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  window.FriendColors = { reveal, wireReveal, openSheet, share, cardBlob, addButton, panel, prepareCard: prepare };
})();
