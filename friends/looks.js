// Friend Style looks: seven ways the app can look, all in the friend's own colors and gradient. Only shape and type change.
// Classic is the house look (exactly the app as it was). The app suggests one from the face reading, and people can switch anytime.
(function () {
  "use strict";
  const LOOKS = {
    classic: { name: "Classic", fonts: null, tile: { font: "'Instrument Serif', serif", size: 34, r: "22px", extra: "border: 1px solid rgba(31,42,68,.16);" } },
    sharp: { name: "Sharp", fonts: "family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..700;1,6..96,400..700&family=Archivo:wght@400;500;600;700",
      tile: { font: "'Bodoni Moda', serif; font-weight: 500", size: 30, r: "4px", extra: "border: 1.5px solid var(--plum);" } },
    tailored: { name: "Tailored", fonts: "family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=Source+Sans+3:wght@400;500;600;700",
      tile: { font: "'Cormorant Garamond', serif; font-weight: 600", size: 34, r: "12px", extra: "border: 1px solid rgba(31,42,68,.22);" } },
    film: { name: "Film", fonts: "family=Libre+Caslon+Text:ital,wght@0,400;0,700;1,400&family=Karla:wght@300;400;500;700&family=Courier+Prime:wght@400;700",
      tile: { font: "'Libre Caslon Text', serif", size: 28, r: "6px", extra: "border: 1px solid rgba(31,42,68,.3);" } },
    editorial: { name: "Editorial", fonts: "family=Playfair+Display:ital,wght@0,400;0,500;1,400;1,500&family=Jost:wght@300;400;500&family=Caveat:wght@500;600",
      tile: { font: "'Playfair Display', serif; font-style: italic", size: 32, r: "0", extra: "border: 1px solid rgba(31,42,68,.35);" } },
    romantic: { name: "Romantic", fonts: "family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,400&family=Mulish:wght@300;400;600&family=Pinyon+Script",
      tile: { font: "'Pinyon Script', cursive", size: 36, r: "40px", extra: "" } },
    dreamy: { name: "Dreamy", fonts: "family=Quicksand:wght@300;400;500;600;700",
      tile: { font: "Quicksand, sans-serif; font-weight: 300", size: 32, r: "30px", extra: "background: rgba(255,255,255,.7); border: 1px solid rgba(93,134,191,.35);" } },
  };
  const ORDER = ["classic", "sharp", "tailored", "film", "editorial", "romantic", "dreamy"];
  const sparkle = (fill) => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E%3Cpath d='M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z' fill='${fill}'/%3E%3C/svg%3E")`;
  const divider = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='10' viewBox='0 0 72 10'%3E%3Cpath d='M0 5 H30 M42 5 H72' stroke='%231F4E8C' stroke-width='.8'/%3E%3Cpath d='M36 0 L37.4 3.6 L41 5 L37.4 6.4 L36 10 L34.6 6.4 L31 5 L34.6 3.6 Z' fill='%235D86BF'/%3E%3C/svg%3E")`;


  // Quicksand runs about a quarter wider than Classic's type, so Dreamy sets every text size to fill the screen the way Classic does.
  // Dreamy's Quicksand and Romantic's Mulish run about a fifth wider than Classic's type, so those looks set every text size to fill the screen the way Classic does.
  // Text sizes shared by both; headings differ per look because their typefaces differ.
  const TEXT = [
    ["body", 15.5], ["button", 15], ["#top p", 16.5],
    ["#setup .lead", 16.5], ["#setup .note,#setup .err,#setup .link,#setup .seg button", 14], ["#setup .kick", 12.5], ["#setup label", 13],
    ["#setup input", 16], ["#setup .steps,#setup .tips", 15], ["#pickBig small", 14], ["#status", 13.5],
    ["#topline,#rank,.bar", 14], [".why li", 15], [".lab", 12],
    [".chip", 14], [".chip .n", 12.5], ["details.more summary,.sheet details.more summary", 14], ["#save input,.sheet input", 15.5],
    ["#hint,#saved,#pasteLink,#adjustBtn", 13.5], ["#pickMeta", 14], ["#sync", 13.5], [".sheet .note", 13.5],
    [".pk .s,.pk .x", 12.5], [".sel select", 14], [".sheet.compact .why li", 14.5], [".phs figure", 12], [".phs button,.ph button", 13.5],
    [".sheet .hd .s", 13.5], [".sheet label", 12.5], [".viewer span", 13.5], ["#restoreBox textarea", 14.5],
    [".cr-tile", 16], [".cr-tile small", 12], [".cr-dot", 13.5], [".cr .lab", 12], [".cr .note", 13.5],
    ["#myColors,#myLook,#myFriends", 14], ["#cardView p", 14.5], [".lk-why", 14.5], [".lk", 12.5], [".btns button", 14.5], [".sheet p", 14.5],
  ];
  const HEADS = {
    dreamy: [["#top h1", 42], ["#setup h1", 42], ["#setup h2", 34], ["#setup h3", 22], ["#pickBig", 24], ["#big", 76], ["#verdict", 21],
      ["#why h3,.sheet h3", 22], ["#picks h2", 32], [".sec", 23], [".sec.rest", 19], [".pk.top .p", 30], [".pk .p", 26],
      [".sheet.compact .hd .p", 34], [".sheet.compact h3", 19], [".sheet .hd .p", 38], [".cr .cr-kind", 28]],
    romantic: [["#top h1", 54], ["#setup h1", 50], ["#setup h2", 40], ["#setup h3", 24], ["#pickBig", 28], ["#big", 78], ["#verdict", 36],
      ["#why h3,.sheet h3", 25], ["#picks h2", 40], [".sec", 26], [".sec.rest", 21], [".pk.top .p", 34], [".pk .p", 30],
      [".sheet.compact .hd .p", 36], [".sheet.compact h3", 21], [".sheet .hd .p", 40], [".cr .cr-kind", 31, [".pk .t", 14.5], [".pk .s", 12]]],
    editorial: [["#top h1", 50], ["#setup h1", 48], ["#setup h2", 38], ["#setup h3", 22], ["#pickBig", 28], ["#pickBig small", 14.5], ["#big", 72], ["#verdict", 34],
      ["#why h3,.sheet h3", 23], ["#picks h2", 38], [".sec", 24], [".sec.rest", 20], [".pk.top .p", 31], [".pk .p", 28],
      [".sheet.compact .hd .p", 34], [".sheet.compact h3", 20], [".sheet .hd .p", 38], [".cr .cr-kind", 30],
      ["button", 13.5], [".btns button", 12.5], [".chip", 12], [".lab,.cr .lab,#setup .kick", 11.5], ["#myColors,#myLook,#myFriends", 12.5], [".pk .x", 11.5], [".sel select", 12.5], ["#backup button,#sSave,#sRestore", 11.5], ["#pasteLink,#adjustBtn", 11.5, [".pk .t", 14.5], [".pk .s", 12]]],
    film: [["#top h1", 44], ["#setup h1", 42], ["#setup h2", 34], ["#setup h3", 21], ["#pickBig", 24], ["#big", 62], ["#verdict", 24],
      ["#why h3,.sheet h3", 22], ["#picks h2", 34], [".sec", 23], [".sec.rest", 19], [".pk.top .p", 31], [".pk .p", 28],
      [".sheet.compact .hd .p", 32], [".sheet.compact h3", 18.5], [".sheet .hd .p", 36], [".cr .cr-kind", 28],
      ["#topline,#pickMeta", 12.5], ["#status", 12], [".lab,.cr .lab,#setup .kick", 11, [".pk .t", 14.5], [".pk .s", 12]]],
  };
  const TEXT_SCALE = { editorial: 1.06 };
  const SIZES = Object.keys(HEADS).map(k => TEXT.map(([sel, px]) => [sel, Math.round(px * (TEXT_SCALE[k] || 1) * 2) / 2]).concat(HEADS[k])
    .map(([sel, px]) => sel.split(",").map(x => `:root[data-look=${k}] ` + x.trim()).join(",") + `{font-size:${px}px}`).join("\n")).join("\n");

  // Each look restyles every screen: fonts, corners, borders, shadows, case and a few signature touches.
  const S = (k, body) => body.replace(/@@/g, `:root[data-look=${k}]`);
  const CSS = [
    S("sharp", `
@@{--serif:"Bodoni Moda",Georgia,serif;--sans:Archivo,system-ui,sans-serif}
@@ body{font-size:16.5px}
@@ h1,@@ h2,@@ #big,@@ .pk .p,@@ .sec{font-weight:500}
@@ button,@@ .chip,@@ #sync,@@ #myColors,@@ #myLook,@@ #myFriends,@@ .sel select{border-radius:6px}
@@ button{font-weight:600}
@@ .solid{box-shadow:3px 3px 0 rgba(31,42,68,.35)}
@@ .soft{box-shadow:inset 0 0 0 1.5px var(--plum)}
@@ .card{border-radius:6px;box-shadow:5px 5px 0 var(--plum),inset 0 0 0 1.5px var(--plum)}
@@ .card::after{display:none}
@@ .sheet{border-radius:6px 6px 0 0;box-shadow:0 -4px 0 var(--plum)}
@@ #stage,@@ #pickBig,@@ .tapbox,@@ #rank,@@ .ph,@@ .cr-tile,@@ #setup .seg{border-radius:4px}
@@ #stage img,@@ #box,@@ .pk img,@@ .phs img,@@ .sheet .hd img,@@ .ph img,@@ .favs img{border-radius:2px}
@@ #setup .seg button{border-radius:3px}
@@ .pk{border-radius:6px;box-shadow:inset 0 0 0 1px rgba(31,42,68,.3)}
@@ #scoreBar,@@ #scoreBar b,@@ .bar i,@@ .bar i b{border-radius:1px}
@@ #setup input,@@ #save input,@@ .sheet input,@@ #restoreBox textarea{border-radius:4px;box-shadow:inset 0 0 0 1.5px rgba(31,42,68,.45)}
@@ .lab,@@ #setup .kick,@@ #setup .lab{letter-spacing:.12em;font-weight:600}
@@ .cr-dot span{border-radius:3px}`),
    S("tailored", `
@@{--serif:"Cormorant Garamond",Georgia,serif;--sans:"Source Sans 3",system-ui,sans-serif}
@@ body{font-size:17px}
@@ h1,@@ h2,@@ h3,@@ #big,@@ #verdict,@@ .pk .p,@@ .sec,@@ #why h3,@@ .sheet h3{font-weight:600}
@@ button,@@ .sel select{border-radius:12px}
@@ .chip,@@ #sync,@@ #myColors,@@ #myLook,@@ #myFriends{border-radius:10px}
@@ .card{border-radius:16px;box-shadow:0 10px 30px rgba(31,42,68,.12),inset 0 0 0 1px var(--line)}
@@ .card::after{border-radius:10px;border-color:rgba(255,255,255,.7)}
@@ .sheet{border-radius:18px 18px 0 0}
@@ #stage,@@ #pickBig,@@ .tapbox,@@ .pk,@@ #rank,@@ .cr-tile{border-radius:12px}
@@ #stage img,@@ .pk img,@@ .sheet .hd img,@@ .ph,@@ #box{border-radius:8px}
@@ .ph img,@@ .phs img,@@ .favs img{border-radius:6px}
@@ #scoreBar,@@ #scoreBar b,@@ .bar i,@@ .bar i b{border-radius:4px}
@@ #setup input,@@ #save input,@@ .sheet input,@@ #restoreBox textarea{border-radius:10px}
@@ #setup .seg{border-radius:14px}@@ #setup .seg button{border-radius:10px}
@@ .lab,@@ #setup .kick{letter-spacing:.1em;font-weight:600}
@@ .cr-dot span{border-radius:10px}`),
    S("film", `
@@{--serif:"Libre Caslon Text",Georgia,serif;--sans:Karla,system-ui,sans-serif;--mono:"Courier Prime",ui-monospace,monospace}
@@ body{line-height:1.5}
@@ button{white-space:nowrap;padding-left:12px;padding-right:12px}
@@ #top{gap:12px}@@ #picks h2{margin-bottom:6px}
@@ .sheet form>h3:not(:first-child),@@ .sheet form>.sec:not(:first-child){margin-top:8px}
@@ #grain{opacity:.75}
@@ button,@@ .sel select{border-radius:8px}
@@ .chip,@@ #sync,@@ #myColors,@@ #myLook,@@ #myFriends{border-radius:4px}
@@ .card{border-radius:8px;box-shadow:0 6px 0 rgba(31,42,68,.14),inset 0 0 0 1px rgba(31,42,68,.3)}
@@ .card::after{display:none}
@@ .sheet{border-radius:10px 10px 0 0}
@@ #stage,@@ #pickBig,@@ .tapbox,@@ .pk,@@ #rank,@@ .ph,@@ .cr-tile{border-radius:6px}
@@ #stage img,@@ #box,@@ .pk img,@@ .phs img,@@ .sheet .hd img,@@ .ph img,@@ .favs img{border-radius:2px}
@@ .pk img{box-shadow:0 0 0 3px #fff,0 2px 6px rgba(31,42,68,.18)}
@@ #scoreBar,@@ #scoreBar b,@@ .bar i,@@ .bar i b{border-radius:0}
@@ #setup input,@@ #save input,@@ .sheet input,@@ #restoreBox textarea{border-radius:4px}
@@ #setup .seg{border-radius:8px}@@ #setup .seg button{border-radius:5px}
@@ .lab,@@ #setup .kick,@@ #topline,@@ #pickMeta,@@ #status{font-family:var(--mono)}
@@ .lab,@@ #setup .kick{letter-spacing:.06em;font-weight:700}
@@ .cr-dot span{border-radius:2px}
@@ .pk{padding:10px 14px 10px 10px}`),
    S("editorial", `
@@{--serif:"Playfair Display",Georgia,serif;--sans:Jost,system-ui,sans-serif;--hand:Caveat,cursive}
@@ body{font-weight:400;line-height:1.5}
@@ b,@@ strong,@@ .pk .t,@@ .bar span:last-child{font-weight:500}
@@ #top{text-align:center;gap:12px}@@ #top p{margin:0 auto}@@ #topPills{justify-self:center}
@@ #top h1{font-style:italic;padding-bottom:10px;border-bottom:3px double var(--plum);display:inline-block}
@@ #picks h2,@@ #setup h1{font-style:italic}
@@ #verdict{font-family:var(--hand);font-style:normal;font-weight:600;color:var(--dusk);transform:rotate(-4deg);transform-origin:left bottom}
@@ #big{font-style:italic}
@@ .why.bad li{font-family:var(--hand);font-size:21px;font-weight:500;color:var(--bad)}
@@ .lab,@@ #setup .kick{letter-spacing:.2em;font-weight:500}
@@ button{border-radius:0;font-weight:500;letter-spacing:.14em;text-transform:uppercase;padding-left:12px;padding-right:12px;white-space:nowrap}
@@ #sync{text-transform:none;letter-spacing:0;font-weight:400}
@@ #pickBig{text-transform:none;letter-spacing:0;font-style:italic}@@ #pickBig small{font-family:var(--sans);font-style:normal}
@@ .sel select{border-radius:0;letter-spacing:.1em;text-transform:uppercase;font-size:13px}
@@ .chip{border-radius:0;letter-spacing:.1em;text-transform:uppercase;font-size:13px}
@@ #sync,@@ #myColors,@@ #myLook,@@ #myFriends{border-radius:0}
@@ .card{border-radius:2px;box-shadow:0 12px 30px rgba(18,26,44,.14),inset 0 0 0 1px rgba(31,42,68,.3)}
@@ .card::after{display:none}
@@ .sheet{border-radius:0}
@@ .sheet form>h3:not(:first-child),@@ .sheet form>.sec:not(:first-child){margin-top:8px}
@@ #picks h2{margin-bottom:6px}
@@ .sheet h3,@@ #why h3{font-style:italic}
@@ #stage{border-radius:0;background:#fff;padding:12px 12px 38px;box-shadow:0 12px 28px rgba(18,26,44,.22)}
@@ #stage img,@@ #box,@@ #pickBig{border-radius:0}
@@ .pk{border-radius:2px;padding:10px 14px 10px 10px}@@ .pk img{border-radius:0;box-shadow:0 0 0 4px #fff,0 0 0 4px #fff,0 6px 14px rgba(18,26,44,.18)}
@@ .tapbox,@@ #rank,@@ .ph,@@ .cr-tile,@@ .sheet .hd img,@@ .ph img,@@ .phs img,@@ .favs img{border-radius:0}
@@ #scoreBar{height:4px}@@ #scoreBar,@@ #scoreBar b,@@ .bar i,@@ .bar i b{border-radius:0}@@ .bar i{height:3px}
@@ #setup input,@@ #save input,@@ .sheet input,@@ #restoreBox textarea{border-radius:0;box-shadow:inset 0 -1px 0 var(--plum);background:transparent}
@@ #setup .seg,@@ #setup .seg button{border-radius:0}
@@ .cr-dot span{border-radius:50%}
@@ #backup button,@@ #sSave,@@ #sRestore{min-height:38px;background:transparent;box-shadow:inset 0 0 0 1px rgba(31,42,68,.3);font-weight:400;letter-spacing:.16em}`),
    S("romantic", `
@@{--serif:"Cormorant Garamond",Georgia,serif;--sans:Mulish,system-ui,sans-serif;--script:"Pinyon Script",cursive}
@@ body{font-weight:400;line-height:1.5}
@@ b,@@ strong,@@ .pk .t{font-weight:600}
@@ h1,@@ h2,@@ #big,@@ .pk .p,@@ .sec{font-weight:300}
@@ h1 em,@@ h2 em,@@ .sec em,@@ #setup h1 em{font-family:var(--script);font-style:normal;font-size:1.08em}
@@ #top{text-align:center;gap:12px}@@ #top p{margin:0 auto}@@ #topPills{justify-self:center}
@@ #top h1::after{content:"";display:block;width:72px;height:10px;margin:10px auto 0;background:${divider} no-repeat center}
@@ #result .row{flex-direction:column;align-items:center;gap:0}
@@ #big{line-height:1;padding-bottom:.14em}   /* room for the digits that dip below the line (3, 4, 5, 7, 9) so they never touch the label under it */
@@ #verdict.gold{margin-top:10px}
@@ #verdict{font-family:var(--script);font-style:normal;line-height:1.2;color:var(--dusk);margin-top:6px}
@@ #topline,@@ #rank{text-align:center}
@@ #scoreBar{height:5px;max-width:240px;margin:12px auto 6px}
@@ .why.good li::before{content:"✧";color:var(--dusk);font-weight:400}
@@ .why.bad li{font-style:italic;color:var(--muted)}
@@ .why.bad li::before{content:"·"}
@@ #why h3,@@ .sheet h3{font-style:italic;font-weight:400}
@@ button{font-weight:400;letter-spacing:.01em;padding-left:14px;padding-right:14px;white-space:nowrap}
@@ .solid{background:var(--dusk)}
@@ .soft,@@ .chip,@@ #sync,@@ #myColors,@@ #myLook,@@ #myFriends{background:rgba(var(--gc),.14);box-shadow:none}
@@ .card{border-radius:44px;padding:22px 20px 20px;box-shadow:0 16px 40px rgba(18,26,44,.10)}
@@ .card::after{border-radius:37px}
@@ #status{padding:4px 12px 2px;text-align:center}
@@ .sheet form{padding-left:22px;padding-right:22px}
@@ .sheet{border-radius:44px 44px 0 0}
@@ #stage{border-radius:180px 180px 22px 22px}
@@ #stage:has(#photo:not([hidden])){border-radius:32px}
@@ #stage img{border-radius:26px}
@@ #pickBig{border-radius:180px 180px 22px 22px}
@@ .pk{border-radius:44px;padding:10px 20px 10px 10px}@@ .pk .p{font-weight:400}
@@ .pk img{border-radius:50%}
@@ .sheet .hd img,@@ .hd img{border-radius:50%}
@@ #rank{border-radius:999px;padding:10px 20px;text-align:center}
@@ .ph{border-radius:999px;padding:6px 16px 6px 6px}@@ .ph img{border-radius:50%}
@@ .cr-tile{border-radius:999px;align-items:center;justify-content:center;text-align:center;padding:0 22px}
@@ .cr-tile small{left:0;right:0;top:16px;text-align:center}
@@ #setup input,@@ #save input,@@ .sheet input,@@ #restoreBox textarea{border-radius:999px}
@@ #setup input,@@ #save input,@@ .sheet input{padding-left:20px;padding-right:20px}
@@ .sel select{padding-left:20px;background:var(--dusk)}
@@ .chip[aria-pressed=true]{background:var(--dusk);color:#fff}
@@ #restoreBox textarea{border-radius:28px;padding:16px 20px}
@@ #picks h2{margin-bottom:10px}
@@ h1 em,@@ h2 em{line-height:1}
@@ .sheet form>h3:not(:first-child),@@ .sheet form>.sec:not(:first-child){margin-top:8px}
@@ .why li{padding:1px 0}
@@ .cr{gap:10px}`),
    S("dreamy", `
@@{--serif:Quicksand,system-ui,sans-serif;--sans:Quicksand,system-ui,sans-serif}
@@ body{line-height:1.5;font-weight:500}
@@ .sheet form>h3:not(:first-child),@@ .sheet form>.sec:not(:first-child){margin-top:10px}
@@ .sheet form>p{line-height:1.5}
@@ .why li{padding:1px 0}
@@ .cr{gap:10px}
@@ #why h3{margin-bottom:2px}
@@ button{white-space:nowrap}
@@ h1,@@ h2,@@ h3,@@ .sec,@@ #verdict,@@ button,@@ .chip,@@ .lab,@@ #setup .kick,@@ #sync,@@ #myColors,@@ #myLook,@@ #myFriends{text-transform:lowercase}
@@ h1,@@ h2,@@ .sec,@@ #why h3,@@ .sheet h3{font-weight:400;letter-spacing:0;line-height:1.1}
@@ em,@@ .sec em{font-style:normal}
@@ #top{gap:12px}
@@ #top p{line-height:1.45}
@@ #picks h2{margin-bottom:6px}
@@ .lab{letter-spacing:.02em}
@@ #big{font-weight:300;letter-spacing:-.02em}
@@ #verdict{font-style:normal;font-weight:600;color:var(--dusk)}
@@ #verdict::after,@@ #why h3::after{content:" ✦"}
@@ #top{position:relative}
@@ #top::before{content:"";position:absolute;right:6px;top:-18px;width:60px;height:46px;pointer-events:none;background:${sparkle("%23FFFFFF")} no-repeat 0 18px/18px,${sparkle("%23FFFFFF")} no-repeat 38px 0/12px,${sparkle("%23FFFFFF")} no-repeat 30px 30px/10px;opacity:.9}
@@ .why.good li::before{content:"✦";color:var(--dusk)}
@@ button{font-weight:500;padding-left:14px;padding-right:14px}
@@ .solid{font-weight:600;background:linear-gradient(90deg,var(--coral),var(--dusk));color:#fff;box-shadow:0 10px 22px rgba(var(--gc),.35)}
@@ .soft,@@ .chip,@@ #sync,@@ #myColors,@@ #myLook,@@ #myFriends{background:rgba(255,255,255,.6);box-shadow:inset 0 0 0 1px rgba(255,255,255,.9)}
@@ .card{border-radius:34px;padding:20px 18px 18px;background:rgba(255,255,255,.5);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-shadow:0 20px 50px rgba(var(--gc),.18),inset 0 0 0 1px rgba(255,255,255,.85)}
@@ .card::after{display:none}
@@ #status{padding:2px 8px 4px}
@@ .sheet{border-radius:36px 36px 0 0}
@@ #stage,@@ #pickBig,@@ .tapbox{border-radius:24px}
@@ #stage img{border-radius:18px}
@@ .pk{border-radius:26px;background:rgba(255,255,255,.6)}@@ .pk img{border-radius:18px}
@@ #rank,@@ .ph{border-radius:20px}
@@ .cr-tile{border-radius:24px}
@@ #scoreBar{height:14px;padding:3px;background:rgba(var(--gc),.14)}
@@ #scoreBar b{background:linear-gradient(90deg,var(--good),var(--coral),var(--dusk))}
@@ .bar i{height:10px}
@@ #setup input,@@ #save input,@@ .sheet input{border-radius:999px;background:rgba(255,255,255,.7)}
@@ .chip[aria-pressed=true]{background:linear-gradient(90deg,var(--coral),var(--dusk));color:#fff;box-shadow:none}
@@ #restoreBox textarea{border-radius:22px}`),
  ].join("\n") + `
/* the Adjust box link sits under the status line, centered where the status is */
:root[data-look=romantic] #adjustBtn{justify-self:center}
/* pick rows in the wider typefaces: a slightly smaller photo so the name and details get Classic's room */
:root[data-look=romantic] .pk,:root[data-look=editorial] .pk,:root[data-look=film] .pk{grid-template-columns:58px minmax(0,1fr) auto;gap:10px}
:root[data-look=romantic] .pk img,:root[data-look=editorial] .pk img,:root[data-look=film] .pk img{width:58px;height:58px}
:root[data-look=romantic] .pk{padding-right:18px}
/* every look: the sync line wraps inside its card when its message is long */
:root[data-look] #sync{white-space:normal;max-width:100%;text-align:left}
/* every look: two buttons side by side always fit on one line each */
:root[data-look] .btns button{padding:0 10px;white-space:nowrap;font-size:16px}
:root[data-look=sharp] .btns button,:root[data-look=film] .btns button{font-size:15px}
:root[data-look=editorial] .btns button{font-size:12.5px;letter-spacing:.1em}
:root[data-look=editorial] .chip{font-size:12px;letter-spacing:.06em;padding:0 10px}
:root[data-look=dreamy] .chip{padding:0 13px}:root[data-look=romantic] .chip{padding:0 12px}
/* the welcome mark stays the house Cs in every look */
#intro .m1{font-family:"Instrument Serif",Georgia,serif}
/* look picker tiles */
.lk-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.lk,.lk *{text-transform:none!important;letter-spacing:normal!important}
.lk{position:relative;min-height:84px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;padding:9px 9px 8px;background:#FBF8F1;color:var(--plum);text-align:left;font:500 13px var(--sans);box-shadow:none;transform:none;white-space:nowrap}
.lk .aa{line-height:1;color:var(--plum);font-weight:400;font-style:normal}
.lk.round{align-items:center;justify-content:center;gap:6px;text-align:center}
.lk[aria-pressed=true]{box-shadow:0 0 0 2px var(--cream),0 0 0 4px var(--dusk)}
.lk .for{position:absolute;top:-10px;right:4px;background:var(--dusk);color:var(--cream);font-size:11px;font-weight:700;padding:3px 7px;border-radius:999px;letter-spacing:0;text-transform:none}
.lk-why{margin:0;font-size:16px;color:var(--ink)}
${SIZES}`;

  // The looks' fonts ship with the app (in ../fonts/looks, all SIL Open Font License), so they work offline and look the same on every phone.
  // Declaring them costs nothing: a phone downloads only the files the look in use actually draws with.
  // Tailored and Editorial also use digits that dip below the line, so the score gets room underneath; Editorial's tilted label gets extra room so its raised end clears the number.
  const ROOM = `:root[data-look=tailored] #big{padding-bottom:.12em}
:root[data-look=editorial] #big{padding-bottom:.16em}
:root[data-look=editorial] #verdict{margin-top:4px}
:root[data-look=editorial] #verdict.gold{margin-top:16px;margin-bottom:4px}`;
  const FACES = `@font-face{font-family:"Bodoni Moda";src:url(../fonts/looks/bodoni-moda-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:"Bodoni Moda";src:url(../fonts/looks/bodoni-moda-latin-500-normal.woff2) format("woff2");font-weight:500;font-style:normal;font-display:swap}
@font-face{font-family:"Bodoni Moda";src:url(../fonts/looks/bodoni-moda-latin-400-italic.woff2) format("woff2");font-weight:400;font-style:italic;font-display:swap}
@font-face{font-family:"Bodoni Moda";src:url(../fonts/looks/bodoni-moda-latin-500-italic.woff2) format("woff2");font-weight:500;font-style:italic;font-display:swap}
@font-face{font-family:"Archivo";src:url(../fonts/looks/archivo-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:"Archivo";src:url(../fonts/looks/archivo-latin-500-normal.woff2) format("woff2");font-weight:500;font-style:normal;font-display:swap}
@font-face{font-family:"Archivo";src:url(../fonts/looks/archivo-latin-600-normal.woff2) format("woff2");font-weight:600;font-style:normal;font-display:swap}
@font-face{font-family:"Archivo";src:url(../fonts/looks/archivo-latin-700-normal.woff2) format("woff2");font-weight:700;font-style:normal;font-display:swap}
@font-face{font-family:"Cormorant Garamond";src:url(../fonts/looks/cormorant-garamond-latin-300-normal.woff2) format("woff2");font-weight:300;font-style:normal;font-display:swap}
@font-face{font-family:"Cormorant Garamond";src:url(../fonts/looks/cormorant-garamond-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:"Cormorant Garamond";src:url(../fonts/looks/cormorant-garamond-latin-500-normal.woff2) format("woff2");font-weight:500;font-style:normal;font-display:swap}
@font-face{font-family:"Cormorant Garamond";src:url(../fonts/looks/cormorant-garamond-latin-600-normal.woff2) format("woff2");font-weight:600;font-style:normal;font-display:swap}
@font-face{font-family:"Cormorant Garamond";src:url(../fonts/looks/cormorant-garamond-latin-300-italic.woff2) format("woff2");font-weight:300;font-style:italic;font-display:swap}
@font-face{font-family:"Cormorant Garamond";src:url(../fonts/looks/cormorant-garamond-latin-400-italic.woff2) format("woff2");font-weight:400;font-style:italic;font-display:swap}
@font-face{font-family:"Cormorant Garamond";src:url(../fonts/looks/cormorant-garamond-latin-500-italic.woff2) format("woff2");font-weight:500;font-style:italic;font-display:swap}
@font-face{font-family:"Cormorant Garamond";src:url(../fonts/looks/cormorant-garamond-latin-600-italic.woff2) format("woff2");font-weight:600;font-style:italic;font-display:swap}
@font-face{font-family:"Source Sans 3";src:url(../fonts/looks/source-sans-3-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:"Source Sans 3";src:url(../fonts/looks/source-sans-3-latin-500-normal.woff2) format("woff2");font-weight:500;font-style:normal;font-display:swap}
@font-face{font-family:"Source Sans 3";src:url(../fonts/looks/source-sans-3-latin-600-normal.woff2) format("woff2");font-weight:600;font-style:normal;font-display:swap}
@font-face{font-family:"Source Sans 3";src:url(../fonts/looks/source-sans-3-latin-700-normal.woff2) format("woff2");font-weight:700;font-style:normal;font-display:swap}
@font-face{font-family:"Libre Caslon Text";src:url(../fonts/looks/libre-caslon-text-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:"Libre Caslon Text";src:url(../fonts/looks/libre-caslon-text-latin-700-normal.woff2) format("woff2");font-weight:700;font-style:normal;font-display:swap}
@font-face{font-family:"Libre Caslon Text";src:url(../fonts/looks/libre-caslon-text-latin-400-italic.woff2) format("woff2");font-weight:400;font-style:italic;font-display:swap}
@font-face{font-family:"Karla";src:url(../fonts/looks/karla-latin-300-normal.woff2) format("woff2");font-weight:300;font-style:normal;font-display:swap}
@font-face{font-family:"Karla";src:url(../fonts/looks/karla-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:"Karla";src:url(../fonts/looks/karla-latin-500-normal.woff2) format("woff2");font-weight:500;font-style:normal;font-display:swap}
@font-face{font-family:"Karla";src:url(../fonts/looks/karla-latin-700-normal.woff2) format("woff2");font-weight:700;font-style:normal;font-display:swap}
@font-face{font-family:"Courier Prime";src:url(../fonts/looks/courier-prime-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:"Courier Prime";src:url(../fonts/looks/courier-prime-latin-700-normal.woff2) format("woff2");font-weight:700;font-style:normal;font-display:swap}
@font-face{font-family:"Playfair Display";src:url(../fonts/looks/playfair-display-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:"Playfair Display";src:url(../fonts/looks/playfair-display-latin-500-normal.woff2) format("woff2");font-weight:500;font-style:normal;font-display:swap}
@font-face{font-family:"Playfair Display";src:url(../fonts/looks/playfair-display-latin-400-italic.woff2) format("woff2");font-weight:400;font-style:italic;font-display:swap}
@font-face{font-family:"Playfair Display";src:url(../fonts/looks/playfair-display-latin-500-italic.woff2) format("woff2");font-weight:500;font-style:italic;font-display:swap}
@font-face{font-family:"Jost";src:url(../fonts/looks/jost-latin-300-normal.woff2) format("woff2");font-weight:300;font-style:normal;font-display:swap}
@font-face{font-family:"Jost";src:url(../fonts/looks/jost-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:"Jost";src:url(../fonts/looks/jost-latin-500-normal.woff2) format("woff2");font-weight:500;font-style:normal;font-display:swap}
@font-face{font-family:"Caveat";src:url(../fonts/looks/caveat-latin-500-normal.woff2) format("woff2");font-weight:500;font-style:normal;font-display:swap}
@font-face{font-family:"Caveat";src:url(../fonts/looks/caveat-latin-600-normal.woff2) format("woff2");font-weight:600;font-style:normal;font-display:swap}
@font-face{font-family:"Mulish";src:url(../fonts/looks/mulish-latin-300-normal.woff2) format("woff2");font-weight:300;font-style:normal;font-display:swap}
@font-face{font-family:"Mulish";src:url(../fonts/looks/mulish-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:"Mulish";src:url(../fonts/looks/mulish-latin-600-normal.woff2) format("woff2");font-weight:600;font-style:normal;font-display:swap}
@font-face{font-family:"Pinyon Script";src:url(../fonts/looks/pinyon-script-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:"Quicksand";src:url(../fonts/looks/quicksand-latin-300-normal.woff2) format("woff2");font-weight:300;font-style:normal;font-display:swap}
@font-face{font-family:"Quicksand";src:url(../fonts/looks/quicksand-latin-400-normal.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:"Quicksand";src:url(../fonts/looks/quicksand-latin-500-normal.woff2) format("woff2");font-weight:500;font-style:normal;font-display:swap}
@font-face{font-family:"Quicksand";src:url(../fonts/looks/quicksand-latin-600-normal.woff2) format("woff2");font-weight:600;font-style:normal;font-display:swap}
@font-face{font-family:"Quicksand";src:url(../fonts/looks/quicksand-latin-700-normal.woff2) format("woff2");font-weight:700;font-style:normal;font-display:swap}`;
  const loadFonts = () => {}, loadTileFonts = () => {};
  function apply(key) {
    key = LOOKS[key] ? key : "classic";
    loadFonts(key);
    if (key === "classic") delete document.documentElement.dataset.look; else document.documentElement.dataset.look = key;
    window.LOOK = key;
    return key;
  }
  // A starting suggestion from the face reading: the look whose shape best matches the face (angular jaw and straight brows lean
  // to crisp looks, soft jaws and arched brows to curved ones, strong contrast to bold looks, gentle coloring to airy ones).
  const PROTO = {
    classic: [0.5, 0.45, 0.5, 0.6], sharp: [0.72, 0.6, 0.45, 0.8], tailored: [0.6, 0.45, 0.4, 0.55], film: [0.55, 0.45, 0.6, 0.35],
    editorial: [0.55, 0.3, 0.7, 0.8], romantic: [0.3, 0.2, 0.55, 0.6], dreamy: [0.3, 0.3, 0.4, 0.3],
  };
  function recommend(levels) {
    if (!levels) return "classic";
    const v = [levels.angularity, levels.orthogonal, levels.detail, levels.contrast].map((x) => (typeof x === "number" ? x : 0.5));
    let best = "classic", bd = Infinity;
    for (const k of ORDER) { if (k === "classic") continue; const p = PROTO[k], d = p.reduce((a, q, i) => a + (q - v[i]) ** 2, 0); if (d < bd) { bd = d; best = k; } }
    return best;
  }
  // persist the choice in the profile (and the account, when signed in)
  async function save(key) {
    const FP = window.FRIEND && window.FRIEND.profile; if (!FP) return;
    FP.look = key;
    try { localStorage.setItem("friendstyle.profile", JSON.stringify(FP)); } catch {}
    try { if (window.StyleCloud && window.StyleCloud.ready && (await window.StyleCloud.signedIn())) await window.StyleCloud.saveProfile(FP); } catch {}
  }
  function tiles(current, suggested) {
    loadTileFonts();
    return `<div class="lk-grid">${ORDER.map((k) => { const t = LOOKS[k].tile;
      return `<button type="button" class="lk${parseInt(t.r) >= 30 ? " round" : ""}" data-lk="${k}" aria-pressed="${k === current}" style="border-radius: ${t.r}; ${t.extra}">${k === suggested ? '<span class="for">For you</span>' : ""}<span class="aa" style="font-family: ${t.font}; font-size: ${t.size}px">Aa</span><span>${LOOKS[k].name}</span></button>`; }).join("")}</div>`;
  }
  function wire(root, onPick) {
    root.querySelectorAll("[data-lk]").forEach((b) => b.onclick = () => {
      const k = apply(b.dataset.lk);
      root.querySelectorAll("[data-lk]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      save(k); updatePill(); if (onPick) onPick(k);
    });
  }
  const css = document.createElement("style"); css.textContent = FACES + "\n" + CSS + "\n" + ROOM; document.head.appendChild(css);
  const FP = window.FRIEND && window.FRIEND.profile;
  apply(FP && FP.look);
  // ---------- My look: a button beside My colors at the top of the app, opening the look tiles ----------
  const pillCss = document.createElement("style");
  pillCss.textContent = `#topPills{justify-self:start;display:flex;align-items:center;gap:8px}
#topPills #myColors{justify-self:auto}
#myLook{flex:none;width:40px;height:40px;min-height:0;padding:0;display:grid;place-items:center;border-radius:50%;color:var(--plum);background:rgba(255,255,255,.6);box-shadow:inset 0 0 0 1px var(--line)}
#myLook .aa{font-size:18px;line-height:1;font-weight:400;font-style:normal;text-transform:none;letter-spacing:0}
#lookSheet form{gap:12px;padding-bottom:calc(env(safe-area-inset-bottom) + 18px)}#lookSheet h3{margin:0}#lookSheet .btns{grid-template-columns:1fr;margin-top:4px}`;
  document.head.appendChild(pillCss);
  function openLookSheet() {
    let d = document.getElementById("lookSheet");
    if (!d) { d = document.createElement("dialog"); d.className = "sheet"; d.id = "lookSheet"; d.innerHTML = `<form method="dialog"></form>`; document.body.appendChild(d);
      d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); }
    const FP = window.FRIEND && window.FRIEND.profile, f = d.querySelector("form");
    f.innerHTML = `<div tabindex="-1" autofocus style="outline:none"></div><h3>My look</h3><p class="note">Tap one to try it. Your colors stay the same.</p>
      <div id="lsLooks">${tiles(window.LOOK || "classic", FP && FP.lookSuggested)}</div>
      <div class="btns"><button type="button" class="solid" id="lsDone">Done</button></div>`;
    wire(f.querySelector("#lsLooks"));
    f.querySelector("#lsDone").onclick = () => d.close();
    d.showModal();
  }
  function updatePill() {
    const b = document.getElementById("myLook"); if (!b) return; const t = LOOKS[window.LOOK || "classic"].tile;
    b.querySelector(".aa").setAttribute("style", `font-family: ${t.font}`);
  }
  function addLookButton() {
    if (!window.FRIEND || !window.FRIEND.profile || document.getElementById("myLook")) return;
    const top = document.getElementById("top"), mc = document.getElementById("myColors"); if (!top || !mc) return;
    const row = document.createElement("div"); row.id = "topPills"; mc.replaceWith(row);
    const b = document.createElement("button"); b.type = "button"; b.id = "myLook"; b.setAttribute("aria-label", "My look"); b.innerHTML = `<span class="aa">Aa</span>`;
    b.onclick = openLookSheet; row.append(b, mc); updatePill();
  }
  // My colors is added on page load too, so wait a beat and add My look beside it
  const bootPill = () => setTimeout(addLookButton, 0);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootPill); else bootPill();
  window.FriendLooks = { LOOKS, ORDER, apply, recommend, tiles, wire, save, openLookSheet, addLookButton, name: (k) => (LOOKS[k] || LOOKS.classic).name };
})();
