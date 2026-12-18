// Editorial: the app as a magazine page. Flat soft paper with a little grain, the house type (Instrument Serif and Alegreya Sans)
// with small spaced capitals for labels, numbered pick rows split by hairlines, square navy buttons, and a hand that writes
// in the margins: a note under My picks, an underline under the tab you're on, a loose circle around the score, paint-stroke
// swatches, and an ink bleed for the palette reveal.
// Everything here only applies while the Editorial look is on (:root[data-look=editorial]); every other look stays exactly as it is.
// The person's own colors carry through: the paper is their cream, the ink is their plum, the hand is their accent (THEME.t.dusk).
(function () {
  "use strict";
  const E = ":root[data-look=editorial]";
  const url = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const NS = "xmlns='http://www.w3.org/2000/svg'";

  // ---------- shapes and textures (no color of their own) ----------
  const PAPER = url(`<svg ${NS} width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .12  0 0 0 0 .1  0 0 0 0 .08  2.4 0 0 0 -1.05'/></filter><rect width='100%' height='100%' filter='url(#n)' opacity='.28'/></svg>`);
  const RISO = [-2.49, -2.83, -3.16, -3.5, -3.84].map((k, i) => url(`<svg ${NS} width='60' height='60'><filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' seed='${3 + i}'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  7 0 0 0 ${k}'/></filter><rect width='60' height='60' filter='url(#f)'/></svg>`));
  const BRUSH = url(`<svg ${NS} viewBox='0 0 160 64' preserveAspectRatio='none'><path d='M6 10 C 40 4, 100 6, 150 8 L 156 16 L 149 24 L 157 33 L 150 42 L 156 50 L 149 55 C 100 59, 40 60, 8 56 C 3 40, 4 24, 6 10 Z'/></svg>`);
  const STREAK = url(`<svg ${NS} width='240' height='90' preserveAspectRatio='none'><filter id='s'><feTurbulence type='fractalNoise' baseFrequency='.012 .32' numOctaves='3' seed='6'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 -1.4 0 0 .55'/></filter><filter id='d'><feTurbulence type='fractalNoise' baseFrequency='.015 .4' numOctaves='3' seed='2'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.3 0 0 0 -.6'/></filter><rect width='100%' height='100%' filter='url(#d)'/><rect width='100%' height='100%' filter='url(#s)'/></svg>`);
  const DUST = url(`<svg ${NS} width='200' height='200'><filter id='a'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.4 0 0 0 -1.1'/></filter><filter id='b'><feTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='2' seed='11' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 2.4 0 0 -1.15'/></filter><rect width='100%' height='100%' filter='url(#a)' opacity='.35'/><rect width='100%' height='100%' filter='url(#b)' opacity='.22'/></svg>`);

  // ---------- drawn in the person's accent color ----------
  function inked(hex) {
    const s = (body, vb) => url(`<svg ${NS} viewBox='${vb}' preserveAspectRatio='none'>${body.replace(/INK/g, hex)}</svg>`);
    return {
      circle: s(`<path d='M18 44 C 8 20, 60 4, 120 8 C 156 12, 158 48, 120 60 C 80 70, 24 64, 14 46 C 8 32, 30 16, 64 12' stroke='INK' stroke-width='1.8' fill='none' stroke-linecap='round' vector-effect='non-scaling-stroke'/>`, "0 0 160 70"),
      ring: s(`<path d='M14 38 C 4 16, 50 2, 82 8 C 100 14, 98 44, 70 52 C 44 58, 10 52, 8 36 C 6 24, 24 12, 46 10' stroke='INK' stroke-width='2' fill='none' stroke-linecap='round' vector-effect='non-scaling-stroke'/>`, "0 0 100 60"),
      arrow: s(`<path d='M3 3 C 6 14, 14 18, 26 17' stroke='INK' stroke-width='1.6' fill='none' stroke-linecap='round'/><path d='M20 12 L27 17 L20 21' stroke='INK' stroke-width='1.6' fill='none' stroke-linecap='round' stroke-linejoin='round'/>`, "0 0 30 22"),
      under: s(`<path d='M2 5 C 18 2, 40 7, 62 3' stroke='INK' stroke-width='2' fill='none' stroke-linecap='round' vector-effect='non-scaling-stroke'/>`, "0 0 64 8"),
    };
  }

  const CAPS = "font-family:var(--sans);font-size:11px;font-weight:500;letter-spacing:.2em;text-transform:uppercase";
  const CSS = `
@property --edr{syntax:'<length>';inherits:false;initial-value:0px}
#edNote{display:none}
:root:not([data-look=editorial]) .pk .ed-n{display:none}
${E}{--hand:Caveat,cursive;background:var(--cream)!important}   /* beats the start-up color the page paints on <html> */

/* the page: flat paper in your cream with a little grain, no gradient behind it */
${E} #sky{display:none}
${E} #grain{opacity:1;mix-blend-mode:multiply;background:${PAPER} repeat}
${E} main{gap:0;padding-left:24px;padding-right:24px}
${E} .card{background:none;border-radius:0;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;padding:26px 0 30px;border-top:1px solid var(--line)}
${E} .card::after{display:none}
${E} #top{padding:0 0 22px;gap:10px}
${E} #top h1{font-size:58px;letter-spacing:-.01em}
${E} #top p{font-size:16px;color:var(--muted)}
${E} h1 em,${E} h2 em{font-style:italic}
${E} .card h2{font-size:58px;line-height:1;letter-spacing:-.01em}

/* labels: small spaced capitals */
${E} .lab,${E} #setup .kick,${E} .sec,${E} #pickMeta,${E} #outfitMeta,${E} #status{${CAPS};color:var(--muted)}
${E} .sec,${E} .sheet h3.sec{font-family:var(--sans);font-style:normal;font-size:10.5px;margin:18px 0 2px}
${E} #pickMeta button{${CAPS};color:var(--plum)}

/* buttons: square, navy, small spaced capitals; the quieter ones are outlined */
${E} .solid,${E} .soft,${E} #myColors,${E} #myLook,${E} #myFriends,${E} .chip{border-radius:0}
${E} .solid,${E} .soft{${CAPS};font-size:12px;min-height:50px}
${E} .solid{background:var(--plum);color:var(--cream);box-shadow:none}
${E} .soft{background:transparent;color:var(--plum);box-shadow:inset 0 0 0 1px var(--plum)}
${E} #myColors,${E} #myFriends{${CAPS};background:transparent;box-shadow:inset 0 0 0 1px var(--line)}
${E} #myLook{border-radius:0;background:transparent}
${E} #myLook .aa{font-family:var(--serif);font-style:italic}
${E} #setup input,${E} #save input,${E} .sheet input,${E} #restoreBox textarea{border-radius:0;background:transparent;box-shadow:inset 0 -1px 0 var(--plum)}
${E} .sel select{border-radius:0;${CAPS};color:var(--cream)}

/* tabs (Item / Outfit, Pieces / Outfits): serif words, the one you're on underlined by hand */
${E} .mode,${E} #viewToggle{background:none;box-shadow:none;padding:0;gap:22px;border-radius:0}
${E} .mode button,${E} #viewToggle button{background:transparent!important;color:var(--muted)!important;font-family:var(--serif);font-size:23px;font-weight:400;letter-spacing:0;text-transform:none;padding:0 0 8px;min-height:40px;border-radius:0;box-shadow:none}
${E} .mode button[aria-pressed=true],${E} #viewToggle button[aria-selected=true]{color:var(--plum)!important;background:var(--ed-under) left bottom 2px/100% 8px no-repeat!important}

/* the scoring card */
${E} #stage{border-radius:0;background:#fff;box-shadow:none}
${E} #stage img,${E} #box,${E} #pickBig{border-radius:0}
${E} #pickBig{font-style:italic}

/* My picks: a handwritten note under the title, filters as small capitals, numbered rows split by hairlines */
${E} #edNote{display:flex;align-items:center;gap:8px;margin:8px 0 2px;font-family:var(--hand);font-size:24px;font-weight:600;line-height:1.1;color:var(--dusk)}
${E} #edNote::before{content:"";flex:none;width:30px;height:22px;background:var(--ed-arrow) center/contain no-repeat}
${E} #edNote[hidden]{display:none}
${E} #viewToggle{margin:16px 0 6px}
${E} #filters{gap:16px;margin:6px 0 4px}
${E} #filters .chip{background:none;box-shadow:none;min-height:34px;padding:0;${CAPS};color:var(--muted)}
${E} #filters .chip[aria-pressed=true]{color:var(--dusk);font-weight:700}
${E} #filters .chip .n{font-size:10px;margin-left:4px;letter-spacing:.05em}
${E} .pk{grid-template-columns:28px minmax(0,1fr) auto;gap:10px;align-items:center;background:none;box-shadow:none;border-radius:0;padding:11px 0;border-top:1px solid var(--line);min-height:52px}
${E} .pk.top{background:none;box-shadow:none}
${E} .pk img{display:none}
${E} .pk .ed-n{font-family:var(--serif);font-style:italic;font-size:18px;color:var(--muted)}
${E} .pk .t,${E} .pk.top .t{font-family:var(--serif);font-size:21px;font-weight:400;line-height:1.15;color:var(--plum)}
${E} .pk .t a{color:inherit;text-decoration:none}
${E} .pk .s{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);margin-top:4px;line-height:1.5}
${E} .pk .p,${E} .pk.top .p{display:flex;align-items:center;justify-content:flex-end;gap:10px;font-size:22px}
${E} .pk .p::after{content:"";flex:none;width:32px;height:32px;background:var(--edc,var(--dusk));-webkit-mask:var(--edriso) center/cover;mask:var(--edriso) center/cover}
${[1, 2, 3, 4, 5].map((n) => `${E} .pk[data-riso="${n}"]{--edriso:${RISO[n - 1]}}`).join("\n")}
${E} .pk:not([data-riso]) .p::after{display:none}
${E} .pk .x{display:block;margin-left:auto;font-size:10px;letter-spacing:.18em;text-transform:uppercase;min-height:28px;padding:0}
/* a marker swipe under your top picks' names */
${E} .pk.top .t{display:inline;padding:0 2px;margin-left:-2px;background:linear-gradient(transparent 60%,rgba(var(--gc),.26) 60%,rgba(var(--gc),.26) 90%,transparent 90%);-webkit-box-decoration-break:clone;box-decoration-break:clone}
${E} .pk.top .t+.s{margin-top:5px}
${E} #backup{margin-top:18px}

/* a score: big serif number with a loose circle drawn around it, a quiet italic line, what works and what holds it back side by side */
${E} .sheet{border-radius:0;background:var(--cream) ${PAPER} repeat}
${E} .sheet .foot{background:linear-gradient(transparent,var(--cream) 26%)}
${E} .sheet .btns button,${E} .sheet .foot button{letter-spacing:.14em;font-size:11.5px;padding:0 8px}
${E} #big:not(.shine){background:var(--ed-circle) center/100% 100% no-repeat;padding:.1em .25em .2em}
${E} .sheet .hd img{border-radius:0;box-shadow:0 0 0 1px var(--line)}
${E} .sheet .hd .p{display:inline-block;justify-self:start;background:var(--ed-circle) center/100% 100% no-repeat;padding:.1em .28em .18em}
${E} #verdict:not(.gold){font-family:var(--serif);font-style:italic;font-size:22px;color:var(--plum)}
${E} #why .sayline{font-size:18px;color:var(--plum)}
${E} #why{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:16px;padding-top:14px;border-top:1px solid var(--line)}
${E} #why>h3,${E} #why>.sayline{grid-column:1/-1}
${E} #why h3,${E} .sheet h3{font-style:italic}
${E} div:has(>.why.good)>.lab{color:var(--good);font-weight:700;font-size:10.5px}
${E} div:has(>.why.bad)>.lab{color:var(--bad);font-weight:700;font-size:10.5px}
${E} .why li{font-size:14.5px;grid-template-columns:16px minmax(0,1fr);gap:6px}
${E} .why.good li::before{content:"✓";font-weight:400}
${E} #scoreBar{height:2px;border-radius:0}${E} #scoreBar b{border-radius:0}${E} .bar i,${E} .bar i b{height:2px;border-radius:0}
${E} #rank,${E} .ph,${E} .tapbox,${E} .cr-tile{border-radius:0}
${E} .ph img,${E} .phs img,${E} .favs img{border-radius:0}

/* Your colors: paint strokes, names written by hand, the barely-picked ones circled */
${E} #colorsSheet .cs-top span{position:relative;overflow:hidden;aspect-ratio:1/.42;border-radius:0;box-shadow:none;-webkit-mask:${BRUSH} center/100% 100% no-repeat;mask:${BRUSH} center/100% 100% no-repeat}
${E} #colorsSheet .cs-top span::after,${E} #colorsSheet .cs-pal span::after,${E} #story .st-four div::before,${E} #story .st-six span::after,${E} #story .st-dots span::after{content:"";position:absolute;inset:0;background:${STREAK} center/100% 100%;pointer-events:none}
${E} #colorsSheet .cs-top strong{font-family:var(--hand);font-size:22px;font-weight:600;line-height:1}
${E} #colorsSheet .cs-top small{${CAPS};font-size:10.5px;letter-spacing:.16em}
${E} #colorsSheet .cs-pal{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 22px}
${E} #colorsSheet .cs-pal div{position:relative;display:grid;grid-template-columns:76px minmax(0,1fr);grid-template-rows:auto auto;column-gap:10px;row-gap:3px;justify-items:start;align-items:end;text-align:left}
${E} #colorsSheet .cs-pal span{grid-row:1/3;align-self:center;position:relative;overflow:hidden;width:76px;height:40px;border-radius:0;box-shadow:none;-webkit-mask:${BRUSH} center/100% 100% no-repeat;mask:${BRUSH} center/100% 100% no-repeat}
${E} #colorsSheet .cs-pal small{font-family:var(--hand);font-size:21px;font-weight:600;line-height:1;color:var(--ink)}
${E} #colorsSheet .cs-pal b{align-self:start;${CAPS};font-size:10.5px;letter-spacing:.16em;color:var(--muted)}
${E} #colorsSheet .cs-pal b::after{content:" picks"}
${E} #colorsSheet .cs-pal div.ed-one b::after{content:" pick"}
${E} #colorsSheet .cs-pal div.ed-low::before{content:"";position:absolute;left:-10px;top:50%;width:96px;height:58px;margin-top:-29px;background:var(--ed-ring) center/100% 100% no-repeat;pointer-events:none}
${E} #colorsSheet .cs-nudge{font-family:var(--serif);font-style:italic;font-size:19px;line-height:1.3}

/* the palette reveal: color bleeds out from your finger like ink into paper, then the rank, the name and the hex, magazine style */
${E} #story .st-kick,${E} #story .st-hex,${E} #story .st-press{${CAPS};font-size:12px;letter-spacing:.24em}
${E} #story .st-hint{font-family:var(--hand);font-size:24px;font-weight:600;letter-spacing:0}
${E} #story .st-flood{clip-path:none;--edr:0px;-webkit-mask-image:radial-gradient(circle at var(--x) var(--y),#000 var(--edr),transparent calc(var(--edr) + 120px));mask-image:radial-gradient(circle at var(--x) var(--y),#000 var(--edr),transparent calc(var(--edr) + 120px));transition:--edr 1.2s cubic-bezier(.45,.05,.25,1)}
${E} #story .st-flood.open{--edr:170vmax}
${E} #story .st-flood::before{background:${DUST} repeat,radial-gradient(circle at 30% 25%,rgba(255,255,255,.12),transparent 45%),radial-gradient(circle at 75% 80%,rgba(0,0,0,.2),transparent 50%)}
${E} #story .st-flood .st-rank{position:absolute;right:-8px;top:calc(env(safe-area-inset-top) + 70px);margin:0;font-style:italic;font-size:340px;line-height:1}
${E} #story .st-flood.open .st-rank{animation:edRank .8s ease .45s both}
${E} #story .st-flood .st-rank em{display:none}
${E} #story .st-flood h2{font-size:74px;line-height:1}
${E} #story .st-flood .st-line{font-family:var(--serif);font-style:italic;font-size:21px}
${E} #story .st-four{grid-template-columns:1fr;gap:6px}
${E} #story .st-four div{position:relative;overflow:hidden;aspect-ratio:auto;height:78px;border-radius:0;box-shadow:none;align-items:center;font-family:var(--hand);font-size:30px;font-weight:600;padding:0 22px;-webkit-mask:${BRUSH} center/100% 100% no-repeat;mask:${BRUSH} center/100% 100% no-repeat}
${E} #story .st-six span,${E} #story .st-dots span{position:relative;overflow:hidden;border-radius:0;box-shadow:none;-webkit-mask:${BRUSH} center/100% 100% no-repeat;mask:${BRUSH} center/100% 100% no-repeat;width:100%;height:auto;aspect-ratio:2/1}
${E} #story .st-six div,${E} #story .st-dots div{font-family:var(--hand);font-size:17px;font-weight:600}
${E} #story .st-dots div{font-size:21px}
${E} #story .st-btns button{border-radius:0!important;${CAPS};font-size:12px}
@keyframes edRank{from{opacity:0;transform:translateY(22px)}to{opacity:.14;transform:none}}

/* friends: hairline rows, each avatar a little print with a white border set slightly off straight */
${E} .fp{background:transparent;box-shadow:none;border-radius:0;border-top:1px solid var(--line)}
${E} .fp .av{border-radius:0;box-shadow:0 0 0 3px #fff,0 3px 10px rgba(18,26,44,.18);transform:rotate(-3deg)}
${E} .fp:nth-of-type(even) .av{transform:rotate(2.5deg)}

@media (prefers-reduced-motion:reduce){${E} #story .st-flood{transition:none}}`;

  const style = document.createElement("style"); style.id = "editorialCss"; style.textContent = CSS; document.head.appendChild(style);

  // the hand-drawn marks in this person's accent color
  function ink() {
    const t = window.THEME && window.THEME.t, d = inked((t && t.dusk) || "#1F4E8C"), r = document.documentElement.style;
    r.setProperty("--ed-circle", d.circle); r.setProperty("--ed-ring", d.ring); r.setProperty("--ed-arrow", d.arrow); r.setProperty("--ed-under", d.under);
  }
  ink();

  // each pick's main color, read from its photo (whites and near-whites left out), for its grain square
  const colorCache = new Map();
  function colorOf(img) {
    const key = img.currentSrc || img.src; if (!key) return null;
    if (colorCache.has(key)) return colorCache.get(key);
    if (!img.complete || !img.naturalWidth) { img.addEventListener("load", () => later(), { once: true }); return null; }
    let out = null;
    try {
      const c = document.createElement("canvas"); c.width = c.height = 24; const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(img, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data;
      let r = 0, gg = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; if ((d[i] + d[i + 1] + d[i + 2]) / 3 > 225) continue; r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
      if (n > 20) out = `rgb(${Math.round(r / n)},${Math.round(gg / n)},${Math.round(b / n)})`;
    } catch {}
    colorCache.set(key, out); return out;
  }

  // the handwritten note under My picks: what your picks lean toward, once there are enough of them to say (15 or more)
  let noteSeq = 0;
  async function note() {
    const title = document.getElementById("picksTitle"); if (!title) return;
    let el = document.getElementById("edNote");
    if (!el) { el = document.createElement("p"); el.id = "edNote"; el.hidden = true; title.after(el); }
    if (window.LOOK !== "editorial" || !window.FriendInsights || !window.StylePicks) return;
    const mine = ++noteSeq;
    try {
      const groups = window.StylePicks.groups(); if (groups.length < 15) { el.hidden = true; return; }
      const o = await window.FriendInsights.observe(groups); if (mine !== noteSeq) return;
      const c = o.list.find((x) => x.kind === "color"), lean = o.list.find((x) => x.kind === "lean");
      const bits = [c ? "Mostly " + c.text : "", lean ? (c ? "leaning " : "Leaning ") + lean.text : ""].filter(Boolean).join(", ");
      el.textContent = bits ? bits + "." : ""; el.hidden = !bits;
    } catch { el.hidden = true; }
  }

  // which grain density each pick gets, from its score: nearly solid at 90+, sparse under 70
  const level = (s) => (s >= 90 ? 1 : s >= 85 ? 2 : s >= 80 ? 3 : s >= 70 ? 4 : 5);
  function marks() {
    document.querySelectorAll(".pk").forEach((row) => {
      const p = row.querySelector(".p"), s = p && parseFloat(p.textContent);
      if (isFinite(s)) row.dataset.riso = String(level(s)); else delete row.dataset.riso;
      // the rank as its own italic number in the margin: "#3 · Name" becomes "03" beside "Name" (other looks hide the number and keep "#3 · ")
      if (!row.querySelector(".ed-n")) {
        const t = row.querySelector(".t"), first = t && t.firstChild, m = first && first.nodeType === 3 && /^#(\d+) · /.exec(first.textContent);
        if (m) {
          const keep = document.createElement("span"); keep.className = "ed-keep"; keep.textContent = m[0]; first.textContent = first.textContent.slice(m[0].length); t.prepend(keep);
          const n = document.createElement("span"); n.className = "ed-n"; n.textContent = m[1].padStart(2, "0"); row.prepend(n);
        }
      }
      const img = row.querySelector("img"), col = img && colorOf(img);
      if (col) row.style.setProperty("--edc", col);
    });
    document.querySelectorAll("#colorsSheet .cs-pal > div").forEach((d) => {
      const b = d.querySelector("b"), n = b ? parseInt(b.textContent, 10) : NaN;
      d.classList.toggle("ed-low", n <= 1); d.classList.toggle("ed-one", n === 1);
    });
  }
  // other looks keep "#3 · " in front of the name; Editorial shows the margin number instead
  const keepCss = document.createElement("style"); keepCss.textContent = `${E} .pk .ed-keep{display:none}`; document.head.appendChild(keepCss);

  let queued = false;
  function later() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; marks(); }); }
  window.addEventListener("pickschanged", () => setTimeout(() => { marks(); note(); }, 0));
  const watch = () => new MutationObserver((ms) => { if (ms.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1))) later(); })
    .observe(document.body, { childList: true, subtree: true });
  // switching looks refreshes the note
  new MutationObserver(() => note()).observe(document.documentElement, { attributes: true, attributeFilter: ["data-look"] });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { marks(); note(); watch(); }); else { marks(); note(); watch(); }
  window.FriendEditorial = { marks, ink, note };
})();
