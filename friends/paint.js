// Paint: the app as a painter's table. Warm paper with soft watercolor washes in your core colors, a soft round serif (Fraunces) with DM Sans, and real paint everywhere a
// color shows up: buttons and tabs are brush strokes, scores sit in dabs of paint, each pick's photo rests on a stroke of one of
// your core colors, score bars are paint dragged across, and the palette reveal lands as a splat from your finger.
// The paint is made by tools/paint-swatches.py (paint/long1-5, short1-5, daub1-5): a shape and a shading layer, tinted with your colors.
// Everything here only applies while the Paint look is on (:root[data-look=paint]); every other look stays exactly as it is.
(function () {
  "use strict";
  const P = ":root[data-look=paint]";
  const M = (k) => `-webkit-mask:url(paint/${k}-shape.png) center/100% 100% no-repeat;mask:url(paint/${k}-shape.png) center/100% 100% no-repeat`;
  const PAINT = (k, color) => `background:url(paint/${k}-shade.png) center/100% 100% no-repeat,${color};${M(k)}`;
  const SOFT = "font-variation-settings:'SOFT' 100,'WONK' 1";
  const rows = [1, 2, 3, 4].map((k) => `${P} .pk:nth-of-type(4n+${k}){--rc:var(--pc${k});--ri:var(--pi${k});--rv:${k};--rk:long${k};--rd:daub${k}}`).join("\n");
  const CSS = `
@font-face{font-family:"Fraunces";src:url(../fonts/looks/fraunces-latin-full-normal.woff2) format("woff2");font-weight:100 900;font-style:normal;font-display:swap}
@font-face{font-family:"Fraunces";src:url(../fonts/looks/fraunces-latin-full-italic.woff2) format("woff2");font-weight:100 900;font-style:italic;font-display:swap}
@font-face{font-family:"DM Sans";src:url(../fonts/looks/dm-sans-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:"DM Sans";src:url(../fonts/looks/dm-sans-latin-500-normal.woff2) format("woff2");font-weight:500;font-style:normal;font-display:swap}
@font-face{font-family:"DM Sans";src:url(../fonts/looks/dm-sans-latin-700-normal.woff2) format("woff2");font-weight:700;font-style:normal;font-display:swap}
@property --pr{syntax:'<length>';inherits:false;initial-value:0px}
:root:not([data-look=paint]) .pt-label{display:none}
${P}{--serif:"Fraunces",Georgia,serif;--sans:"DM Sans",system-ui,sans-serif;--pen:Caveat,cursive}
${P} h1,${P} h2,${P} h3,${P} #big,${P} #verdict,${P} .sec,${P} #pickBig,${P} .pk .t,${P} .pk .p,${P} .sheet .hd .p{${SOFT}}

/* the page: warm paper with watercolor in your core colors */
${P} #sky{background:var(--cream)}
/* the watercolor itself is painted into the page's scrolling background (see sky() below); the sheet is as tall as the page and part of it, so it moves exactly with your scroll, even the bounce at the top */
${P} body{position:relative;min-height:100vh}
${P} #sky{position:absolute;top:0;bottom:0;height:auto}   /* exactly as tall as the page's content, so it never adds scrolling of its own */
${P} #strip{height:100%!important;transform:none!important}
${P} .card{background:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;border-radius:0;padding:6px 0}
${P} .card::after{display:none}
/* a little structure: a thin, quiet brush line between sections */
${P} main{gap:0}
${P} main>.card{position:relative;padding-top:26px!important;padding-bottom:26px!important}   /* the same room above and below every divider */
${P} main>.card:first-of-type{padding-top:6px!important}
${P} #stageCard{padding-bottom:17px!important}   /* its status line keeps a little empty room of its own at the bottom */
${P} main>.card~.card::before{content:"";position:absolute;left:1px;width:calc(100% + 20px);top:-3px;height:7px;opacity:.28;pointer-events:none;${PAINT("long5", "var(--plum)")}}
${P} #top h1{font-size:50px;font-weight:500;letter-spacing:-.01em}
${P} .card h2{font-size:48px;font-weight:500;line-height:1.05}
/* the italic word in each title gets a thin brush stroke underneath, in your accent color */
${P} h1 em,${P} h2 em{position:relative;isolation:isolate;display:inline-block;font-style:italic;font-weight:400}
${P} h1 em::before,${P} h2 em::before{content:"";position:absolute;left:.02em;right:.02em;bottom:-.1em;height:.16em;z-index:-1;opacity:.9;${PAINT("long2", "var(--dusk)")}}
${P} #picksTitle em::before{${PAINT("long3", "var(--dusk)")}}
${P} #top h1 em::before{${PAINT("long1", "var(--dusk)")}}

/* buttons: brush strokes in your core colors: the main one in your second (for Caleb, sapphire), the others in your third and fourth (forest, espresso) */
${P} .solid{border-radius:0;box-shadow:none;color:var(--pi2,var(--cream));font-weight:700;min-height:56px;${PAINT("long1", "var(--pc2,var(--dusk))")}}
${P} .solid:disabled{opacity:.62}   /* lighter until there's a photo, still in its color */
/* room for the dry-brush end on the right, so words never run into the bristles */
${P} .solid,${P} .soft{padding-left:20px!important;padding-right:34px!important;white-space:nowrap}
${P} #backup button{flex:1;min-width:0}
/* two strokes side by side: a little smaller type so the words stay clear of the bristles */
${P} .btns button,${P} .foot button,${P} #backup button,${P} #tools .soft{font-size:14.5px!important;padding-left:12px!important;padding-right:26px!important}
${P} .soft{border-radius:0;box-shadow:none;color:var(--pi3,var(--cream));font-weight:500;min-height:52px;${PAINT("long3", "var(--pc3,var(--coral))")}}
${P} .btns .soft:nth-child(2n),${P} #tools .soft:nth-of-type(3),${P} #backup .soft:nth-child(2n){color:var(--pi4,var(--cream));${PAINT("long5", "var(--pc4,var(--plum))")}}
${P} #myColors,${P} #myFriends{border-radius:0;box-shadow:none;background:none}
${P} #myLook{border-radius:0;box-shadow:none;color:var(--cream);${PAINT("daub2", "var(--dusk)")}}
${P} #myLook .aa{font-family:var(--serif);font-style:italic}
${P} #setup input,${P} #save input,${P} .sheet input,${P} #restoreBox textarea{border-radius:0;background:transparent;box-shadow:inset 0 -2px 0 var(--plum)}
${P} .sel select{border-radius:0;${PAINT("short2", "var(--plum)")}}

/* tabs and filters: plain words; the one you're on gets a short stroke of paint */
${P} .mode,${P} #viewToggle{background:none;box-shadow:none;border-radius:0;padding:0;gap:6px}
${P} .mode button,${P} #viewToggle button{border-radius:0;background:transparent;color:var(--plum);font-weight:500;min-height:44px;padding:0 30px 0 20px}
${P} .mode button[aria-pressed=true],${P} #viewToggle button[aria-selected=true]{color:var(--pi1,var(--cream));${PAINT("short1", "var(--pc1,var(--plum))")}}
${P} .chip{border-radius:0;background:transparent;box-shadow:none;color:var(--plum)}
${P} .chip[aria-pressed=true],${P} #pieceChips .chip[aria-pressed=true]{color:var(--pi1,var(--cream));${PAINT("short3", "var(--pc1,var(--plum))")}}

/* the scoring card */
${P} #stage{border-radius:0;background:#fff;box-shadow:none;-webkit-mask:url(paint/frame-big-fill.png?v=2) center/100% 100% no-repeat;mask:url(paint/frame-big-fill.png?v=2) center/100% 100% no-repeat}   /* everything in the box, photo included, stops at the outside of its painted line */
/* a soft painted line around the photo box, in your accent */
${P} #stage::after{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;opacity:.8;${PAINT("frame-big", "var(--rc,var(--dusk))")}}
${P} .sheet .hd img{border-radius:0}
${P} #stage img,${P} #box,${P} #pickBig{border-radius:0}
${P} #pickBig{font-style:italic;font-weight:400}

/* My picks: each photo rests on a stroke of one of your core colors; the score sits in a dab of the same paint */
${rows}
${P} .pk,${P} .pk.top{position:relative;isolation:isolate;grid-template-columns:72px minmax(0,1fr) auto;gap:14px;box-shadow:none;border-radius:0;padding:18px 0;background:url(paint/rule.png) center top/100% 6px no-repeat}   /* a thin dry-brush line between picks */
${P} .pk::before{content:"";position:absolute;left:-5px;top:50%;width:78px;height:68px;margin-top:-31px;z-index:-1;transform:rotate(-5deg);background:url(paint/long1-shade.png) center/100% 100% no-repeat,var(--rc,var(--dusk));-webkit-mask:url(paint/long1-shape.png) center/100% 100% no-repeat;mask:url(paint/long1-shape.png) center/100% 100% no-repeat}
${P} .pk:nth-of-type(2n)::before{transform:rotate(4deg);left:-3px}
${P} .pk:nth-of-type(3n)::before{transform:rotate(-2deg);background:url(paint/long4-shade.png) center/100% 100% no-repeat,var(--rc,var(--dusk));-webkit-mask-image:url(paint/long4-shape.png);mask-image:url(paint/long4-shape.png)}
${P} .pk img{width:60px;height:60px;border-radius:0;box-shadow:none;background:#fff;object-fit:contain;-webkit-mask:url(paint/frame-small-fill.png?v=2) center/100% 100% no-repeat;mask:url(paint/frame-small-fill.png?v=2) center/100% 100% no-repeat}
/* and a soft painted line around each photo, in the same color as the stroke behind it */
${P} .pk::after{content:"";position:absolute;left:0;top:50%;width:60px;height:60px;margin-top:-30px;pointer-events:none;opacity:.8;background:url(paint/frame-small-shade.png) center/100% 100% no-repeat,var(--rc,var(--dusk));-webkit-mask:url(paint/frame-small-shape.png) center/100% 100% no-repeat;mask:url(paint/frame-small-shape.png) center/100% 100% no-repeat}
${P} .pk .t,${P} .pk.top .t{font-family:var(--serif);font-size:19px;font-weight:500;line-height:1.2;color:var(--plum)}
${P} .pk .t a{color:inherit;text-decoration:none}
${P} .pk .s{font-size:13px}
${P} .pk .p,${P} .pk.top .p{display:grid;place-items:center;width:62px;height:62px;margin-left:auto;font-family:var(--pen);font-variation-settings:normal;font-size:22px;font-weight:600;letter-spacing:-.01em;line-height:1;padding-top:2px;box-sizing:border-box;color:var(--ri,var(--cream));background:url(paint/daub1-shade.png) center/100% 100% no-repeat,var(--rc,var(--dusk));-webkit-mask:url(paint/daub1-shape.png) center/100% 100% no-repeat;mask:url(paint/daub1-shape.png) center/100% 100% no-repeat}
${P} .pk:nth-of-type(2n) .p{background:url(paint/daub3-shade.png) center/100% 100% no-repeat,var(--rc,var(--dusk));-webkit-mask-image:url(paint/daub3-shape.png);mask-image:url(paint/daub3-shape.png)}
${P} .pk:nth-of-type(3n) .p{background:url(paint/daub5-shade.png) center/100% 100% no-repeat,var(--rc,var(--dusk));-webkit-mask-image:url(paint/daub5-shape.png);mask-image:url(paint/daub5-shape.png)}
${P} .pk.top .p{width:70px;height:70px;font-size:24px}
${P} .pk .x{display:block;margin:2px auto 0;font-size:12px}
${P} .sec{font-style:italic;font-weight:400}

/* the outfit builder: the same painted rows as My picks, the overall score painted on a stripe, Top pick written in pen */
${P} #obSheet .pk{grid-template-columns:72px minmax(0,1fr) auto;padding:14px 0;border-radius:0;box-shadow:none;background:url(paint/rule.png) center top/100% 6px no-repeat}
${P} #obSheet .pk[aria-expanded=true]{background:url(paint/rule.png) center top/100% 6px no-repeat;box-shadow:none}
${P} #obSheet .pk .p{display:grid;font-size:21px}
${P} #obSheet .pk .t{font-family:var(--serif);${SOFT};font-size:18px;font-weight:500}
${P} #obSheet .pk .sw{text-align:center}
${P} #obSheet .obBig{display:inline-block;font-family:var(--pen);font-size:54px;font-weight:600;color:var(--pi2,var(--cream));padding:.08em .8em .12em .3em;${PAINT("long2", "var(--pc2,var(--dusk))")}}
${P} #obSheet .obV{font-family:var(--pen);font-style:normal;font-size:26px;font-weight:600}
${P} #obSheet .obV.gold,${P} #verdict.gold{display:inline-flex;align-items:center;gap:6px;box-shadow:none;border-radius:0;color:#3A2608;font-family:var(--pen);font-size:27px;font-weight:600;letter-spacing:0;line-height:1;padding:12px 34px 12px 18px;animation:none;${PAINT("short2", "#D4A23C")}}
${P} #obSheet .obV.gold::before,${P} #verdict.gold::before{content:"★";font-family:var(--sans);font-size:18px;color:#3A2608;opacity:.85}
${P} #obSheet .obNav button,${P} #obSheet .obFirst,${P} #obCard .obBtn{border-radius:0;box-shadow:none;background:none;color:var(--plum)}
${P} #obSheet .obNav button:not(:disabled){color:var(--cream);${PAINT("daub3", "var(--pc1,var(--plum))")}}
${P} #obCard .obBtn{color:var(--pi1,var(--cream));padding:6px 26px 6px 16px;${PAINT("short2", "var(--pc1,var(--plum))")}}
${P} #obSheet .obStrip button{border-radius:0;background:none;box-shadow:none}
${P} #obSheet .obStrip button img{border-radius:0}
${P} #obSheet .obStrip button[aria-pressed=true]{color:var(--pi1,var(--cream));${PAINT("short4", "var(--pc1,var(--plum))")}}

/* a score: the number painted in a stroke of your accent, bars as paint dragged across, the reasons marked with little dabs */
${P} .sheet{border-radius:28px 28px 0 0;background:var(--cream)}
${P} #big:not(.shine){display:inline-block;font-family:var(--pen);font-variation-settings:normal;font-weight:600;color:var(--ri,var(--cream));padding:.1em .8em .16em .3em;${PAINT("long2", "var(--rc,var(--dusk))")}}
/* a saved pick's header: beside the photo, the score written in pen on a stripe of the item's color that fills the space */
${P} .sheet .hd>div:has(.pt-label){display:grid;grid-template-columns:minmax(0,1fr);row-gap:4px;align-content:center}
${P} .sheet .hd>div:has(.pt-label) .s{font-size:12.5px}
${P} .pt-label{display:none}
${P} .pt-label .ln{font-family:var(--pen);font-size:20px;font-weight:600;line-height:1.05;color:var(--rc,var(--dusk));filter:saturate(1.1) brightness(.9)}
${P} .sheet .hd .p{display:flex;align-items:center;width:100%;height:72px;box-sizing:border-box;padding:2px 0 0 7%;font-family:var(--pen);font-variation-settings:normal;font-size:36px;font-weight:600;line-height:1;color:var(--ri,var(--cream));${PAINT("long2", "var(--rc,var(--dusk))")}}
${P} #verdict:not(.gold){font-style:italic;font-weight:400}
${P} #scoreBar{height:16px;border-radius:0;background:none}
${P} #scoreBar b,${P} .bar i b{border-radius:0;box-shadow:none;${PAINT("long5", "var(--dusk)")}}
${P} .bar i{height:12px;border-radius:0;background:none}
${P} .why.good li::before,${P} .why.bad li::before{content:"";width:13px;height:13px;align-self:center;${PAINT("daub1", "var(--good)")}}
${P} .why.bad li::before{${PAINT("daub2", "var(--bad)")}}
${P} #rank,${P} .ph,${P} .tapbox,${P} .cr-tile{border-radius:0}
${P} .ph img,${P} .phs img,${P} .favs img{border-radius:0}

/* Your colors: strokes and dabs of real paint */
${P} #colorsSheet .cs-top span{aspect-ratio:2.6/1;border-radius:0;box-shadow:none}
${[1, 2, 3].map((k) => `${P} #colorsSheet .cs-top>div:nth-child(${k}) span{${M("long" + k)};background-image:url(paint/long${k}-shade.png);background-size:100% 100%}`).join("\n")}
${P} #colorsSheet .cs-top strong{font-family:var(--serif);font-style:italic;font-weight:500;font-size:18px}
${P} #colorsSheet .cs-pal span{width:46px;height:46px;border-radius:0;box-shadow:none}
${[1, 2, 3, 4, 5].map((k) => `${P} #colorsSheet .cs-pal>div:nth-child(5n+${k}) span{${M("daub" + k)};background-image:url(paint/daub${k}-shade.png);background-size:100% 100%}`).join("\n")}

/* the palette reveal: each color lands as a splat that spreads out from your finger */
${P} #story .st-flood{clip-path:none;--pr:0px;-webkit-mask:url(paint/daub3-shape.png) no-repeat;mask:url(paint/daub3-shape.png) no-repeat;-webkit-mask-size:var(--pr) var(--pr);mask-size:var(--pr) var(--pr);-webkit-mask-position:calc(var(--x) - var(--pr) / 2) calc(var(--y) - var(--pr) / 2);mask-position:calc(var(--x) - var(--pr) / 2) calc(var(--y) - var(--pr) / 2);transition:--pr 1.1s cubic-bezier(.3,.6,.2,1)}
${P} #story .st-flood.open{--pr:420vmax}
${P} #story .st-flood::before{background:url(paint/long2-shade.png) center/180% 140% no-repeat;opacity:.55}
${P} #story .st-flood .st-rank em{font-style:italic}
${P} #story .st-four div{border-radius:0;box-shadow:none;aspect-ratio:2.6/1;align-items:center;padding:0 14% 0 9%;font-family:var(--pen);font-size:26px;font-weight:600;text-shadow:0 1px 2px rgba(0,0,0,.25)}
${[1, 2, 3, 4].map((k) => `${P} #story .st-four>div:nth-child(${k}){${M("long" + k)};background-image:url(paint/long${k}-shade.png);background-size:100% 100%}`).join("\n")}
${[1, 2, 3, 4, 5].map((k) => `${P} #story .st-six>div:nth-child(5n+${k}) span,${P} #story .st-dots>div:nth-child(5n+${k}) span{border-radius:0;box-shadow:none;${M("daub" + k)};background-image:url(paint/daub${k}-shade.png);background-size:100% 100%}`).join("\n")}
${P} #story .st-btns button{border-radius:0!important}
${P} #story .st-btns button:first-child{${M("long1")}}
${P} #story .st-btns button:last-child{${M("long3")}}

/* friends: each avatar is a dab of paint */
${P} .fp{background:transparent;box-shadow:none;border-radius:0}
${P} .fp .av{border-radius:0;box-shadow:none;${PAINT("daub2", "var(--dusk)")}}
${P} .fp:nth-of-type(2n) .av{${PAINT("daub4", "var(--dusk)")}}

@media (prefers-reduced-motion:reduce){${P} #story .st-flood{transition:none}}`;

  const style = document.createElement("style"); style.id = "paintCss"; style.textContent = CSS; document.head.appendChild(style);

  // your four core colors, for the strokes behind each pick, with an ink that reads on each one
  function colors() {
    const T = window.THEME, core = (T && T.core) || [], r = document.documentElement.style;
    const lum = (hx) => { const n = parseInt(hx.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    for (let k = 1; k <= 4; k++) {
      const c = core[k - 1], hex = c && /^#[0-9a-f]{6}$/i.test(c[1]) ? c[1] : null;
      if (!hex) continue;
      r.setProperty(`--pc${k}`, hex); r.setProperty(`--pi${k}`, lum(hex) > 0.35 ? "var(--plum)" : "var(--cream)");
    }
  }
  colors();

  // ---------- the watercolor background ----------
  // Painted into the same canvas the other looks draw their gradient in (#bgc, inside the strip that slides with the scroll),
  // so it scrolls with the page, and the strip behind the iPhone clock picks up its colors from the same rows.
  const layers = [1, 2, 3, 4].map((k) => { const im = new Image(); im.src = `paint/wash-sheet${k}.png`; return im; });
  const ready = () => layers.every((im) => im.complete && im.naturalWidth);
  let painted = false;
  function sky() {
    if (window.LOOK !== "paint") return;
    const c = document.getElementById("bgc"), T = window.THEME; if (!c || !T) return;
    if (!ready()) { layers.forEach((im) => im.complete || im.addEventListener("load", sky, { once: true })); return; }
    const strip = c.parentElement, W = 360, H = Math.max(1, Math.round(W * strip.offsetHeight / Math.max(1, strip.offsetWidth)));
    c.width = W; c.height = H;
    const x = c.getContext("2d"); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.fillStyle = T.t.cream; x.fillRect(0, 0, W, H);
    const core = (T.core || []).map((q) => q && q[1]).filter((h) => /^#[0-9a-f]{6}$/i.test(h || ""));
    const order = [core[1], core[2], core[0], core[3]];   // top wash in your second core color, then the others taking turns down the page
    const o = document.createElement("canvas"); o.width = W; o.height = H; const ox = o.getContext("2d");
    const tile = Math.round(W * 3460 / 400);   // one sheet is four phone screens; a longer page repeats it
    const m = document.createElement("canvas"); m.width = W; m.height = H; const mx = m.getContext("2d");
    layers.forEach((im, i) => {
      const col = order[i] || core[i % Math.max(1, core.length)] || T.t.dusk; if (!col) return;
      mx.clearRect(0, 0, W, H);
      // every other copy is flipped upside down, so where two copies meet the paint is the same on both sides: no seam
      for (let y0 = 0, n = 0; y0 < H; y0 += tile, n++) {
        if (n % 2) { mx.save(); mx.translate(0, y0 + tile); mx.scale(1, -1); mx.drawImage(im, 0, 0, W, tile); mx.restore(); }
        else mx.drawImage(im, 0, y0, W, tile);
      }
      ox.globalCompositeOperation = "source-over"; ox.clearRect(0, 0, W, H); ox.fillStyle = col; ox.fillRect(0, 0, W, H);
      ox.globalCompositeOperation = "destination-in"; ox.drawImage(m, 0, 0);
      x.globalCompositeOperation = "multiply"; x.globalAlpha = 0.68; x.drawImage(o, 0, 0);
    });
    x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
    // the top melts into one even color, the same one iOS paints behind the clock, so the page and the clock strip read as one piece
    try {
      const k = W / Math.max(1, strip.offsetWidth), band = Math.round(150 * k), top = x.getImageData(0, 0, W, band).data;
      let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < top.length; i += 4) { r += top[i]; g += top[i + 1]; b += top[i + 2]; n++; }
      const rgb = [r, g, b].map((v) => Math.round(v / n)).join(","), grad = x.createLinearGradient(0, 0, 0, Math.round(190 * k));
      grad.addColorStop(0, `rgba(${rgb},1)`); grad.addColorStop(0.42, `rgba(${rgb},1)`); grad.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = grad; x.fillRect(0, 0, W, Math.round(190 * k));
    } catch {}
    // the color down each side, row by row, for the strip behind the clock
    try {
      const px = x.getImageData(0, 0, W, H).data, rows = [], edge = Math.max(2, Math.round(W * .06));
      for (let yy = 0; yy < H; yy++) { let r = 0, g = 0, b = 0, n = 0; for (let xx = 0; xx < edge; xx++) for (const cx of [xx, W - 1 - xx]) { const i = (yy * W + cx) * 4; r += px[i]; g += px[i + 1]; b += px[i + 2]; n++; }
        rows.push("#" + [r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, "0")).join("")); }
      window.__skyRows = rows;
    } catch {}
    painted = true;
    if (window.__skyUpdate) window.__skyUpdate();
  }
  // the gradient redraws itself now and then (on resize); whenever it does, paint over it right away in the same frame
  addEventListener("skypainted", sky);
  // keep the sheet as tall as the page, and repaint when the page grows or shrinks (picks load, Pieces/Outfits switch)
  let lastH = 0, fitT = 0;
  const fit = () => {
    if (window.LOOK !== "paint") { lastH = 0; document.documentElement.style.removeProperty("--paint-h"); return; }
    const h = Math.max(document.documentElement.scrollHeight, innerHeight);
    if (Math.abs(h - lastH) < 40) return;
    lastH = h; document.documentElement.style.setProperty("--paint-h", h + "px");
    clearTimeout(fitT); fitT = setTimeout(() => { sky(); if (window.__skyUpdate) window.__skyUpdate(); }, 120);
  };
  const watchBody = () => new ResizeObserver(fit).observe(document.body);   // this file loads in the <head>, before there's a body
  if (document.body) watchBody(); else document.addEventListener("DOMContentLoaded", watchBody);
  let was = window.LOOK;
  new MutationObserver(() => {
    const now = window.LOOK;
    fit(); if (now === "paint") sky();
    else if (was === "paint" && painted) { painted = false; dispatchEvent(new Event("resize")); }   // back to the gradient for every other look
    was = now;
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-look"] });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sky); else sky();
  // ---------- the paint takes each item's own color ----------
  // The stroke behind a pick's photo, its outline and its score dab, the outline of the photo box, and the painted score, all in
  // the color of the item itself (read from its photo the same way Your colors reads it), with an ink that reads on top.
  const itemColor = new Map();
  const lumOf = (hx) => { const n = parseInt(hx.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  async function colorOf(img, shoe) {
    const src = img && (img.currentSrc || img.src); if (!src) return null;
    if (itemColor.has(src)) return itemColor.get(src);
    const I = window.FriendInsights; let out = null;
    if (!I || !I.thumbColors || !I.labHex) { setTimeout(tintSoon, 400); return null; }   // the color reader isn't loaded yet: try again shortly, and don't remember a guess
    try {
      let data = src;
      if (!/^data:image\//.test(src)) {   // a photo just picked (not saved yet): copy it small so it can be read the same way
        if (!img.complete || !img.naturalWidth) await img.decode();
        const k = document.createElement("canvas"), r = Math.min(1, 160 / Math.max(img.naturalWidth, img.naturalHeight)); k.width = Math.round(img.naturalWidth * r); k.height = Math.round(img.naturalHeight * r);
        k.getContext("2d").drawImage(img, 0, 0, k.width, k.height); data = k.toDataURL("image/jpeg", 0.85);
      }
      let lab = await mainColor(data);
      if (!lab) { const c = await I.thumbColors(data, shoe); lab = c && (c.accent || c.main); }   // a plain white item: the same read Your colors uses
      if (lab) { const L = Math.max(26, Math.min(lab[0], 72));   // a white or very pale item is painted a shade deeper, and a very dark one a shade lighter, so the paint shows its color on the paper
        const k = lab[0] < L ? Math.min(2, L / Math.max(lab[0], 1)) : 1;   // lifting a dark color keeps its hue (photos flatten dark colors toward grey)
        out = I.labHex([L, lab[1] * k, lab[2] * k]); }
      else out = "#A8A39A";
    } catch {}
    itemColor.set(src, out); return out;
  }
  // The item's color, read from its photo: set aside the background (the photo's outer edge, and anything close to it) and
  // near-whites, sort what's left into a few color groups, and take the biggest group, favoring real color over greys.
  // So dark jeans on a grey studio floor read navy, a cream-and-green rugby reads green, a white Samba with purple stripes reads purple.
  const toLab = (r, g, b) => {
    const f = (c) => { c /= 255; return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92; }, R = f(r), G = f(g), B = f(b);
    const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, y = R * 0.2126 + G * 0.7152 + B * 0.0722, z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    const t = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
    return [116 * t(y) - 16, 500 * (t(x) - t(y)), 200 * (t(y) - t(z))];
  };
  async function mainColor(data) {
    const im = new Image(); im.src = data; await im.decode();
    const N = 64, k = document.createElement("canvas"); k.width = k.height = N; const x = k.getContext("2d", { willReadFrequently: true });
    x.fillStyle = "#fff"; x.fillRect(0, 0, N, N);
    const r = Math.min(N / im.naturalWidth, N / im.naturalHeight), w = im.naturalWidth * r, h = im.naturalHeight * r; x.drawImage(im, (N - w) / 2, (N - h) / 2, w, h);
    const d = x.getImageData(0, 0, N, N).data, at = (i, j) => { const o = (j * N + i) * 4; return [d[o], d[o + 1], d[o + 2]]; };
    // the background: the colors around the outer edge (each kind, so a white wall and a grey floor both count)
    const edge = []; for (let i = 0; i < N; i += 2) for (const j of [0, 1, N - 2, N - 1]) { edge.push(toLab(...at(i, j)), toLab(...at(j, i))); }
    const px = [];
    for (let j = 3; j < N - 3; j++) for (let i = 3; i < N - 3; i++) {
      const l = toLab(...at(i, j)), C = Math.hypot(l[1], l[2]);
      if (l[0] > 90 && C < 8) continue;                                   // near white
      let near = 0; for (const e of edge) if (Math.hypot(l[0] - e[0], l[1] - e[1], l[2] - e[2]) < 9) { near++; if (near > 2) break; }
      if (near > 2) continue;                                             // looks like the background
      const cx = (i - N / 2) / (N / 2), cy = (j - N / 2) / (N / 2);
      px.push({ l, y: j, w: 1.3 - 0.6 * Math.min(1, Math.hypot(cx, cy)) });   // the middle of the photo counts a little more
    }
    if (px.length < 25) return null;
    // a few rounds of grouping (k-means, 6 groups, started from spread-out lightnesses so dark items and skin or hair land apart)
    const byL = px.slice().sort((a, b) => a.l[0] - b.l[0]);
    let cs = [0.03, 0.2, 0.4, 0.6, 0.8, 0.97].map((q) => byL[Math.floor(q * (byL.length - 1))].l.slice());
    for (let it = 0; it < 8; it++) {
      const acc = cs.map(() => [0, 0, 0, 0]);
      for (const p of px) { let b = 0, bd = 1e9; cs.forEach((c, ci) => { const dd = (p.l[0] - c[0]) ** 2 + (p.l[1] - c[1]) ** 2 + (p.l[2] - c[2]) ** 2; if (dd < bd) { bd = dd; b = ci; } }); const a = acc[b]; a[0] += p.l[0] * p.w; a[1] += p.l[1] * p.w; a[2] += p.l[2] * p.w; a[3] += p.w; p.c = b; }
      cs = acc.map((a, ci) => (a[3] ? [a[0] / a[3], a[1] / a[3], a[2] / a[3]] : cs[ci]));
    }
    const size = cs.map((_, ci) => px.filter((p) => p.c === ci).reduce((t, p) => t + p.w, 0)), total = size.reduce((a, b) => a + b, 0);
    // where each group sits from the top to the bottom of the item: a thin band along the very bottom is a sole or a hem
    const ys = px.map((p) => p.y).sort((a, b) => a - b), y0 = ys[Math.floor(ys.length * 0.03)], y1 = ys[Math.floor(ys.length * 0.97)];
    const midY = cs.map((_, ci) => { const m = px.filter((p) => p.c === ci); return m.length ? (m.reduce((t, p) => t + p.y, 0) / m.length - y0) / Math.max(1, y1 - y0) : 0.5; });
    let best = null, bs = -1;
    cs.forEach((c, ci) => {
      const share = size[ci] / total; if (share < 0.05) return;
      const C = Math.hypot(c[1], c[2]);
      let score = share * (1 + C / 10);                       // real color counts for a lot, so purple stripes beat a white upper
      if (c[0] > 85) score *= 0.4;                           // near white
      if (c[0] > 70 && C < 10) score *= 0.35;                // pale grey: usually the backdrop
      if (c[0] > 55 && C < 25) score *= 0.5;                 // cream, beige, light tan: the quiet base, so green stripes on a cream rugby win
      if (midY[ci] > 0.72 && share < 0.4) score *= 0.3;      // the band along the bottom: a gum sole, not the shoe's color
      if (score > bs) { bs = score; best = c; }
    });
    // When the winner is quiet (a flat mid grey, or cream and beige) and the item has a solid dark color too (dark denim, forest
    // green stripes, black leather), the dark one is the item's color. Dark shades of one color can split into a few groups, so
    // they're counted together; a dark that's nearly colorless only counts when the winner is a flat grey (shadow vs. black item).
    const quietGrey = best && Math.hypot(best[1], best[2]) < 8 && best[0] > 42, quietLight = best && best[0] > 55 && Math.hypot(best[1], best[2]) < 25;
    if (quietGrey || quietLight) {
      const dk = cs.map((c, ci) => ({ c, w: size[ci] / total })).filter((q) => q.c[0] < 40 && (quietGrey || Math.hypot(q.c[1], q.c[2]) >= 4));
      const w = dk.reduce((t, q) => t + q.w, 0);
      if (w >= 0.18) best = [0, 1, 2].map((i) => dk.reduce((t, q) => t + q.c[i] * q.w, 0) / w);
    }
    return best;
  }
  async function tint(el, img) {
    if (!el || !img) return;
    const col = await colorOf(img, false);
    if (!col) return;
    el.style.setProperty("--rc", col); el.style.setProperty("--ri", lumOf(col) > 0.3 ? "var(--plum)" : "var(--cream)");
  }
  let tq = false;
  function tintAll() {
    tq = false; if (window.LOOK !== "paint") return;
    document.querySelectorAll(".pk").forEach((row) => tint(row, row.querySelector("img")));
    document.querySelectorAll(".sheet .hd").forEach((hd) => tint(hd.closest(".sheet"), hd.querySelector("img")));
    document.querySelectorAll("#sheet .hd").forEach(label);
    const photo = document.getElementById("photo");
    if (photo && !photo.hidden && photo.src) { tint(document.getElementById("stage"), photo); tint(document.getElementById("result"), photo); }
  }
  // the label beside a saved pick's score: its name and store (kept in step as you edit them) and the score line for its score
  const LINES = ["This one brings your palette out.", "This one makes your palette shine."];
  function label(hd) {
    const col = hd.querySelector(".p") && hd.querySelector(".p").parentElement; if (!col) return;
    let lb = col.querySelector(".pt-label");
    const f = hd.closest("form"), nm = f && f.querySelector("#eName"), st = f && f.querySelector("#eStore"), score = parseFloat(hd.querySelector(".p").textContent);
    if (!lb) {
      lb = document.createElement("div"); lb.className = "pt-label"; lb.innerHTML = `<div class="nm"></div><div class="st"></div><div class="ln"></div>`;
      col.querySelector(".p").after(lb);
      if (nm) nm.addEventListener("input", () => label(hd)); if (st) st.addEventListener("input", () => label(hd));
    }
    const name = nm ? nm.value.trim() : "", store = st ? st.value.trim() : "";
    lb.querySelector(".nm").textContent = name; lb.querySelector(".st").textContent = store; lb.querySelector(".st").hidden = !store;
    // the score lines from the core message: a miss lands on the piece, never the person
    let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    lb.querySelector(".ln").textContent = !isFinite(score) ? "" : score >= 80 ? LINES[h % 2] : score >= 60 ? "Could work with the right pieces." : "Others score higher.";
  }
  const tintSoon = () => { if (!tq) { tq = true; requestAnimationFrame(tintAll); } };
  addEventListener("pickschanged", () => setTimeout(tintAll, 0));
  const watchTint = () => new MutationObserver(tintSoon).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "hidden", "open"] });
  if (document.body) watchTint(); else document.addEventListener("DOMContentLoaded", watchTint);
  window.FriendPaint = { colors, sky, tintAll, mainColor };
})();
