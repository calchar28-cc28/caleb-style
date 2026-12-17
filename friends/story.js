// Friend Style story reveal: a tap-through, Wrapped-style reveal of someone's palette.
// A countdown from #4 to #1 gives each core color its own full screen: tap anywhere and the color floods out from your finger.
// Tap the left edge to go back. Uses whatever palette is applied (window.THEME).
(function () {
  "use strict";
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (hex) => { const [r, g, b] = hexRGB(hex).map((c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (x, y) => { const a = lum(x), b = lum(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const textOn = (hex, T) => (ratio(T.t.cream, hex) >= ratio(T.t.plum, hex) ? T.t.cream : T.t.plum);
  const cap = (s) => String(s || "").replace(/^./, (m) => m.toUpperCase());
  const keepWhole = (s) => esc(s).replace(/(\S+-\S+)/g, '<span class="nb">$1</span>');
  const hapt = (k) => { try { if (typeof window.buzz === "function") window.buzz(k); } catch {} };

  const css = document.createElement("style");
  css.textContent = `
#story{position:fixed;inset:0;z-index:300;overflow:hidden;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:var(--sans)}
#story .st-bars{position:absolute;z-index:5;top:calc(env(safe-area-inset-top) + 10px);left:12px;right:12px;display:flex;gap:4px;pointer-events:none}
#story .st-bars i{flex:1;height:3px;border-radius:3px;background:var(--st-track,rgba(0,0,0,.14));overflow:hidden}
#story .st-bars i b{display:block;height:100%;width:0;background:var(--st-ink,#1F2A44);transition:width .5s ease}
#story .st-bars i.done b{width:100%}
#story .st-skip{position:absolute;z-index:6;top:calc(env(safe-area-inset-top) + 22px);right:10px;padding:10px 12px;font:500 15px var(--sans);color:var(--st-ink);opacity:.6;background:none;border:0}
#story .st-slide{position:absolute;inset:0;display:grid;align-content:center;gap:14px;padding:calc(env(safe-area-inset-top) + 64px) 30px calc(env(safe-area-inset-bottom) + 64px);animation:stIn .45s ease both}
#story h2{font-family:var(--serif);font-weight:400;line-height:1.02;margin:0;color:inherit}
#story .st-kick{margin:0;font-size:14px;letter-spacing:.14em;text-transform:uppercase;opacity:.7}
#story .st-say{margin:0;font-family:var(--serif);font-size:34px;line-height:1.12}
#story .st-say em,#story h2 em{font-style:italic}
#story .st-hint{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 28px);margin:0;text-align:center;font-size:15px;opacity:0;animation:stHint 2.4s ease infinite;animation-delay:var(--hd,1.6s)}
#story .up{opacity:0;animation:stUp .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--d,0ms)}
#story .now .up,#story .now .pop{animation-delay:0ms!important;animation-duration:.25s!important}
/* the countdown: a mystery orb, then the color floods from where you tapped */
#story .st-pre{display:grid;gap:10px}
#story .st-pre .st-big{font-family:var(--serif);font-size:150px;line-height:.9;margin:0 0 0 -6px}
#story .st-press{margin:40px 0 0;font-size:17px;letter-spacing:.08em}
#story .st-press{animation:stUp .7s cubic-bezier(.2,.8,.2,1) both,stBreathe 2.4s ease-in-out 1.4s infinite;animation-delay:var(--d),1.4s}
#story .st-flood{--x:50%;--y:50%;position:absolute;inset:0;clip-path:circle(0px at var(--x) var(--y));transition:clip-path .9s cubic-bezier(.65,0,.25,1);display:grid;align-content:end;gap:6px;padding:calc(env(safe-area-inset-top) + 64px) 30px calc(env(safe-area-inset-bottom) + 96px)}
#story .st-flood.open{clip-path:circle(160vmax at var(--x) var(--y))}
#story .st-flood::before{content:"";position:absolute;inset:-20%;background:radial-gradient(circle at 30% 25%,rgba(255,255,255,.16),transparent 45%),radial-gradient(circle at 75% 80%,rgba(0,0,0,.22),transparent 50%);animation:stDrift 9s ease-in-out infinite alternate;pointer-events:none}
#story .st-flood>*{position:relative}#story .st-flood>.st-hint{position:absolute}
#story .st-flood .st-rank{font-family:var(--serif);font-size:190px;line-height:.8;margin:0 0 6px -6px;opacity:0}
#story .st-flood .st-rank em{font-size:.5em;vertical-align:.7em;margin-right:2px}
#story .st-flood h2{font-size:64px;opacity:0}
#story .st-flood .st-hex{margin:0;font-size:15px;letter-spacing:.12em;opacity:0}
#story .st-flood .st-line{margin:8px 0 0;font-size:19px;line-height:1.4;max-width:20em;opacity:0}
#story .st-flood.open .st-rank{animation:stUp .8s cubic-bezier(.2,.8,.2,1) .45s both}
#story .st-flood.open h2{animation:stUp .8s cubic-bezier(.2,.8,.2,1) .7s both}
#story .st-flood.open .st-hex{animation:stFade .8s ease 1.05s both;--to:.6}
#story .st-flood.open .st-line{animation:stFade .8s ease 1.3s both;--to:.9}
#story .st-flood.shown,#story .st-flood.shown *{transition:none!important;animation-delay:0ms!important;animation-duration:.01s!important}
#story .st-flood.best::after{content:"";position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 120px 10px rgba(var(--glow),.55);opacity:0;animation:stGlow 2.8s ease 1s infinite}
/* also great + finale */
#story .st-dots{display:grid;grid-template-columns:repeat(3,1fr);gap:22px 10px;margin-top:18px}
#story .st-dots div{display:grid;justify-items:center;gap:8px;text-align:center;font-size:16px;line-height:1.15}
#story .st-dots span{width:78px;height:78px;border-radius:50%;box-shadow:0 10px 26px rgba(0,0,0,.16),inset 0 0 0 1px rgba(0,0,0,.08)}
#story .pop{opacity:0;animation:stPop .6s cubic-bezier(.2,.9,.25,1.3) both;animation-delay:var(--d,0ms)}
#story .st-four{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0 6px}
#story .st-six{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin:4px 0 2px}
#story .st-six div{display:grid;justify-items:center;align-content:start;gap:6px;text-align:center;font-size:12.5px;line-height:1.15}
#story .st-six span{width:42px;height:42px;border-radius:50%;box-shadow:0 6px 16px rgba(0,0,0,.14),inset 0 0 0 1px rgba(0,0,0,.08)}
#story .st-four div{aspect-ratio:1/.7;border-radius:22px;display:flex;align-items:flex-end;padding:12px 14px;font-size:17px;font-weight:500;box-shadow:0 10px 26px rgba(0,0,0,.16)}
#story .st-btns{display:grid;gap:10px;margin-top:10px}
#story .st-btns button{min-height:52px;border-radius:999px;font:500 17px var(--sans);border:0}
/* type: balanced lines (no lone last words), lining numbers so 3, 4 and 1 sit on the line, and room for script swashes */
#story .st-say,#story .st-line{text-wrap:balance}
#story h2 em:not(.plain){white-space:nowrap}
#story .nb{white-space:nowrap}
:root[data-look=romantic] #story .g{white-space:nowrap}
#story .st-rank,#story .st-big,#story h2,#story .st-say{font-variant-numeric:lining-nums}
#story .st-flood .st-rank{margin-bottom:10px}
#story .st-flood h2{line-height:1.05}
:root[data-look=romantic] #story h2{line-height:1.2;padding-bottom:.18em}
:root[data-look=romantic] #story h2 em{font-size:.94em}
:root[data-look=romantic] #story em.plain{font-family:var(--serif);font-style:italic;font-size:1em}
:root[data-look=romantic] #story .st-slide,:root[data-look=romantic] #story .st-flood{padding-left:36px;padding-right:30px}
@keyframes stIn{from{opacity:0}to{opacity:1}}
@keyframes stUp{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
@keyframes stFade{from{opacity:0}to{opacity:var(--to,1)}}
@keyframes stPop{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
@keyframes stHint{0%,100%{opacity:0}40%,70%{opacity:.6}}
@keyframes stBreathe{0%,100%{opacity:1}50%{opacity:.45}}
@keyframes stDrift{from{transform:translate(-4%,-3%)}to{transform:translate(4%,3%)}}
@keyframes stGlow{0%,100%{opacity:0}50%{opacity:1}}
`;
  document.head.appendChild(css);

  // ---------- why each core color works for this person, from their own skin, hair and eye readings ----------
  // Each color gets the strongest reason that's true for it, and no two colors get the same kind of reason.
  function reasons(core, prof) {
    const FP = window.FriendPalette, cl = prof && prof.coloring_lab;
    if (!FP || !FP.read || !Array.isArray(cl) || cl.length < 5) return null;
    let p; try { p = FP.read({ skin: cl[0], hair: cl[2], eye: cl[3].map((v, i) => (v + cl[4][i]) / 2) }); } catch { return null; }
    const Cc = (l) => Math.hypot(l[1], l[2]), Hh = (l) => (Math.atan2(l[2], l[1]) * 180 / Math.PI + 360) % 360;
    const hd = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
    const hair = Cc(p.hair) > 25 && Hh(p.hair) < 75 && p.depth > 30 ? "red" : p.depth < 20 ? "near-black" : p.depth < 35 ? "dark" : p.depth < 55 ? "brown" : "light";
    const contrast = p.contrast >= 40 ? "strong" : p.contrast >= 25 ? "medium" : "soft";
    const eh = Hh(p.eye), ec = Cc(p.eye);
    const eyeWord = ec < 3 ? "depth" : eh < 70 ? "warm brown" : eh < 125 ? "olive" : eh < 200 ? "green" : eh < 300 ? "blue" : "color";
    const hueWord = (l) => { const h = Hh(l); return h < 40 || h >= 345 ? "red" : h < 70 ? "rust" : h < 100 ? "gold" : h < 130 ? "olive" : h < 170 ? "green" : h < 250 ? "teal" : h < 320 ? "blue" : "plum"; };
    const used = new Set();
    const rules = [
      ["eyes", (l) => Cc(l) > 10 && ec >= 3 && hd(Hh(l), eh) < 75, (l) => hueWord(l) === eyeWord ? `It brings out the ${eyeWord} in your eyes.` : `The ${hueWord(l)} in it brings out the ${eyeWord} in your eyes.`],
      ["skin", (l) => Cc(l) > 25 && hd(Hh(l), (p.skinHue + 180) % 360) < 90, (l, n) => `${n.toLowerCase().includes(hueWord(l)) ? "It" : (Cc(l) > 30 ? "Rich " : "") + hueWord(l)} sets off your skin tone, so your face looks clearer and brighter.`],
      ["frame", (l) => Cc(l) < 14 && l[0] < 32 && p.depth < 40, () => `It's a dark neutral that frames your face the way your ${hair} hair does.`],
      ["depth", (l) => Math.abs(l[0] - (18 + 0.6 * p.depth + (p.contrast < 30 ? 15 : 0))) < 13, (l) => p.depth < 40
        ? `It's nearly as deep as your ${hair} hair, so it matches the ${contrast} contrast you already have.`
        : `Its depth sits close to your ${hair} hair, so it looks like it belongs with you.`],
      ["bold", (l) => Math.abs(Cc(l) - (10 + 26 * p.clarity + 12 * Math.min(1, Math.max(0, p.contrast / 60)))) < 16, (l) => contrast === "soft"
        ? "It's soft and blended like your features, so it never overpowers you."
        : Cc(l) >= 22 ? `It's bold enough to keep up with the ${contrast} contrast between your hair and skin.`
        : "It's quiet enough that your face stays the focus."],
      ["temp", () => true, () => p.warmth > 0.15 ? "Its warmth matches the warm undertone in your skin."
        : p.warmth < -0.15 ? "Its cool tone matches the cool undertone in your skin." : "It sits right between warm and cool, like your undertone."],
    ];
    return core.map(([n, h]) => {
      const l = FP.lab(h), r = rules.find(([k, ok]) => !used.has(k) && ok(l));
      if (!r) return "It sits well with your skin, hair and eyes.";
      used.add(r[0]); const s = r[2](l, n); return s.charAt(0).toUpperCase() + s.slice(1);
    });
  }

  function play(opts = {}) {
    const T = window.THEME; if (!T || !T.core) { if (opts.onDone) opts.onDone(); return; }
    const t = T.t, name = opts.name || "";
    const core = T.core.slice(0, 4), n = core.length;
    const sentences = String(T.why || "").match(/[^.!?]+[.!?]+/g) || [];
    // a light screen for the build-up, unless their colors are light (then dark, so each flood still lands)
    const lightCore = core.filter(([, h]) => lum(h) > .35).length >= 2;
    const pre = lightCore ? { bg: t.plum, ink: t.cream } : { bg: t.cream, ink: t.plum };
    const why = reasons(core, opts.profile || (window.FRIEND && window.FRIEND.profile));
    const line = (r) => why ? (r === 1 ? "Your best color. " : "") + why[r - 1] : (r === 1 ? "Your best color. Reach for it first." : "One of your core four.");

    const slides = [];
    slides.push({ bg: t.plum, ink: t.cream, html: () => `
      <h2 class="up" style="--d:300ms;font-size:68px"><span class="nb">Hey${name ? " " + esc(name) : ""}<em>.</em></span></h2>
      <p class="st-say up" style="--d:1300ms">Here's what looks <span class="nb"><em>best on you.</em></span></p>
      <p class="st-hint" style="--hd:2.4s">Tap to start</p>`, busy: 2000 });
    slides.push({ ...pre, html: () => `
      <p class="st-kick up" style="--d:100ms">First, your skin, hair and eyes</p>
      ${sentences.map((s, i) => `<p class="st-say up" style="--d:${400 + i * 1100}ms;font-size:30px">${esc(s.trim())}</p>`).join("")}
      <p class="st-kick up" style="--d:${500 + sentences.length * 1100}ms;margin-top:26px">That makes you</p>
      <h2 class="up" style="--d:${900 + sentences.length * 1100}ms;font-size:46px"><em class="plain">${keepWhole(cap(T.label))}</em></h2>
      <p class="st-hint" style="--hd:${(1700 + sentences.length * 1100) / 1000}s">Tap to continue</p>`, busy: 1300 + sentences.length * 1100 });
    slides.push({ ...pre, html: () => `
      <p class="st-kick up" style="--d:100ms">Now for the good part</p>
      <h2 class="up" style="--d:500ms;font-size:60px">Your <span class="g">core <em>four.</em></span></h2>
      <p class="st-say up" style="--d:1300ms;font-size:28px">Counting down to <span class="nb">your #1.</span></p>
      <p class="st-hint" style="--hd:2.2s">Tap to begin</p>`, busy: 1500 });
    for (let r = n; r >= 1; r--) {
      const [cn, h] = core[r - 1], ink = textOn(h, T);
      slides.push({ ...pre, core: r, color: h, html: (shown) => `
        <div class="st-pre">
          <p class="st-kick up" style="--d:100ms">${r === 1 ? "And finally" : r === n ? "Starting with" : "Next up"}</p>
          <p class="st-big up" style="--d:300ms">#${r}</p>
          <p class="st-press up" style="--d:700ms">Tap to reveal</p>
        </div>
        <div class="st-flood${r === 1 ? " best" : ""}${shown ? " open shown" : ""}" style="background:${h};color:${ink};--glow:${t.glow}">
          <p class="st-rank"><em>#</em>${r}</p>
          <h2>${keepWhole(cn)}</h2>
          <p class="st-hex">${esc(h.toUpperCase())}</p>
          <p class="st-line">${esc(line(r))}</p>
          <p class="st-hint" style="--hd:2.4s;bottom:calc(env(safe-area-inset-bottom) + 34px)">Tap to continue</p>
        </div>` });
    }
    slides.push({ bg: t.cream, ink: t.plum, html: () => `
      <p class="st-kick up" style="--d:100ms">Plus six more</p>
      <h2 class="up" style="--d:350ms;font-size:52px">Also <span class="g">great <em>on you</em></span></h2>
      <div class="st-dots">${T.support.slice(0, 6).map(([dn, h], i) => `<div class="pop" style="--d:${900 + i * 260}ms"><span style="background:${h}"></span>${esc(dn)}</div>`).join("")}</div>
      <p class="st-hint" style="--hd:3s">Tap to continue</p>`, busy: 900 + 6 * 260 + 400 });
    slides.push({ bg: t.cream, ink: t.plum, html: () => `
      <p class="st-kick up" style="--d:100ms">One heads-up</p>
      <h2 class="up" style="--d:400ms;font-size:50px">Go <span class="g">easy <em>on</em></span></h2>
      <p class="st-say up" style="--d:1000ms;font-size:30px">${esc(cap(T.easy))}.</p>
      <p class="st-say up" style="--d:1900ms;font-size:20px;font-family:var(--sans);opacity:.75">Away from your face, they're fine.</p>
      <p class="st-hint" style="--hd:2.6s">Tap to continue</p>`, busy: 2200 });
    slides.push({ bg: t.cream, ink: t.plum, finale: true, html: () => `
      <h2 class="up" style="--d:200ms;font-size:52px">Your <em>colors.</em></h2>
      <p class="st-say up" style="--d:650ms;font-size:22px;font-family:var(--sans);opacity:.8">Straight from your eyes, skin and hair.</p>
      <div class="st-four">${core.map(([cn, h], i) => `<div class="pop" style="--d:${700 + i * 160}ms;background:${h};color:${textOn(h, T)}">${esc(cn)}</div>`).join("")}</div>
      <div class="st-six">${T.support.slice(0, 6).map(([dn, h], i) => `<div class="pop" style="--d:${1400 + i * 110}ms"><span style="background:${h}"></span>${esc(dn)}</div>`).join("")}</div>
      <div class="st-btns up" style="--d:2200ms">
        <button type="button" id="stShare" style="background:${t.plum};color:${t.cream}">Share my colors</button>
        <button type="button" id="stDone" style="background:rgba(255,255,255,.7);color:${t.plum};box-shadow:inset 0 0 0 1px rgba(${t.line},.25)">${esc(opts.doneLabel || "See everything")}</button>
      </div>` });

    const root = document.createElement("div"); root.id = "story";
    root.innerHTML = `<div class="st-bars">${slides.map(() => "<i><b></b></i>").join("")}</div><button class="st-skip" type="button">Skip</button><div class="st-stage"></div>`;
    document.body.appendChild(root);
    const stage = root.querySelector(".st-stage"), bars = [...root.querySelectorAll(".st-bars i")];
    let at = -1, enteredAt = 0; const revealed = new Set();
    const prevScroll = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden";
    try { if (window.FriendColors && window.FriendColors.prepareCard) window.FriendColors.prepareCard(); } catch {}

    function close() {
      root.style.transition = "opacity .35s ease"; root.style.opacity = "0";
      setTimeout(() => { root.remove(); document.documentElement.style.overflow = prevScroll; if (opts.onDone) opts.onDone(); }, 350);
    }
    function go(i) {
      if (i < 0) return; if (i >= slides.length) return close();
      at = i; enteredAt = Date.now(); const S = slides[i];
      root.style.background = S.bg; root.style.color = S.ink;
      root.style.setProperty("--st-ink", S.core && revealed.has(i) ? textOn(S.color, T) : S.ink);
      root.style.setProperty("--st-track", lum(S.bg) > .4 ? "rgba(0,0,0,.14)" : "rgba(255,255,255,.22)");
      bars.forEach((b, k) => b.classList.toggle("done", k <= i));
      const el = document.createElement("div"); el.className = "st-slide"; el.innerHTML = S.html(revealed.has(i));
      stage.replaceChildren(el);
      if (S.finale) {
        hapt("land");
        el.querySelector("#stShare").onclick = (e) => { e.stopPropagation(); if (window.FriendColors) window.FriendColors.share(e.currentTarget); };
        el.querySelector("#stDone").onclick = (e) => { e.stopPropagation(); close(); };
      }
    }
    function tap(e) {
      if (e.target.closest("button")) return;
      const S = slides[at], el = stage.firstElementChild, x = e.clientX, w = innerWidth;
      if (x < w * .22 && at > 0) return go(at - 1);
      if (S.core && !revealed.has(at)) {   // the reveal: the color floods out from the tap
        const f = el.querySelector(".st-flood"); f.style.setProperty("--x", x + "px"); f.style.setProperty("--y", e.clientY + "px");
        void f.offsetWidth; f.classList.add("open"); revealed.add(at); enteredAt = Date.now();
        root.style.setProperty("--st-ink", textOn(S.color, T));
        hapt(S.core === 1 ? "big" : "land"); return;
      }
      if (S.core && Date.now() - enteredAt < 900) return;   // let the color land before moving on
      if (S.busy && Date.now() - enteredAt < S.busy && !el.classList.contains("now")) { el.classList.add("now"); return; }   // first tap finishes the build-up
      if (S.finale) return;
      go(at + 1);
    }
    root.addEventListener("click", tap);
    root.querySelector(".st-skip").onclick = (e) => { e.stopPropagation(); go(slides.length - 1); };
    go(0);
    return { go, close };
  }

  window.FriendStory = { play, reasons };
})();
