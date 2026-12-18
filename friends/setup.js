// Friend Style setup: name, add to home screen, selfie (face shape from 68 landmarks, colors read from whole skin, hair and eye areas), favorite photos.
// Everything runs on the friend's phone. The face math is the same as the original setup that built Caleb's profile.
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clip = (v) => Math.min(1, Math.max(0, v));
  const FT = window.FriendThemes;
  // item measurement ranges and weights are the same for everyone (they describe clothing photos, not a face)
  const METRIC_RANGES = { angularity: [0.0, 0.6135373206903415], orthogonal: [0.21739250364470783, 0.6957193212625743], detail: [0.011096307677295608, 0.10927541557146067], contrast: [0.09180872201919556, 0.32572321772575374] };
  const WEIGHTS = { face: 0.75, favorites: 0.25 };
  // the average face (from the same 68-point landmark model's mean shape the original setup compared against)
  const AVG = { jaw_to_cheek: 0.8096843256549009, jaw_angle_deg: 149.91695310675829, brow_arch: 0.21123601172511616, mouth_to_face: 0.40468522981665755, length_to_width: 1.446558029493834 };
  // The phone's face finder places some points differently from the original tool. These map its readings onto the original tool's scale
  // (matched on 21 sample faces measured with both): [phone mean, phone spread, original mean, original spread].
  const CAL = {"jaw_to_cheek": [0.81218, 0.01821, 0.81342, 0.03044], "jaw_angle_deg": [150.29265, 4.2793, 151.0343, 3.73465], "brow_arch": [0.16482, 0.02536, 0.24775, 0.0441], "mouth_to_face": [0.38608, 0.03954, 0.40091, 0.05378], "length_to_width": [1.43594, 0.06682, 1.48315, 0.08776]};
  const calibrate = (m) => { const o = {}; for (const k in m) { const c = CAL[k]; o[k] = c ? c[2] + (m[k] - c[0]) * c[3] / c[1] : m[k]; } return o; };
  const standalone = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  // ---------- face measurements (a direct port of the original Python) ----------
  function shapeMeasures(Q) {
    const dd = (a, b) => Math.hypot(Q[a][0] - Q[b][0], Q[a][1] - Q[b][1]);
    const ang = (a, b, c) => { const v1 = [Q[a][0] - Q[b][0], Q[a][1] - Q[b][1]], v2 = [Q[c][0] - Q[b][0], Q[c][1] - Q[b][1]];
      return Math.acos((v1[0] * v2[0] + v1[1] * v2[1]) / Math.hypot(...v1) / Math.hypot(...v2)) * 180 / Math.PI; };
    const arc = (idx) => { const xs = idx.map((i) => Q[i][0]), ys = idx.map((i) => Q[i][1]), n = xs.length;
      const mx = xs.reduce((s, v) => s + v, 0) / n, my = ys.reduce((s, v) => s + v, 0) / n;
      let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
      const m = sxy / sxx, b = my - m * mx, res = ys.map((y, i) => y - (m * xs[i] + b));
      return (Math.max(...res) - Math.min(...res)) / (Math.max(...xs) - Math.min(...xs)); };
    const bm = [(Q[19][0] + Q[24][0]) / 2, (Q[19][1] + Q[24][1]) / 2];
    return { jaw_to_cheek: dd(4, 12) / dd(1, 15), jaw_angle_deg: (ang(2, 4, 7) + ang(14, 12, 9)) / 2,
             brow_arch: (arc([17, 18, 19, 20, 21]) + arc([22, 23, 24, 25, 26])) / 2, mouth_to_face: dd(48, 54) / dd(1, 15),
             length_to_width: Math.hypot(bm[0] - Q[8][0], bm[1] - Q[8][1]) * 1.5 / dd(1, 15) };
  }
  function faceLevels(his, valueContrast) {
    const rel = (k, spread) => clip(0.5 + (his[k] - AVG[k]) / AVG[k] / spread);   // 0.5 = average face
    const square = rel("jaw_to_cheek", 0.20) * 0.6 + (1 - rel("jaw_angle_deg", 0.15)) * 0.4;
    const straight = 1 - rel("brow_arch", 1.0), compact = 1 - rel("mouth_to_face", 0.30);
    return { angularity: square * 0.6 + straight * 0.4, orthogonal: straight, detail: 1 - compact, contrast: clip((valueContrast - 0.10) / 0.40) };
  }
  function faceWords(his) {
    const out = [], r = (k) => (his[k] - AVG[k]) / AVG[k];
    out.push(r("length_to_width") > .05 ? "a longer face shape" : r("length_to_width") < -.05 ? "a rounder face shape" : "balanced length and width");
    out.push(r("jaw_to_cheek") > .04 || r("jaw_angle_deg") < -.03 ? "a defined, angular jaw" : r("jaw_to_cheek") < -.04 ? "a softer, narrower jaw" : "an average jaw");
    out.push(r("brow_arch") < -.2 ? "straight brows" : r("brow_arch") > .2 ? "arched brows" : "gently curved brows");
    out.push(r("mouth_to_face") < -.08 ? "delicate features" : r("mouth_to_face") > .08 ? "bold features" : "average-size features");
    return out;
  }

  // ---------- the scorer worker (shared with the main app) ----------
  let W = null, nextId = 1; const waiting = new Map(), ready = new Promise((res) => { W = new Worker("worker.js?v=15"); W.onmessage = (e) => { if (e.data.kind === "ready") res(); if (waiting.has(e.data.id)) { waiting.get(e.data.id)(e.data); waiting.delete(e.data.id); } }; });
  const ask = (kind, d, extra) => ready.then(() => new Promise((res) => { const id = nextId++; waiting.set(id, res); W.postMessage({ kind, id, buf: d.data.buffer, w: d.width, h: d.height, ...extra }, [d.data.buffer]); }));
  const pixels = (img, max) => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height); return { canvas: c, data: x.getImageData(0, 0, c.width, c.height), k }; };
  const loadImg = (file) => new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });

  // ---------- the desktop face reading (Haar face finder + LBF face points + the original color spots), run in the worker ----------
  // The photo is read at full size, the way the original setup read Caleb's photo. The face model is a one-time ~15 MB download.
  // The desktop tool read a photo's stored color values as they are, without converting its color profile. iPhone photos are
  // stored in Display P3, so for those the pixels are read in P3 (which keeps the stored values); everything else in sRGB.
  async function isP3(file) {
    try {
      const b = new Uint8Array(await file.slice(0, 262144).arrayBuffer());
      const hit = (s, wide) => { const n = wide ? s.length * 2 : s.length;
        outer: for (let i = 0; i + n <= b.length; i++) { for (let j = 0; j < s.length; j++) { const c = s.charCodeAt(j); if (wide ? (b[i + 2 * j] !== 0 || b[i + 2 * j + 1] !== c) : b[i + j] !== c) continue outer; } return true; } return false; };
      return hit("Display P3", false) || hit("Display P3", true);
    } catch { return false; }
  }
  function rawPixels(img, max, p3) {
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const space = p3 ? "display-p3" : "srgb";
    let x; try { x = c.getContext("2d", { willReadFrequently: true, colorSpace: space }); } catch { x = c.getContext("2d", { willReadFrequently: true }); }
    x.drawImage(img, 0, 0, c.width, c.height);
    let data; try { data = x.getImageData(0, 0, c.width, c.height, { colorSpace: space }); } catch { data = x.getImageData(0, 0, c.width, c.height); }
    return { canvas: c, data, k };
  }
  async function readFace(file, msg) {
    const img = await loadImg(file), px = rawPixels(img, 4096, await isP3(file));
    const slow = setTimeout(() => { if (msg && msg.isConnected) msg.textContent = "Getting ready. This is a one-time download (about 15 MB)…"; }, 1500);
    try { const m = await ask("desktop", px.data); if (m.error) throw new Error(m.error); return m.desk && !m.desk.error ? m.desk : null; }
    finally { clearTimeout(slow); }
  }

  // ---------- state ----------
  const st = { name: (window.FRIEND && window.FRIEND.name) || "", selfie: null, P: null, shots: [], favs: [] };
  const root = $("setup");
  // a new screen ignores taps for a moment, so a double tap on one screen's button can't land on the next screen's link
  let shownAt = 0;
  root.addEventListener("click", (e) => { if (Date.now() - shownAt < 600) { e.preventDefault(); e.stopPropagation(); } }, true);
  const view = (html) => { root.innerHTML = `<div class="su">${html}</div>`; shownAt = Date.now(); root.scrollTop = 0; scrollTo(0, 0); };
  const saveName = (n) => {
    st.name = n; try { localStorage.setItem("friendstyle.name", n); } catch {}
    try { history.replaceState(null, "", location.pathname + location.search + "#n=" + encodeURIComponent(n)); } catch {}
    FT.apply(window.THEME_KEY || "deep-warm", n); setIcon(n);
  };
  // the home-screen icon: their initial and an italic s, like Caleb's "Cs", on the color they pick (iPhone keeps the icon from the moment it's added)
  const ICONS = [
    { k: "navy", n: "Navy", c: ["#2B5C99", "#1F4E8C", "#1F2A44"] },
    { k: "forest", n: "Forest", c: ["#3F6E4E", "#2F4A35", "#1C2F22"] },
    { k: "espresso", n: "Espresso", c: ["#6B4B39", "#4E3527", "#2B1F18"] },
    { k: "plum", n: "Plum", c: ["#77496E", "#5A3550", "#321D2E"] },
    { k: "rust", n: "Rust", c: ["#B8693C", "#A0522D", "#5C2E1A"] },
    { k: "teal", n: "Teal", c: ["#2E777C", "#1F5E63", "#143B40"] },
  ];
  const iconKey = () => { let k = "navy"; try { k = localStorage.getItem("friendstyle.icon") || "navy"; } catch {} return ICONS.some((o) => o.k === k) ? k : "navy"; };
  async function drawIcon(size, n, key) {
    try { await document.fonts.load('120px "Instrument Serif"'); await document.fonts.load('italic 120px "Instrument Serif"'); } catch {}
    const o = ICONS.find((v) => v.k === key) || ICONS[0], c = document.createElement("canvas"); c.width = c.height = 180; const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 180); g.addColorStop(0, o.c[0]); g.addColorStop(.55, o.c[1]); g.addColorStop(1, o.c[2]); x.fillStyle = g; x.fillRect(0, 0, 180, 180);
    // matched pixel for pixel to Caleb's original icon: 98px letters on a 127 baseline, tight spacing, and a soft cream glow
    x.fillStyle = "#F3EEE3"; x.textBaseline = "alphabetic"; x.shadowColor = "rgba(243,238,227,.35)"; x.shadowBlur = 8; const L = FT.initials(n);
    x.font = '98px "Instrument Serif"'; const w1 = x.measureText(L).width; x.font = 'italic 98px "Instrument Serif"'; const w2 = x.measureText("s").width;
    const x0 = (180 - (w1 + w2 - 1)) / 2; x.font = '98px "Instrument Serif"'; x.fillText(L, x0, 127); x.font = 'italic 98px "Instrument Serif"'; x.fillText("s", x0 + w1 - 1, 127);
    return c;
  }
  async function setIcon(n) {
    try {
      const c = await drawIcon(180, n, iconKey());
      let link = document.querySelector('link[rel="apple-touch-icon"]'); if (!link) { link = document.createElement("link"); link.rel = "apple-touch-icon"; document.head.appendChild(link); }
      link.href = c.toDataURL("image/png");
    } catch {}
  }

  // ---------- steps ----------
  function stepName() {
    view(`<h1>Your <em>Style</em></h1>
      <p class="lead">Welcome! This app scores clothing, shoes and accessories for how well they fit <em>you</em>: your face shape, your color palette and the things you love. Setup takes about 2 minutes. Let's see what looks best on you!</p>
      ${isIOS ? "" : `<p class="note">Heads up: this is built for iPhone. On other phones, some parts may not work yet.</p>`}
      <label for="suName">First, what's your name?</label>
      <input id="suName" autocomplete="given-name" placeholder="Your first name" maxlength="30" value="${esc(st.name)}" enterkeyhint="go">
      <label>Pick a color for your app icon</label>
      <div class="icp"><img id="suIcon" alt="Your app icon"><div class="icp-sw" role="radiogroup" aria-label="Icon color">${ICONS.map((o) => `<button type="button" role="radio" data-ic="${o.k}" aria-label="${o.n}" aria-checked="${o.k === iconKey()}" style="background:linear-gradient(${o.c[0]},${o.c[2]})"></button>`).join("")}</div></div>
      <p class="err" id="suErr"></p>
      <button class="solid" id="suGo" type="button">Continue</button>`);
    const preview = async () => { const c = await drawIcon(180, $("suName").value.trim(), iconKey()); if ($("suIcon")) $("suIcon").src = c.toDataURL("image/png"); };
    root.querySelector(".icp-sw").onclick = (e) => { const b = e.target.closest("[data-ic]"); if (!b) return; try { localStorage.setItem("friendstyle.icon", b.dataset.ic); } catch {}
      root.querySelectorAll("[data-ic]").forEach((x) => x.setAttribute("aria-checked", String(x === b))); preview(); };
    $("suName").addEventListener("input", preview); preview();
    const go = () => { const n = $("suName").value.trim(); if (!n) { $("suErr").textContent = "Type your name first."; return; } saveName(n); (isIOS && !standalone()) ? stepHome() : afterName(); };
    $("suGo").onclick = go; $("suName").addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  }
  function stepHome() {
    view(`<h1>${esc(st.name)} <em>Style</em></h1>
      <p class="lead">Add it to your home screen so it works like an app, then finish setting up from there.</p>
      <ol class="steps"><li>Tap the <b>Share</b> button at the bottom of Safari (the square with an arrow).</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>, then open <b>${esc(st.name)} Style</b> from your home screen.</li></ol>
      <div class="icp"><img id="suIcon2" alt="Your app icon"><p class="note" style="margin:0">It'll show up as "${esc(st.name)} Style" with this icon.</p></div>
      <button class="link" id="suHere" type="button" style="margin-top:56px">Set it up here in Safari instead</button>`);
    $("suHere").onclick = afterName;
    drawIcon(180, st.name, iconKey()).then((c) => { if ($("suIcon2")) $("suIcon2").src = c.toDataURL("image/png"); });
  }
  // account: so a friend can delete and re-add the app and just sign back in
  async function afterName() { if (window.StyleCloud && window.StyleCloud.ready && !(await window.StyleCloud.signedIn())) stepAccount(); else stepSelfie(); }
  function stepAccount(mode, err, back) {
    mode = mode || "new";
    view(`<h2>Save your <em>style</em></h2>
      <p class="lead">${mode === "new" ? "Make an account so your setup and picks are saved. If you ever delete the app, just sign back in and everything comes back." : "Sign in to bring back your setup and picks."}</p>
      <div class="seg"><button type="button" id="aNew" aria-pressed="${mode === "new"}">New here</button><button type="button" id="aOld" aria-pressed="${mode === "old"}">I have an account</button></div>
      <label for="aEmail">Email</label><input id="aEmail" type="email" autocomplete="email" inputmode="email" autocapitalize="off" placeholder="you@email.com">
      <label for="aPw">Password</label><input id="aPw" type="password" autocomplete="${mode === "new" ? "new-password" : "current-password"}" placeholder="${mode === "new" ? "At least 6 characters" : "Your password"}">
      ${mode === "new" ? `<label for="aUser">Username</label><div class="uname"><input id="aUser" placeholder="so friends can find you" maxlength="20" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false"></div>` : ""}
      <p class="err" id="aErr">${err ? esc(err) : ""}</p>
      <button class="solid" id="aGo" type="button">${mode === "new" ? "Create account" : "Sign in"}</button>
      ${mode === "old" ? `<button class="link" id="aForgot" type="button">Forgot password?</button>` : ""}
      ${back ? `<button class="link" id="aBack" type="button">Not now</button>` : `<button class="link" id="aSkip" type="button">Skip for now and keep everything on this phone</button>`}`);
    if ($("aForgot")) $("aForgot").onclick = () => stepForgot($("aEmail").value.trim(), back);
    $("aNew").onclick = () => stepAccount("new", "", back); $("aOld").onclick = () => stepAccount("old", "", back);
    if ($("aSkip")) $("aSkip").onclick = stepSelfie; if ($("aBack")) $("aBack").onclick = back;
    $("aGo").onclick = async () => {
      const email = $("aEmail").value.trim(), pw = $("aPw").value;
      if (!/^\S+@\S+\.\S+$/.test(email)) { $("aErr").textContent = "Type your email."; return; }
      if (pw.length < 6) { $("aErr").textContent = "Use a password with at least 6 characters."; return; }
      const user = $("aUser") ? $("aUser").value.trim().replace(/^@/, "").toLowerCase() : "";
      if ($("aUser") && !/^[a-z0-9._]{3,20}$/.test(user)) { $("aErr").textContent = "Pick a username: 3 to 20 letters, numbers, periods or underscores."; return; }
      if (user && window.StyleCloud.friends && !(await window.StyleCloud.friends.available(user))) { $("aErr").textContent = "That username's taken. Try another."; return; }
      $("aGo").disabled = true; $("aGo").textContent = mode === "new" ? "Creating…" : "Signing in…";
      try {
        if (mode === "new") await window.StyleCloud.signUp(email, pw); else await window.StyleCloud.signIn(email, pw);
        if (user) {   // usernames let friends find and follow you; if it fails here, the app asks again later
          try { const u = await window.StyleCloud.friends.setUsername(user, st.name); localStorage.setItem("friendstyle.username", JSON.stringify(u)); localStorage.setItem("friendstyle.askedUsername", "true"); } catch {}
        }
        const saved = await window.StyleCloud.loadProfile().catch(() => null);
        if (saved && saved.face_levels) {   // returning friend: bring their profile back; picks come back on the next sync
          if (window.friendSetScored && saved.scored) window.friendSetScored(saved.scored);
          const { scored, ...p } = saved; localStorage.setItem("friendstyle.profile", JSON.stringify(p));
          view(`<h2>Welcome <em>back</em></h2><p class="lead">Your setup is back. Your picks will come back in a moment.</p><button class="solid" id="aIn" type="button">Open ${esc(p.name || st.name)} Style</button>`);
          $("aIn").onclick = () => location.reload(); return;
        }
        if (back) { const p = JSON.parse(localStorage.getItem("friendstyle.profile") || "null"); if (p) await window.StyleCloud.saveProfile(p).catch(() => {}); location.reload(); return; }
        stepSelfie();
      } catch (e) { stepAccount(mode, e.message || String(e), back); }
    };
  }
  function stepForgot(email, back, err, sent) {
    view(`<h2>New <em>password</em></h2>
      <p class="lead">${sent ? `Check your email at <b>${esc(sent)}</b> and open the link on this phone to set a new password. Then come back here and sign in.` : "Type the email you signed up with and you'll get a link to set a new password."}</p>
      ${sent ? "" : `<label for="fEmail">Email</label><input id="fEmail" type="email" autocomplete="email" inputmode="email" autocapitalize="off" placeholder="you@email.com" value="${esc(email || "")}">
      <p class="err" id="fErr">${err ? esc(err) : ""}</p>
      <button class="solid" id="fGo" type="button">Send the link</button>`}
      <button class="link" id="fBack" type="button">Back to sign in</button>`);
    $("fBack").onclick = () => stepAccount("old", "", back);
    if (sent) return;
    $("fGo").onclick = async () => {
      const em = $("fEmail").value.trim(); if (!/^\S+@\S+\.\S+$/.test(em)) { $("fErr").textContent = "Type your email."; return; }
      $("fGo").disabled = true; $("fGo").textContent = "Sending…";
      try { await window.StyleCloud.resetPassword(em); stepForgot(em, back, "", em); } catch (e) { stepForgot(em, back, e.message || String(e)); }
    };
  }
  // opened from the reset email: pick a new password here, then sign in from the app
  function stepRecover(link, err) {
    document.body.classList.add("setting-up"); root.hidden = false;
    try { history.replaceState(null, "", location.pathname + location.search); } catch {}
    if (link.error) { view(`<h2>Link <em>expired</em></h2><p class="lead">${esc(link.error)} To get a new one, open the app, tap I have an account, then Forgot password.</p>`); return; }
    view(`<h2>New <em>password</em></h2>
      <label for="rPw">New password</label><input id="rPw" type="password" autocomplete="new-password" placeholder="At least 6 characters">
      <p class="err" id="rErr">${err ? esc(err) : ""}</p>
      <button class="solid" id="rGo" type="button">Save password</button>`);
    $("rGo").onclick = async () => {
      const pw = $("rPw").value; if (pw.length < 6) { $("rErr").textContent = "Use a password with at least 6 characters."; return; }
      $("rGo").disabled = true; $("rGo").textContent = "Saving…";
      try {
        await window.StyleCloud.setNewPassword(link, pw);
        view(`<h2>You're <em>set</em></h2><p class="lead">Your password is changed. Open the app from your home screen, tap I have an account, and sign in with your new password.</p>`);
      } catch (e) { stepRecover(link, e.message || String(e)); }
    };
  }
  function stepSelfie(err) {
    view(`<p class="kick">Step 1 of 2</p><h2>A <em>selfie</em></h2>
      <p class="lead">One photo of you. The app finds your colors in your eyes, skin and hair, and the lines and shapes that suit you.</p>
      <ul class="tips"><li>Face the camera straight on, with a neutral face</li><li>Good, even light, like near a window</li><li>Hold the phone at arm's length or have someone take it, so your face isn't stretched</li><li>Hair off your face, no glasses or hat</li><li>Bare skin or light makeup shows your true colors best</li></ul>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}
      <button class="solid" id="suCam" type="button">Take a selfie</button><button class="soft" id="suLib" type="button">Choose a photo</button>
      <input id="suFile" type="file" accept="image/*" capture="user" hidden><input id="suFile2" type="file" accept="image/*" hidden>
      <p class="note" id="suMsg"></p>`);
    const onFile = async (f) => {
      if (!f) return;
      const url = URL.createObjectURL(f); scanView(url);
      try {
        const r = await readFace(f, $("suMsg"));
        if (!r) return stepSelfie("Couldn't find a face in that photo. Try one that's straight on, in good light, with your face filling more of the frame.");
        r.thumb = url; st.shots.push(r); stepMore();
      } catch (e) { stepSelfie("Something went wrong reading that photo: " + (e.message || e)); }
    };
    $("suCam").onclick = () => { $("suFile").value = ""; $("suFile").click(); }; $("suLib").onclick = () => { $("suFile2").value = ""; $("suFile2").click(); };
    $("suFile").onchange = () => onFile($("suFile").files[0]); $("suFile2").onchange = () => onFile($("suFile2").files[0]);
  }
  // the soft scan: their selfie, warmly framed, while the reading happens quietly in the background
  function scanView(url) {
    view(`<p class="kick">Step 1 of 2</p><div class="scanbox"><img src="${url}" alt="Your selfie"><i></i></div>
      <p class="lead scanmsg" id="suMsg">Finding your colors…</p>`);
  }
  const shotRow = () => `<div class="shots">${st.shots.filter((r) => r.thumb).map((r) => `<img src="${r.thumb}" alt="">`).join("")}</div>`;
  // more selfies average out the small wobble in any one photo
  function stepMore() {
    const n = st.shots.length;
    view(`<p class="kick">Step 1 of 2</p><h2><em>Got it!</em></h2>
      ${shotRow()}<p class="lead">${n === 1 ? "For a steadier read, add one or two more selfies taken the same way." : n + " selfies in." + (n < 3 ? " You can add one more." : "")}</p>
      <div class="row2"><button class="soft" id="suMoreBtn" type="button" ${n >= 3 ? "disabled" : ""}>Add another</button><button class="solid" id="suOn" type="button">Continue</button></div>
      <input id="suFile3" type="file" accept="image/*" hidden><p class="note" id="suMsg"></p>`);
    $("suOn").onclick = () => stepFavs();
    $("suMoreBtn").onclick = () => { $("suFile3").value = ""; $("suFile3").click(); };
    $("suFile3").onchange = async () => {
      const f = $("suFile3").files[0]; if (!f) return;
      const url = URL.createObjectURL(f); scanView(url);
      try { const r = await readFace(f, $("suMsg"));
        if (!r) { stepMore(); $("suMsg").textContent = "Couldn't find a face in that one. Try another, or continue."; return; }
        r.thumb = url; st.shots.push(r); stepMore();
      } catch (e) { stepMore(); $("suMsg").textContent = "Couldn't read that photo."; }
    };
  }
  function stepFavs(err) {
    view(`<p class="kick">Step 2 of 2</p><h2>Things you <em>love</em></h2>
      <p class="lead">Pick 3 to 5 photos you love the look of. Anything works: places, art, outfits, objects, colors. Screenshots from Pinterest or Instagram are perfect. They teach the app your taste.</p>
      <div class="favs" id="suFavs">${st.favs.map((f, i) => `<figure><img src="${f.thumb}" alt=""><button type="button" data-rm="${i}" aria-label="Remove">×</button></figure>`).join("")}</div>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}
      <button class="soft" id="suAdd" type="button" ${st.favs.length >= 5 ? "hidden" : ""}>${st.favs.length ? "Add more photos" : "Choose photos"}</button>
      <input id="suFavFile" type="file" accept="image/*" multiple hidden>
      <button class="solid" id="suBuild" type="button" ${st.favs.length >= 3 ? "" : "disabled"}>Build my profile</button>
      <p class="note">${st.favs.length}/5 picked${st.favs.length < 3 ? ` · ${3 - st.favs.length} more to go` : st.favs.length < 5 ? " · ready, and more photos sharpen it" : ""}</p>`);
    $("suAdd").onclick = () => { $("suFavFile").value = ""; $("suFavFile").click(); };
    $("suFavFile").onchange = async () => {
      const files = [...$("suFavFile").files].slice(0, 5 - st.favs.length);
      for (const f of files) { try { const im = await loadImg(f), px = pixels(im, 900), t = pixels(im, 200); st.favs.push({ px, thumb: t.canvas.toDataURL("image/jpeg", .8) }); } catch {} }
      stepFavs();
    };
    $("suFavs").onclick = (e) => { const b = e.target.closest("[data-rm]"); if (b) { st.favs.splice(+b.dataset.rm, 1); stepFavs(); } };
    $("suBuild").onclick = build;
  }
  async function build() {
    view(`<h2>Building your <em>profile</em></h2><p class="lead" id="suProg">Finding your colors…</p><div class="spin"></div>`);
    try {
      const raw = shapeMeasures(st.shots[0].P);
      const each = st.shots.map((r) => shapeMeasures(r.P)), his = {};
      for (const k in each[0]) his[k] = each.reduce((a, m) => a + m[k], 0) / each.length;   // average across selfies
      // colors: the original 7 spots, averaged across selfies
      const coloring = st.shots[0].coloring.map((_, ci) => [0, 1, 2].map((ch) => st.shots.reduce((a, r) => a + r.coloring[ci][ch], 0) / st.shots.length));
      const skin = coloring[0], brow = coloring[1], hair = coloring[2], eye = coloring[3].map((v, i) => (v + coloring[4][i]) / 2);
      const valueContrast = Math.abs(skin[0] - (brow[0] + hair[0]) / 2) / 255;
      const levels = faceLevels(his, valueContrast);
      $("suProg").textContent = "Learning your taste…";
      const feats = [];
      for (const f of st.favs) { const r = await ask("features", f.px.canvas.getContext("2d").getImageData(0, 0, f.px.canvas.width, f.px.canvas.height)); if (r.f) feats.push(r.f); }
      if (feats.length < 3) throw new Error("couldn't read enough of your favorite photos");
      const fav = {};
      for (const key of Object.keys(feats[0])) { const v = feats.map((f) => f[key]), m = v.reduce((a, b) => a + b, 0) / v.length; const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); fav[key] = { mean: m, spread: Math.max(sd, 0.03) }; }
      const pick = FT.pickTheme({ skin, hair, eye });
      let palette = null; try { palette = window.FriendPalette ? window.FriendPalette.build({ skin, hair, eye }) : null; } catch {}   // exact palette; the families are the fallback
      const profile = { name: st.name, version: 2, method: "desktop", made: Date.now(), theme: pick.key, palette, read: pick, selfies: st.shots.length, weights: WEIGHTS, metric_ranges: METRIC_RANGES, face_levels: levels, coloring_lab: coloring, fav_profile: fav, measures: his, raw_measures: raw, words: faceWords(his) };
      localStorage.setItem("friendstyle.profile", JSON.stringify(profile));
      if (window.StyleCloud && await window.StyleCloud.signedIn()) { $("suProg").textContent = "Saving to your account…"; await window.StyleCloud.saveProfile(profile).catch(() => {}); }
      done(profile);
    } catch (e) { stepFavs("Couldn't build your profile: " + (e.message || e)); }
  }
  function done(p) {
    FT.apply(p.palette || p.theme, p.name); const T = window.THEME;
    if (window.FriendLooks) {   // the look the face reading suggests; people can switch on the next screen or anytime later
      p.lookSuggested = window.FriendLooks.recommend(p.face_levels);
      if (!p.look) p.look = p.lookSuggested;
      try { localStorage.setItem("friendstyle.profile", JSON.stringify(p)); } catch {}
      window.FRIEND.profile = p; window.FriendLooks.apply(p.look);
    }
    const face = (w => w.charAt(0).toUpperCase() + w.slice(1))(p.words.join(", ")) + ". Your scores weigh how well an item's lines, size and colors echo that.";
    const results = () => { view(window.FriendColors.reveal(p, face) + `<button class="solid" id="suStart" type="button">Start scoring</button>`); window.FriendColors.wireReveal(); $("suStart").onclick = () => location.reload(); };
    if (window.FriendColors && window.FriendStory) { view(""); window.FriendStory.play({ name: p.name, profile: p, onDone: results }); return; }
    if (window.FriendColors) results();
    else {
      const sw = (list) => list.map(([n, h]) => `<div class="sw"><span style="background:${h}"></span>${esc(n)}</div>`).join("");
      view(`<h1>${esc(p.name)} <em>Style</em></h1><p class="lead">You're all set. Here's what it read.</p>
        <div class="card su-card"><h3>Your <em>colors</em>: ${esc(T.label.toLowerCase())}</h3><p class="note">${esc(T.why)}</p>
          <p class="lab">Your core four</p><div class="sws">${sw(T.core)}</div><p class="lab">Also great</p><div class="sws">${sw(T.support)}</div>
          <p class="note">Go easy on: ${esc(T.easy)}.</p></div>
        <p class="note">The app now uses your colors, and its background is shaped from your face.</p>
        <button class="solid" id="suStart" type="button">Start scoring</button>`);
    }
    $("suStart").onclick = () => location.reload();
  }
  // One-time import of Caleb's original profile (built with the precise desktop face tool), so he can switch to this version without redoing setup.
  async function importCaleb() {
    view(`<h2>Bringing over your <em>profile</em></h2><div class="spin"></div>`);
    try {
      const P = await (await fetch("../profile.json", { cache: "no-store" })).json();
      const profile = { name: "Caleb", version: 1, made: Date.now(), theme: "deep-warm", palette: null, read: { key: "deep-warm", source: "original Caleb Style profile" }, selfies: "original",
        weights: P.weights, metric_ranges: P.metric_ranges, face_levels: P.face_levels, coloring_lab: P.coloring_lab, fav_profile: P.fav_profile,
        measures: { length_to_width: 1.65 }, words: ["a longer face shape", "a slightly wider jaw", "gently curved brows", "average-size features"] };
      localStorage.setItem("friendstyle.profile", JSON.stringify(profile));
      if (window.friendSetScored && Array.isArray(P.ref_scores)) window.friendSetScored(P.ref_scores);   // his 849-item curve, so Top % matches his app
      saveName("Caleb");
      try { history.replaceState(null, "", location.pathname + "#n=Caleb"); } catch {}
      if (window.StyleCloud && window.StyleCloud.ready && !(await window.StyleCloud.signedIn())) {
        stepAccount("new", "", () => location.reload());
        const lead = root.querySelector(".lead"); if (lead) lead.textContent = "Your Caleb Style profile is loaded. Make an account so it's saved, then restore your picks from your backup file.";
      } else {   // signed in: save it to the account too, so a reinstall brings back this profile and not an older one
        if (window.StyleCloud && window.StyleCloud.ready) { const lead = root.querySelector("h2"); if (lead) lead.innerHTML = "Saving to your <em>account</em>"; await window.StyleCloud.saveProfile(profile).catch(() => {}); }
        location.reload();
      }
    } catch (e) { view(`<h2>Couldn't <em>import</em></h2><p class="lead">${esc(e.message || e)}</p>`); }
  }
  window.FriendSetup = {
    recover() { const link = window.StyleCloud && window.StyleCloud.ready && window.StyleCloud.recoveryLink(); if (!link) return false; stepRecover(link); return true; },
    start() {
      if (/(^|&)import=caleb(&|$)/.test(location.hash.slice(1))) { document.body.classList.add("setting-up"); root.hidden = false; return void importCaleb(); } document.body.classList.add("setting-up"); root.hidden = false; if (standalone() && st.name) { setIcon(st.name); afterName(); return; }
      // in the browser, always start at the welcome. Only this phone's own saved name is filled in, never one carried in a shared link.
      let mine = ""; try { mine = localStorage.getItem("friendstyle.name") || ""; } catch {}
      st.name = mine; stepName(); },
    account() { document.body.classList.add("setting-up"); root.hidden = false; stepAccount("new", "", () => { root.hidden = true; document.body.classList.remove("setting-up"); }); },
    redo() { try { localStorage.removeItem("friendstyle.profile"); } catch {} location.reload(); },
  };
  // keep the home-screen icon current on every open, so adding the app again always picks up the latest icon
  if (st.name) setIcon(st.name);
})();
