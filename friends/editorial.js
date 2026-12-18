// Editorial, made by hand: paper and grain, a marker swipe under your top picks, a grainy square that gets denser the better a piece
// scores, a hand-drawn circle around the score, paint-stroke swatches, and an ink bleed for the palette reveal.
// Everything here only applies while the Editorial look is on (:root[data-look=editorial]); every other look stays exactly as it is.
// The person's own colors carry through: anything drawn in a color is drawn in their accent (THEME.t.dusk).
(function () {
  "use strict";
  const E = ":root[data-look=editorial]";
  const url = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const NS = "xmlns='http://www.w3.org/2000/svg'";

  // ---------- shapes (masks and textures carry no color of their own) ----------
  // paper specks for cards
  const PAPER = url(`<svg ${NS} width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .12  0 0 0 0 .1  0 0 0 0 .08  2.4 0 0 0 -1.12'/></filter><rect width='100%' height='100%' filter='url(#n)' opacity='.5'/></svg>`);
  // riso grain at five densities: 1 is nearly solid (a 90+ score), 5 is sparse
  const RISO = [-2.49, -2.83, -3.16, -3.5, -3.84].map((k, i) => url(`<svg ${NS} width='60' height='60'><filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' seed='${3 + i}'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  7 0 0 0 ${k}'/></filter><rect width='60' height='60' filter='url(#f)'/></svg>`));
  // a paint stroke with a ragged, dry-brush right end
  const BRUSH = url(`<svg ${NS} viewBox='0 0 160 64' preserveAspectRatio='none'><path d='M6 10 C 40 4, 100 6, 150 8 L 156 16 L 149 24 L 157 33 L 150 42 L 156 50 L 149 55 C 100 59, 40 60, 8 56 C 3 40, 4 24, 6 10 Z'/></svg>`);
  // a round daub of paint, slightly lopsided
  const DAUB = url(`<svg ${NS} viewBox='0 0 40 40'><path d='M20 3 C 30 2, 38 10, 37 20 C 37 31, 29 38, 19 37 C 9 37, 2 29, 3 19 C 4 9, 11 3, 20 3 Z'/></svg>`);
  // brush streaks laid over paint: light and dark drag marks
  const STREAK = url(`<svg ${NS} width='240' height='90' preserveAspectRatio='none'><filter id='s'><feTurbulence type='fractalNoise' baseFrequency='.012 .32' numOctaves='3' seed='6'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 -1.4 0 0 .55'/></filter><filter id='d'><feTurbulence type='fractalNoise' baseFrequency='.015 .4' numOctaves='3' seed='2'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.3 0 0 0 -.6'/></filter><rect width='100%' height='100%' filter='url(#d)'/><rect width='100%' height='100%' filter='url(#s)'/></svg>`);
  // grain for full-screen color (light and dark specks)
  const DUST = url(`<svg ${NS} width='200' height='200'><filter id='a'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.4 0 0 0 -1.1'/></filter><filter id='b'><feTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='2' seed='11' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 2.4 0 0 -1.15'/></filter><rect width='100%' height='100%' filter='url(#a)' opacity='.35'/><rect width='100%' height='100%' filter='url(#b)' opacity='.22'/></svg>`);

  // ---------- drawn in the person's accent color ----------
  function inked(hex) {
    const s = (body, vb) => url(`<svg ${NS} viewBox='${vb}' preserveAspectRatio='none'>${body.replace(/INK/g, hex)}</svg>`);
    return {
      // a loose loop drawn around the score, ending past where it started
      circle: s(`<path d='M18 44 C 8 20, 60 4, 120 8 C 156 12, 158 48, 120 60 C 80 70, 24 64, 14 46 C 8 32, 30 16, 64 12' stroke='INK' stroke-width='2' fill='none' stroke-linecap='round' vector-effect='non-scaling-stroke'/>`, "0 0 160 70"),
      // the ring around a palette color that's barely in your picks
      ring: s(`<path d='M14 38 C 4 16, 50 2, 82 8 C 100 14, 98 44, 70 52 C 44 58, 10 52, 8 36 C 6 24, 24 12, 46 10' stroke='INK' stroke-width='2' fill='none' stroke-linecap='round' vector-effect='non-scaling-stroke'/>`, "0 0 100 60"),
      // a small curled arrow pointing into a heading
      arrow: s(`<path d='M3 3 C 6 14, 14 18, 26 17' stroke='INK' stroke-width='1.7' fill='none' stroke-linecap='round'/><path d='M20 12 L27 17 L20 21' stroke='INK' stroke-width='1.7' fill='none' stroke-linecap='round' stroke-linejoin='round'/>`, "0 0 30 22"),
      // a hand underline
      under: s(`<path d='M2 5 C 18 2, 40 7, 62 3' stroke='INK' stroke-width='2' fill='none' stroke-linecap='round' vector-effect='non-scaling-stroke'/>`, "0 0 64 8"),
    };
  }

  const CSS = `
@property --edr{syntax:'<length>';inherits:false;initial-value:0px}
/* paper: every card is a sheet of soft paper with a little grain, sitting on your gradient */
${E} #grain{opacity:.7}
${E} .card{background:rgba(247,243,235,.9) ${PAPER} repeat;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
${E} .sheet{background:#F7F3EB ${PAPER} repeat}

/* My picks: rows sit on the paper, split by hairlines, like a magazine list */
${E} .pk{background:transparent;box-shadow:none;border-radius:0;border-top:1px solid var(--line);padding:10px 2px 10px 0}
${E} .pk.top{background:transparent;box-shadow:none}
${E} .pk img{box-shadow:0 0 0 3px #fff,0 3px 10px rgba(18,26,44,.16)}
/* a marker swipe under your top picks' names */
${E} .pk.top .t{display:inline;padding:0 2px;background:linear-gradient(transparent 58%,rgba(var(--gc),.32) 58%,rgba(var(--gc),.32) 90%,transparent 90%);-webkit-box-decoration-break:clone;box-decoration-break:clone}
${E} .pk.top .t+.s{margin-top:4px}
/* the grainy square beside each score: denser the better it scores */
${E} .pk .p{display:flex;align-items:center;justify-content:flex-end;gap:8px}
${E} .pk .p::after{content:"";flex:none;width:22px;height:22px;background:var(--dusk);-webkit-mask:var(--edriso) center/cover;mask:var(--edriso) center/cover}
${[1, 2, 3, 4, 5].map((n) => `${E} .pk[data-riso="${n}"]{--edriso:${RISO[n - 1]}}`).join("\n")}
${E} .pk:not([data-riso]) .p::after{display:none}
/* the section heading over your top picks gets a small hand-drawn arrow */
${E} #list .sec:not(.rest){display:flex;align-items:center;gap:8px}
${E} #list .sec:not(.rest)::before{content:"";flex:none;width:28px;height:20px;background:var(--ed-arrow) center/contain no-repeat;transform:translateY(-2px)}
/* the active filter gets a hand underline in place of a filled chip */
${E} #filters .chip[aria-pressed=true]{color:var(--plum);box-shadow:none;font-weight:600;background:var(--ed-under) center bottom 2px/80% 7px no-repeat}

/* the score: a loose hand-drawn circle around the number */
${E} #big:not(.shine){background:var(--ed-circle) center/100% 100% no-repeat;padding:.1em .25em .2em}

/* Your colors: paint strokes and daubs, names written by hand */
${E} #colorsSheet .cs-top span{position:relative;overflow:hidden;aspect-ratio:1/.5;border-radius:0;box-shadow:none;-webkit-mask:${BRUSH} center/100% 100% no-repeat;mask:${BRUSH} center/100% 100% no-repeat}
${E} #colorsSheet .cs-top span::after,${E} #colorsSheet .cs-pal span::after,${E} #story .st-four div::before,${E} #story .st-six span::after,${E} #story .st-dots span::after{content:"";position:absolute;inset:0;background:${STREAK} center/100% 100%;pointer-events:none}
${E} #colorsSheet .cs-top strong{font-family:var(--hand);font-size:22px;font-weight:600;line-height:1}
${E} #colorsSheet .cs-pal span{position:relative;overflow:hidden;width:40px;height:40px;border-radius:0;box-shadow:none;-webkit-mask:${DAUB} center/100% 100% no-repeat;mask:${DAUB} center/100% 100% no-repeat}
${E} #colorsSheet .cs-pal div{position:relative}
${E} #colorsSheet .cs-pal small{font-family:var(--hand);font-size:16px;line-height:1;color:var(--ink)}
${E} #colorsSheet .cs-pal div.ed-low::before{content:"";position:absolute;left:50%;top:-8px;width:62px;height:56px;margin-left:-31px;background:var(--ed-ring) center/100% 100% no-repeat;pointer-events:none}
${E} #colorsSheet .cs-nudge{font-family:var(--serif);font-style:italic;font-size:18px}

/* the palette reveal: color bleeds out from your finger like ink into paper, with grain */
${E} #story .st-flood{clip-path:none;--edr:0px;-webkit-mask-image:radial-gradient(circle at var(--x) var(--y),#000 var(--edr),transparent calc(var(--edr) + 120px));mask-image:radial-gradient(circle at var(--x) var(--y),#000 var(--edr),transparent calc(var(--edr) + 120px));transition:--edr 1.2s cubic-bezier(.45,.05,.25,1)}
${E} #story .st-flood.open{--edr:170vmax}
${E} #story .st-flood::before{background:${DUST} repeat,radial-gradient(circle at 30% 25%,rgba(255,255,255,.12),transparent 45%),radial-gradient(circle at 75% 80%,rgba(0,0,0,.2),transparent 50%)}
${E} #story .st-flood .st-rank{font-style:italic}
${E} #story .st-four div{position:relative;overflow:hidden;aspect-ratio:1/.62;border-radius:0;box-shadow:none;font-family:var(--hand);font-size:24px;font-weight:600;-webkit-mask:${BRUSH} center/100% 100% no-repeat;mask:${BRUSH} center/100% 100% no-repeat;padding:12px 18px}
${E} #story .st-six span,${E} #story .st-dots span{position:relative;overflow:hidden;border-radius:0;box-shadow:none;-webkit-mask:${DAUB} center/100% 100% no-repeat;mask:${DAUB} center/100% 100% no-repeat}
${E} #story .st-six div,${E} #story .st-dots div{font-family:var(--hand);font-size:17px;font-weight:600}
${E} #story .st-dots div{font-size:21px}

/* friends: each avatar is a little print with a white border, set slightly off straight */
${E} .fp{background:transparent;box-shadow:none;border-radius:0;border-top:1px solid var(--line)}
${E} .fp .av{border-radius:0;box-shadow:0 0 0 3px #fff,0 3px 10px rgba(18,26,44,.18);transform:rotate(-3deg)}
${E} .fp:nth-of-type(even) .av{transform:rotate(2.5deg)}

@media (prefers-reduced-motion:reduce){${E} #story .st-flood{transition:none}}`;

  const style = document.createElement("style"); style.id = "editorialCss"; style.textContent = CSS; document.head.appendChild(style);

  // the hand-drawn marks in this person's accent color
  function ink() {
    const t = window.THEME && window.THEME.t, hex = (t && t.dusk) || "#1F4E8C", d = inked(hex), r = document.documentElement.style;
    r.setProperty("--ed-circle", d.circle); r.setProperty("--ed-ring", d.ring); r.setProperty("--ed-arrow", d.arrow); r.setProperty("--ed-under", d.under);
  }
  ink();

  // which grain density each pick gets, from its score
  const level = (s) => (s >= 90 ? 1 : s >= 85 ? 2 : s >= 80 ? 3 : s >= 70 ? 4 : 5);
  function marks() {
    document.querySelectorAll(".pk").forEach((row) => {
      const p = row.querySelector(".p"), s = p && parseFloat(p.textContent);
      if (isFinite(s)) row.dataset.riso = String(level(s)); else delete row.dataset.riso;
    });
    // ring the palette colors that are barely in your picks (0 or 1)
    document.querySelectorAll("#colorsSheet .cs-pal > div").forEach((d) => {
      const b = d.querySelector("b"); d.classList.toggle("ed-low", !!b && parseInt(b.textContent, 10) <= 1);
    });
  }
  window.addEventListener("pickschanged", () => setTimeout(marks, 0));
  // the colors sheet is built when it opens, so mark it then too
  let queued = false;
  const later = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; marks(); }); };
  const watch = () => new MutationObserver((ms) => { if (ms.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1))) later(); })
    .observe(document.body, { childList: true, subtree: true });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { marks(); watch(); }); else { marks(); watch(); }
  window.FriendEditorial = { marks, ink };
})();
