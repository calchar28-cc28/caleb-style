// Caleb Style scorer: measures lines, proportions and colors in a product photo and scores it against Caleb's frozen profile.
// Works in the browser (extension) and in Node (for parity tests). Needs OpenCV.js as `cv`.
(function (root) {
  "use strict";

  function percentile(arr, p) {               // numpy default (linear interpolation)
    const a = Float32Array.from(arr).sort();
    if (!a.length) return 0;
    const idx = (a.length - 1) * p / 100, lo = Math.floor(idx), hi = Math.ceil(idx);
    return a[lo] + (a[hi] - a[lo]) * (idx - lo);
  }
  function median(arr) { return percentile(arr, 50); }

  function loadBGR(cv, rgba, w, h, maxSide) {
    maxSide = maxSide || 600;
    const src = new cv.Mat(h, w, cv.CV_8UC4); src.data.set(rgba);
    const bgr = new cv.Mat(); cv.cvtColor(src, bgr, cv.COLOR_RGBA2BGR); src.delete();
    const s = maxSide / Math.max(h, w);
    const out = new cv.Mat();
    cv.resize(bgr, out, new cv.Size(Math.trunc(w * s), Math.trunc(h * s)), 0, 0, cv.INTER_AREA);
    bgr.delete();
    return out;
  }

  // ---- object mask (plain light background only; busy backgrounds use the whole photo) ----
  function objectMask(cv, im) {
    const hsv = new cv.Mat(); cv.cvtColor(im, hsv, cv.COLOR_BGR2HSV);
    const H = im.rows, W = im.cols, d = hsv.data;
    const bg = new Uint8Array(H * W);
    for (let i = 0, j = 0; i < H * W; i++, j += 3) bg[i] = (d[j + 1] < 25 && d[j + 2] > 225) ? 1 : 0;
    hsv.delete();
    let bsum = 0, bn = 0;
    for (let x = 0; x < W; x++) { bsum += bg[x] + bg[(H - 1) * W + x]; bn += 2; }
    for (let y = 0; y < H; y++) { bsum += bg[y * W] + bg[y * W + W - 1]; bn += 2; }
    if (bsum / bn < 0.7) return { crop: im.clone(), mask: null };
    const m = new cv.Mat(H, W, cv.CV_8UC1);
    for (let i = 0; i < H * W; i++) m.data[i] = bg[i] ? 0 : 1;
    const k = cv.Mat.ones(9, 9, cv.CV_8U);
    cv.morphologyEx(m, m, cv.MORPH_CLOSE, k); k.delete();
    // fill holes: keep outer silhouettes
    const cnts = new cv.MatVector(), hier = new cv.Mat();
    cv.findContours(m, cnts, hier, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
    const filled = cv.Mat.zeros(H, W, cv.CV_8UC1);
    const big = new cv.MatVector(); const minA = 0.02 * H * W;
    for (let i = 0; i < cnts.size(); i++) { const c = cnts.get(i); if (cv.contourArea(c) > minA) big.push_back(c); c.delete(); }
    cv.drawContours(filled, big.size() ? big : cnts, -1, new cv.Scalar(1), cv.FILLED);
    cnts.delete(); hier.delete(); big.delete(); m.delete();
    let y0 = H, y1 = -1, x0 = W, x1 = -1;
    const fd = filled.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (fd[y * W + x]) {
      if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < x0) x0 = x; if (x > x1) x1 = x; }
    if (y1 < 0) { filled.delete(); return { crop: im.clone(), mask: null }; }
    const rect = new cv.Rect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    const rv = im.roi(rect), crop = rv.clone(); rv.delete(); const fv = filled.roi(rect), mm = fv.clone(); fv.delete(); filled.delete();   // free the roi views so photos don't pile up in memory
    const mask = new Uint8Array(mm.data); mm.delete();
    return { crop, mask, rect: { x: x0 / W, y: y0 / H, w: (x1 - x0 + 1) / W, h: (y1 - y0 + 1) / H } };
  }

  function gray(cv, im) { const g = new cv.Mat(); cv.cvtColor(im, g, cv.COLOR_BGR2GRAY); return g; }

  function houghLen(cv, edges, thr, minLen, gap) {
    const lines = new cv.Mat();
    cv.HoughLinesP(edges, lines, 1, Math.PI / 180, thr, minLen, gap);
    let s = 0; const L = lines.data32S; const nL = Math.floor(L.length / 4);   // empty result is a 1x0 Mat, so count from the data
    for (let i = 0; i < nL; i++) { const a = L[i * 4], b = L[i * 4 + 1], c = L[i * 4 + 2], d = L[i * 4 + 3]; s += Math.hypot(c - a, d - b); }
    lines.delete(); return s;
  }
  function countNZ(m) { let n = 0; const d = m.data; for (let i = 0; i < d.length; i++) if (d[i]) n++; return n; }

  // ---- taste.features ----
  function features(cv, crop, mask) {
    const H = crop.rows, W = crop.cols, N = H * W;
    const hsv = new cv.Mat(); cv.cvtColor(crop, hsv, cv.COLOR_BGR2HSV);
    const lab = new cv.Mat(); cv.cvtColor(crop, lab, cv.COLOR_BGR2Lab);
    const hd = hsv.data, ld = lab.data;
    let n = 0, colored = 0, warm = 0, cool = 0, sS = 0, sV = 0, sL = 0, sL2 = 0, earth = 0, sA = 0, sB = 0;
    for (let i = 0; i < N; i++) {
      if (mask && !mask[i]) continue;
      const Hh = hd[i * 3] * 2, S = hd[i * 3 + 1] / 255, V = hd[i * 3 + 2] / 255, L = ld[i * 3] / 255;
      n++; sS += S; sV += V; sL += L; sL2 += L * L; sA += ld[i * 3 + 1] - 128; sB += ld[i * 3 + 2] - 128;
      if (S > 0.15) { colored++; if (Hh < 70 || Hh > 330) warm++; if (Hh >= 150 && Hh <= 300) cool++; if (S < 0.6 && V < 0.75) earth++; }
    }
    const mA = sA / n, mB = sB / n; let acc = 0;
    for (let i = 0; i < N; i++) {
      if (mask && !mask[i]) continue;
      const S = hd[i * 3 + 1] / 255, a = ld[i * 3 + 1] - 128 - mA, b = ld[i * 3 + 2] - 128 - mB;
      if (Math.sqrt(a * a + b * b) > 25 && S > 0.35) acc++;
    }
    hsv.delete(); lab.delete();
    const f = {};
    f.warmth = warm / Math.max(colored, 1); f.coolness = cool / Math.max(colored, 1);
    f.saturation = sS / n; f.brightness = sV / n;
    const mL = sL / n; f.contrast = Math.sqrt(Math.max(sL2 / n - mL * mL, 0));
    f.earthiness = earth / n; f.accent_share = acc / n;
    const g = gray(cv, crop);
    const gx = new cv.Mat(), gy = new cv.Mat();
    cv.Sobel(g, gx, cv.CV_32F, 1, 0, 3); cv.Sobel(g, gy, cv.CV_32F, 0, 1, 3);
    const X = gx.data32F, Y = gy.data32F, mag = new Float32Array(N);
    for (let i = 0; i < N; i++) mag[i] = Math.hypot(X[i], Y[i]);
    const thr = percentile(mag, 85);
    let tot = 0, ve = 0, he = 0;
    for (let i = 0; i < N; i++) if (mag[i] > thr) {
      const a = ((Math.atan2(Y[i], X[i]) * 180 / Math.PI) + 180) % 180;
      tot += mag[i]; if (a < 20 || a > 160) ve += mag[i]; if (a > 70 && a < 110) he += mag[i];
    }
    gx.delete(); gy.delete();
    f.vertical_lines = tot ? ve / tot : 0; f.horizontal_lines = tot ? he / tot : 0;
    f.diagonal_lines = 1 - f.vertical_lines - f.horizontal_lines;
    const edges = new cv.Mat(); cv.Canny(g, edges, 80, 160);
    const en = countNZ(edges); f.busyness = en / N;
    const sl = houghLen(cv, edges, 60, Math.trunc(Math.min(H, W) / 8), 6);
    f.straightness = Math.min(sl / Math.max(en, 1), 1.5);
    edges.delete();
    const fl = new cv.Mat(); cv.flip(g, fl, 1);
    let sd = 0; for (let i = 0; i < N; i++) sd += Math.abs(g.data[i] - fl.data[i]);
    f.symmetry = 1 - (sd / N) / 128;
    fl.delete(); g.delete();
    return f;
  }

  // ---- style_match.item_metrics (face-fit measures) ----
  function itemMetrics(cv, crop, mask, f) {
    const h = crop.rows, w = crop.cols;
    const r = new cv.Rect(Math.trunc(w * .1), Math.trunc(h * .25), Math.trunc(w * .9) - Math.trunc(w * .1), Math.trunc(h * .75) - Math.trunc(h * .25));
    const core = crop.roi(r); const g = gray(cv, core); core.delete();
    const e = new cv.Mat(); cv.Canny(g, e, 80, 160);
    const sl = houghLen(cv, e, 40, Math.trunc(Math.min(g.rows, g.cols) / 6), 5);
    const angularity = Math.min(sl / Math.max(countNZ(e), 1), 1.0);
    e.delete(); g.delete();
    const gg = gray(cv, crop), gx = new cv.Mat(), gy = new cv.Mat();
    cv.Sobel(gg, gx, cv.CV_32F, 1, 0); cv.Sobel(gg, gy, cv.CV_32F, 0, 1);
    const N = h * w, X = gx.data32F, Y = gy.data32F, mag = new Float32Array(N);
    for (let i = 0; i < N; i++) mag[i] = Math.hypot(X[i], Y[i]);
    const thr = percentile(mag, 85);
    const hist = new Float64Array(180); let hs = 0;
    for (let i = 0; i < N; i++) {
      if (!(mag[i] > thr)) continue; if (mask && !mask[i]) continue;
      let a = (Math.atan2(Y[i], X[i]) * 180 / Math.PI) % 180; if (a < 0) a += 180;
      const b = Math.min(Math.floor(a), 179); hist[b] += mag[i]; hs += mag[i];
    }
    gx.delete(); gy.delete(); gg.delete();
    const sm = new Float64Array(180);
    for (let t = 0; t < 180; t++) { let s = 0; for (let k = -7; k <= 7; k++) s += hist[(t + k + 180) % 180]; sm[t] = s; }
    let best = 0; for (let t = 0; t < 180; t++) best = Math.max(best, sm[t] + sm[(t + 90) % 180]);
    const orthogonal = hs ? best / hs : 0;   // python divides by the smoothed sum (15x raw) then x15
    return { angularity, orthogonal, detail: f.busyness, contrast: f.contrast };
  }

  function harmony(cv, crop, mask, his) {
    const hsv = new cv.Mat(); cv.cvtColor(crop, hsv, cv.COLOR_BGR2HSV);
    const lab = new cv.Mat(); cv.cvtColor(crop, lab, cv.COLOR_BGR2Lab);
    const N = crop.rows * crop.cols, hd = hsv.data, ld = lab.data;
    let kept = 0; const dists = [];
    for (let i = 0; i < N; i++) {
      if (mask && !mask[i]) continue; kept++;
      if (hd[i * 3 + 1] > 50) {
        let best = 1e9; const L = ld[i * 3], A = ld[i * 3 + 1], B = ld[i * 3 + 2];
        for (const c of his) { const dl = L - c[0], da = A - c[1], db = B - c[2]; const dd = Math.sqrt(dl * dl + da * da + db * db); if (dd < best) best = dd; }
        dists.push(best);
      }
    }
    hsv.delete(); lab.delete();
    const colMean = dists.length / Math.max(kept, 1);
    if (colMean < 0.03) return 0.6;
    const hh = Math.exp(-Math.pow(median(dists) / 45, 2));
    return 0.6 + (hh - 0.6) * Math.min(colMean / 0.3, 1);
  }

  function favScore(prof, f) {
    let t = 0, n = 0;
    for (const k in prof) { const z = Math.abs(f[k] - prof[k].mean) / (2 * prof[k].spread); t += Math.exp(-z * z); n++; }
    return Math.round(100 * t / n);
  }

  // Main entry: rgba Uint8ClampedArray/Uint8Array, width, height, profile JSON
  function score(cv, rgba, w, h, P) {
    const im = loadBGR(cv, rgba, w, h);
    const { crop, mask } = objectMask(cv, im); im.delete();
    const f = features(cv, crop, mask);
    const wm = itemMetrics(cv, crop, mask, f);
    const parts = {}, targets = {};
    for (const k in P.metric_ranges) {
      const lo = P.metric_ranges[k][0], hi = P.metric_ranges[k][1];
      const t = lo + P.face_levels[k] * (hi - lo); targets[k] = t;
      parts[k] = Math.exp(-Math.pow((wm[k] - t) / (0.35 * Math.max(hi - lo, 1e-6)), 2));
    }
    parts.coloring = harmony(cv, crop, mask, P.coloring_lab);
    crop.delete();
    const vals = Object.values(parts);
    const face = 100 * vals.reduce((a, b) => a + b, 0) / vals.length;
    const fav = favScore(P.fav_profile, f);
    const favParts = {};
    for (const k in P.fav_profile) { const z = (f[k] - P.fav_profile[k].mean) / (2 * P.fav_profile[k].spread); favParts[k] = { fit: Math.exp(-z * z), dir: Math.sign(z) }; }
    return { score: Math.round((P.weights.face * face + P.weights.favorites * fav) * 10) / 10,
             face: Math.round(face * 10) / 10, fav, parts, metrics: wm, targets, favParts };
  }

  // Score with a known outline (one piece of an outfit, cut out on white). Same measures and weights as score(),
  // plus the piece's average color and how busy it is inside its own outline, for judging pieces together.
  function scoreMasked(cv, im, mask, P) {
    const f = features(cv, im, mask);
    const wm = itemMetrics(cv, im, mask, f);
    const parts = {}, targets = {};
    for (const k in P.metric_ranges) {
      const lo = P.metric_ranges[k][0], hi = P.metric_ranges[k][1];
      const t = lo + P.face_levels[k] * (hi - lo); targets[k] = t;
      parts[k] = Math.exp(-Math.pow((wm[k] - t) / (0.35 * Math.max(hi - lo, 1e-6)), 2));
    }
    parts.coloring = harmony(cv, im, mask, P.coloring_lab);
    const vals = Object.values(parts);
    const face = 100 * vals.reduce((a, b) => a + b, 0) / vals.length;
    const fav = favScore(P.fav_profile, f);
    const favParts = {};
    for (const k in P.fav_profile) { const z = (f[k] - P.fav_profile[k].mean) / (2 * P.fav_profile[k].spread); favParts[k] = { fit: Math.exp(-z * z), dir: Math.sign(z) }; }
    const lab = new cv.Mat(); cv.cvtColor(im, lab, cv.COLOR_BGR2Lab);
    const g = gray(cv, im), e = new cv.Mat(); cv.Canny(g, e, 80, 160); g.delete();
    const N = im.rows * im.cols, ld = lab.data, ed = e.data; let n = 0, en = 0; const color = [0, 0, 0];
    for (let i = 0; i < N; i++) if (mask[i]) { n++; if (ed[i]) en++; color[0] += ld[i * 3]; color[1] += ld[i * 3 + 1]; color[2] += ld[i * 3 + 2]; }
    lab.delete(); e.delete();
    return { score: Math.round((P.weights.face * face + P.weights.favorites * fav) * 10) / 10,
             face: Math.round(face * 10) / 10, fav, parts, metrics: wm, targets, favParts,
             color: color.map((v) => v / Math.max(n, 1)), busy: en / Math.max(n, 1) };
  }

  // Find the item in a photo for the crop box. Plain light backgrounds use the same mask the scorer uses;
  // busier photos fall back to GrabCut started from a box just inside the edges. Returns a 0-1 box or null.
  function findItem(cv, rgba, w, h) {
    const im = loadBGR(cv, rgba, w, h, 320);
    const H = im.rows, W = im.cols;
    try {
      const om = objectMask(cv, im);
      if (om.mask) { om.crop.delete(); return { box: om.rect, how: "plain" }; }
      om.crop.delete();
      const mask = new cv.Mat(), bgd = new cv.Mat(), fgd = new cv.Mat();
      const rgb = new cv.Mat(); cv.cvtColor(im, rgb, cv.COLOR_BGR2RGB);
      const r = new cv.Rect(Math.round(W * .05), Math.round(H * .05), Math.round(W * .9), Math.round(H * .9));
      cv.grabCut(rgb, mask, r, bgd, fgd, 3, cv.GC_INIT_WITH_RECT);
      rgb.delete(); bgd.delete(); fgd.delete();
      const fg = new cv.Mat(H, W, cv.CV_8UC1), md = mask.data, fd = fg.data;
      for (let i = 0; i < H * W; i++) fd[i] = (md[i] === 1 || md[i] === 3) ? 255 : 0;
      mask.delete();
      const k = cv.Mat.ones(5, 5, cv.CV_8U); cv.morphologyEx(fg, fg, cv.MORPH_OPEN, k); k.delete();
      const cnts = new cv.MatVector(), hier = new cv.Mat();
      cv.findContours(fg, cnts, hier, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE); fg.delete(); hier.delete();
      let x0 = W, y0 = H, x1 = -1, y1 = -1, area = 0, big = 0;
      for (let i = 0; i < cnts.size(); i++) { const c = cnts.get(i); big = Math.max(big, cv.contourArea(c)); c.delete(); }
      for (let i = 0; i < cnts.size(); i++) {   // keep pieces at least 15% the size of the biggest, so shoe pairs stay together
        const c = cnts.get(i), a = cv.contourArea(c);
        if (a >= .15 * big && a > .004 * W * H) { const b = cv.boundingRect(c); area += a; x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); }
        c.delete();
      }
      cnts.delete();
      if (x1 < 0 || area < .03 * W * H || (x1 - x0) * (y1 - y0) > .92 * W * H) return null;
      return { box: { x: x0 / W, y: y0 / H, w: (x1 - x0) / W, h: (y1 - y0) / H }, how: "busy" };
    } finally { im.delete(); }
  }

  const api = { score, scoreMasked, findItem, features, itemMetrics, objectMask, loadBGR };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.CalebStyleScorer = api;
})(typeof self !== "undefined" ? self : this);
