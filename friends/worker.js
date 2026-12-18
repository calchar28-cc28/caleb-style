// Friend Style scorer worker: the same OpenCV scorer as Caleb's app, but the profile comes from the friend's own setup (sent from the page).
importScripts("../opencv-noeval.js", "../scorer.js?v=9", "lbf.js?v=1", "haar.js?v=1", "pieces.js?v=9");
let PROFILE = null;
const cvReady = new Promise((res) => { const t = () => (self.cv && self.cv.Mat ? res() : setTimeout(t, 40)); t(); });
cvReady.then(() => postMessage({ kind: "ready" })).catch((e) => postMessage({ kind: "fail", error: String(e) }));
const S = () => CalebStyleScorer;
// Average Lab color of a square patch, the same way the original setup measured Caleb's face (OpenCV 8-bit Lab).
function patches(cv, rgba, w, h, pts) {
  const im = S().loadBGR(cv, rgba, w, h, Math.max(w, h));   // no resizing: points are in this image's pixels
  const lab = new cv.Mat(); cv.cvtColor(im, lab, cv.COLOR_BGR2Lab); im.delete();
  const d = lab.data, W = lab.cols, H = lab.rows, out = [];
  for (const [x, y, r] of pts) {
    const x0 = Math.max(Math.round(x) - r, 0), x1 = Math.min(Math.round(x) + r, W), y0 = Math.max(Math.round(y) - r, 0), y1 = Math.min(Math.round(y) + r, H);
    let L = 0, A = 0, B = 0, n = 0;
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { const i = (yy * W + xx) * 3; L += d[i]; A += d[i + 1]; B += d[i + 2]; n++; }
    out.push(n ? [L / n, A / n, B / n] : [128, 128, 128]);
  }
  lab.delete(); return out;
}
// Whole-area coloring from the face points: skin from both cheeks and the forehead, hair from the hairline up, eyes from the whole iris.
// Shine and shadow are trimmed off, and the middle of what's left is kept (medians), so one bad spot can't move the read.
function regions(cv, rgba, w, h, P) {
  const im = S().loadBGR(cv, rgba, w, h, Math.max(w, h));
  const lab = new cv.Mat(); cv.cvtColor(im, lab, cv.COLOR_BGR2Lab); im.delete();
  const d = lab.data, W = lab.cols, H = lab.rows; lab.delete();
  const px = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return null; const i = (y * W + x) * 3; return [d[i], d[i + 1], d[i + 2]]; };
  const dist = (a, b) => Math.hypot((a[0] - b[0]) * 100 / 255, a[1] - b[1], a[2] - b[2]);   // CIE-scaled color difference
  const median = (arr) => { const s = arr.slice().sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
  const mid3 = (list) => [0, 1, 2].map((k) => median(list.map((v) => v[k])));
  const trim = (list, lo, hi) => { const s = list.slice().sort((a, b) => a[0] - b[0]), n = s.length; return n < 10 ? s : s.slice(Math.floor(n * lo), Math.ceil(n * hi)); };
  const box = (x0, x1, y0, y1, step) => { const out = []; for (let y = Math.max(0, y0); y < Math.min(H, y1); y += step) for (let x = Math.max(0, x0); x < Math.min(W, x1); x += step) { const v = px(x, y); if (v) out.push(v); } return out; };
  const inPoly = (x, y, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const L = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
  const nose = Math.max(8, L(27, 33)), step = Math.max(1, Math.round(nose / 40));
  // skin: both cheeks (between the jaw edge and the nose, below the eyes), then the forehead where it matches the cheeks
  const lc = box(P[1][0] + 0.2 * (P[31][0] - P[1][0]), P[31][0] - 0.15 * (P[31][0] - P[1][0]), Math.max(P[40][1], P[41][1]) + 0.2 * nose, P[33][1], step);
  const rc = box(P[35][0] + 0.15 * (P[15][0] - P[35][0]), P[15][0] - 0.2 * (P[15][0] - P[35][0]), Math.max(P[46][1], P[47][1]) + 0.2 * nose, P[33][1], step);
  // fallback for any area that comes up empty (an odd crop or a misplaced face point): a small patch at the usual spot
  const spot = (x, y, r) => { const v = box(x - r, x + r, y - r, y + r, 1); return v.length ? mid3(v) : null; };
  const mp = (a, b) => [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2], rr = Math.max(2, Math.round(L(1, 15) / 300 * 16));
  const cheeks = trim(lc.concat(rc), 0.15, 0.85), cheekMid = cheeks.length >= 20 ? mid3(cheeks) : (spot(...mp(2, 31), rr) || [160, 140, 145]);
  const browY = Math.min(P[19][1], P[24][1]);
  const fh = box(P[19][0], P[24][0], browY - 0.6 * nose, browY - 0.15 * nose, step).filter((v) => dist(v, cheekMid) < 22);
  const skinPx = trim(cheeks.concat(trim(fh, 0.15, 0.85)), 0.1, 0.9), skin = skinPx.length >= 20 ? mid3(skinPx) : cheekMid;
  // hair: walk up from the forehead in each column; the first steady run that isn't skin is the hairline, and what follows is hair
  const hairPx = [];
  for (let x = P[18][0]; x <= P[25][0]; x += step) {
    let run = 0, start = -1;
    for (let y = browY - 0.3 * nose; y > browY - 2.6 * nose && y > 0; y -= step) {
      const v = px(x, y); if (!v) break;
      if (dist(v, skin) > 18) { if (++run >= 3) { start = y + 2 * step; break; } } else run = 0;
    }
    if (start < 0) continue;
    for (let y = start; y > start - 0.5 * nose && y > 0; y -= step) { const v = px(x, y); if (v && dist(v, skin) > 12) hairPx.push(v); }
  }
  const band = box(P[19][0], P[24][0], browY - 2.0 * nose, browY - 1.2 * nose, step);
  const hair = hairPx.length >= 20 ? mid3(trim(hairPx, 0.2, 0.8)) : band.length >= 20 ? mid3(band) : (spot(mp(19, 24)[0], browY - 1.1 * nose, rr) || skin);
  // eyes: everything inside each eye outline (pulled in a little from the lashes), minus the white of the eye, glints and the pupil
  const eyePx = [];
  for (const idx of [[36, 37, 38, 39, 40, 41], [42, 43, 44, 45, 46, 47]]) {
    const pts = idx.map((i) => P[i]), cx = pts.reduce((a, p) => a + p[0], 0) / 6, cy = pts.reduce((a, p) => a + p[1], 0) / 6;
    const poly = pts.map(([x, y]) => [cx + (x - cx) * 0.85, cy + (y - cy) * 0.75]);
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), w = x1 - x0;
    // the iris sits in the middle of the eye: keep the central half, where there's little white of the eye
    const one = [];
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(x0 + 0.25 * w); x <= Math.ceil(x1 - 0.25 * w); x++) if (inPoly(x, y, poly)) { const v = px(x, y); if (v) one.push(v); }
    // keep the lighter half of what is left (the iris itself, not the pupil, lashes or lid shadow), minus glints
    eyePx.push(...trim(one, 0.5, 0.92));
  }
  const eye = eyePx.length >= 6 ? mid3(eyePx) : (spot(...mp(37, 40), Math.max(2, Math.round(rr / 3))) || skin);
  return { skin, hair, eye, n: { skin: skinPx.length, hair: hairPx.length, eye: eyePx.length } };
}
// Backup face finder for when the Haar finder misses. Haar looks for light-and-dark patterns (eyes darker than cheeks), and it
// misses darker faces far more often, even clear, well-lit ones. face-api's tiny face finder and its 68-point face model are
// learned from photos of many people and find those faces. Loaded only the first time it's needed.
let FA = null;
async function faceApi(landmarks) {
  if (!FA) {
    // face-api expects a page; it only gets pixel arrays here, so these stand-ins are never drawn on
    class Stub {}
    const need = { window: self, document: { createElement: () => new Stub() }, HTMLImageElement: Stub, HTMLCanvasElement: Stub, HTMLVideoElement: Stub, CanvasRenderingContext2D: Stub };
    for (const k in need) if (!(k in self)) self[k] = need[k];
    if (!("ImageData" in self)) self.ImageData = Stub;
    importScripts("face-api.js?v=1");
    await faceapi.tf.setBackend("cpu"); await faceapi.tf.ready();
    await faceapi.nets.tinyFaceDetector.loadFromUri("models");
    FA = faceapi;
  }
  if (landmarks && !FA.nets.faceLandmark68Net.isLoaded) await FA.nets.faceLandmark68Net.loadFromUri("models");
  return FA;
}
// the photo as an RGB tensor, at most `max` px on its long side; k is how much it was shrunk
function rgbTensor(cv, rgba, w, h, max) {
  const im = S().loadBGR(cv, rgba, w, h, Math.min(max, Math.max(w, h))), W = im.cols, H = im.rows, d = im.data, px = new Int32Array(W * H * 3);
  for (let i = 0; i < W * H; i++) { px[i * 3] = d[i * 3 + 2]; px[i * 3 + 1] = d[i * 3 + 1]; px[i * 3 + 2] = d[i * 3]; }
  im.delete();
  return { t: FA.tf.tensor3d(px, [H, W, 3], "int32"), k: W / w };
}
// faces as [x, y, w, h] in 0-1 of the photo, biggest first
async function backupFaces(cv, rgba, w, h) {
  const fa = await faceApi(false), { t } = rgbTensor(cv, rgba, w, h, 640);
  try {
    let found = [];
    for (const size of [416, 608]) {   // a small face in a full-body photo can need the bigger size
      found = await fa.detectAllFaces(t, new fa.TinyFaceDetectorOptions({ inputSize: size, scoreThreshold: .5 }));
      if (found.length) break;
    }
    const W = t.shape[1], H = t.shape[0];
    return found.map((f) => [f.box.x / W, f.box.y / H, f.box.width / W, f.box.height / H]).sort((a, b) => b[2] * b[3] - a[2] * a[3]);
  } finally { t.dispose(); }
}
// the 68 face points (same numbering as the LBF model) from the backup finder, in the photo's own pixels
async function backupPoints(cv, rgba, w, h) {
  const fa = await faceApi(true), { t, k } = rgbTensor(cv, rgba, w, h, 1024);
  try {
    let r = null;
    for (const size of [416, 608]) { r = await fa.detectSingleFace(t, new fa.TinyFaceDetectorOptions({ inputSize: size, scoreThreshold: .5 })).withFaceLandmarks(); if (r) break; }
    return r ? r.landmarks.positions.map((p) => [p.x / k, p.y / k]) : null;
  } finally { t.dispose(); }
}
// The desktop face reading (the same method that built Caleb's original profile): OpenCV's Haar face finder, then the LBF
// 68-point face model, then the original 7 color spots. The face points are averaged over 27 boxes around the found face,
// so a pixel or two of difference in how a phone decodes the photo can't swing the reading.
async function desktop(cv, rgba, w, h) {
  await Promise.all([HAAR.load("haar.json?v=1"), LBF.load("lbf.bin.gz?v=1")]);
  const g = LBF.gray(rgba, w, h);
  let faces = HAAR.detect(g, w, h, { scaleFactor: 1.1, minNeighbors: 6, minSize: [Math.trunc(w / 5), Math.trunc(w / 5)] });
  if (!faces.length) faces = HAAR.detect(g, w, h, { scaleFactor: 1.1, minNeighbors: 6, minSize: [Math.trunc(w / 8), Math.trunc(w / 8)] });
  let box, P;
  if (faces.length) { box = faces.reduce((a, b) => (b[2] * b[3] > a[2] * a[3] ? b : a)); P = LBF.fitAveraged(g, w, h, box); }
  else {
    // Haar missed (most often a darker face): the backup finder's face points, read with the same color spots
    P = await backupPoints(cv, rgba, w, h).catch(() => null);
    if (!P) return { error: "noface" };
    const jaw = Math.hypot(P[16][0] - P[0][0], P[16][1] - P[0][1]), s = jaw * 1.1;   // about the width of a Haar face box, for sizing the spots
    box = [(P[0][0] + P[16][0]) / 2 - s / 2, P[27][1] - .45 * s, s, s];
  }
  // colors: the original spots, sized to the face the same way they were for Caleb's photo (a 784 px face box)
  const im = S().loadBGR(cv, rgba, w, h, Math.max(w, h));
  const lab = new cv.Mat(); cv.cvtColor(im, lab, cv.COLOR_BGR2Lab); im.delete();
  const d = lab.data, k = box[2] / 784;
  const patch = (pt, r0) => {
    const r = Math.max(2, Math.round(r0 * k)), x = Math.trunc(pt[0]), y = Math.trunc(pt[1]);
    let L = 0, A = 0, B = 0, n = 0;
    for (let yy = Math.max(y - r, 0); yy < Math.min(y + r, h); yy++) for (let xx = Math.max(x - r, 0); xx < Math.min(x + r, w); xx++) { const i = (yy * w + xx) * 3; L += d[i]; A += d[i + 1]; B += d[i + 2]; n++; }
    return n ? [L / n, A / n, B / n] : [128, 128, 128];
  };
  const mid = (a, b) => [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2], dist = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
  const avg2 = (a, b) => a.map((v, i) => (v + b[i]) / 2), bm = mid(19, 24);
  const skin = avg2(patch(mid(2, 31), 18), patch(mid(14, 35), 18)), brow = avg2(patch(P[19], 10), patch(P[24], 10));
  const hair = patch([bm[0], bm[1] - 1.1 * dist(27, 33)], 14);
  const coloring = [skin, brow, hair, patch(mid(37, 40), 6), patch(mid(43, 46), 6), patch([P[8][0], P[8][1] - 15 * k], 16), patch(mid(48, 33), 10)];
  lab.delete();
  return { P, box, coloring };
}
// A saved pick's small photo: its average color and how busy it is, for putting outfits together from your picks.
// Measured on the 240px thumbnail every pick has, so all picks are measured the same way. Edges per pixel run higher at
// that size, so busyness is scaled to match the full-size piece measure the outfit scorer uses (busy over .09).
function swatch(cv, rgba, w, h) {
  const im = S().loadBGR(cv, rgba, w, h, Math.max(w, h)), om = S().objectMask(cv, im), c = om.crop; im.delete();
  const W = c.cols, H = c.rows, N = W * H; let mask = om.mask;
  if (!mask) { mask = new Uint8Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = (x + .5) / W - .5, dy = (y + .5) / H - .5; if (dx * dx / .1225 + dy * dy / .1225 <= 1) mask[y * W + x] = 1; } }
  const lab = new cv.Mat(); cv.cvtColor(c, lab, cv.COLOR_BGR2Lab);
  const g = new cv.Mat(); cv.cvtColor(c, g, cv.COLOR_BGR2GRAY); const e = new cv.Mat(); cv.Canny(g, e, 80, 160); g.delete(); c.delete();
  const ld = lab.data, ed = e.data, col = [0, 0, 0]; let n = 0, en = 0;
  for (let i = 0; i < N; i++) if (mask[i]) { n++; if (ed[i]) en++; col[0] += ld[i * 3]; col[1] += ld[i * 3 + 1]; col[2] += ld[i * 3 + 2]; }
  lab.delete(); e.delete();
  return { c: col.map((v) => Math.round(v / Math.max(n, 1) * 10) / 10), b: Math.round(en / Math.max(n, 1) * .75 * 1000) / 1000, plain: !!om.mask };
}
onmessage = async (e) => {
  const m = e.data; await cvReady;
  try {
    if (m.kind === "profile") { PROFILE = m.profile; return; }
    if (m.kind === "find") { postMessage({ kind: "found", id: m.id, found: S().findItem(cv, new Uint8ClampedArray(m.buf), m.w, m.h) }); return; }
    if (m.kind === "features") {   // a favorite photo: measure the whole image, like the original favorites setup
      const im = S().loadBGR(cv, new Uint8ClampedArray(m.buf), m.w, m.h); const f = S().features(cv, im, null); im.delete();
      postMessage({ kind: "result", id: m.id, f }); return;
    }
    if (m.kind === "pieces") {   // a model in a full outfit: find the top, bottoms and shoes
      await HAAR.load("haar.json?v=1");
      const px = new Uint8ClampedArray(m.buf);
      let r = Pieces.find(cv, px, m.w, m.h);
      // no face, but a body-shaped figure: Haar may have missed a darker face, so ask the backup finder and look again
      if (!r.face && (r.person || r.bodyLike)) {
        const f = await backupFaces(cv, px, m.w, m.h).catch(() => []);
        if (f.length) r = Pieces.find(cv, px, m.w, m.h, { faces: f });
      }
      postMessage({ kind: "result", id: m.id, pieces: r }); return;
    }
    if (m.kind === "piece") {    // score one of those pieces on its own
      const prof = m.profile || PROFILE; if (!prof) throw new Error("set up your profile first");
      const r = Pieces.scorePiece(cv, new Uint8ClampedArray(m.buf), m.w, m.h, m.seg, m.idx, prof, { bottoms: m.bt ?? "auto", colors: m.colors });
      postMessage({ kind: "result", id: m.id, s: r.score, f: r.face, v: r.fav, top: null, parts: r.parts, metrics: r.metrics, targets: r.targets, favParts: r.favParts, color: r.color, busy: r.busy, label: r.label, b: r.bottoms, cut: r.cut }); return;
    }
    if (m.kind === "swatch") { postMessage({ kind: "result", id: m.id, sw: swatch(cv, new Uint8ClampedArray(m.buf), m.w, m.h) }); return; }
    if (m.kind === "desktop") { postMessage({ kind: "result", id: m.id, desk: await desktop(cv, new Uint8ClampedArray(m.buf), m.w, m.h) }); return; }
    if (m.kind === "regions") { postMessage({ kind: "result", id: m.id, regions: regions(cv, new Uint8ClampedArray(m.buf), m.w, m.h, m.pts) }); return; }
    if (m.kind === "patches") { postMessage({ kind: "result", id: m.id, colors: patches(cv, new Uint8ClampedArray(m.buf), m.w, m.h, m.pts) }); return; }
    const prof = m.profile || PROFILE;   // a friend's shared profile when scoring for them, otherwise your own
    if (!prof) throw new Error("set up your profile first");
    // bottoms (pants, jeans, shorts) are judged as worn below the waist: found from the shape, or told by the page
    const r = S().score(cv, new Uint8ClampedArray(m.buf), m.w, m.h, prof, { bottoms: m.bt ?? "auto", colors: m.colors });
    postMessage({ kind: "result", id: m.id, s: r.score, f: r.face, v: r.fav, top: null, parts: r.parts, metrics: r.metrics, targets: r.targets, favParts: r.favParts, b: r.bottoms, cut: r.cut });
  } catch (err) { postMessage({ kind: m.kind === "find" ? "found" : "result", id: m.id, error: String(err.message || err) }); }
};
