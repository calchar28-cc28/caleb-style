// Friend Style scorer worker: the same OpenCV scorer as Caleb's app, but the profile comes from the friend's own setup (sent from the page).
importScripts("../opencv-noeval.js", "../scorer.js?v=6");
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
onmessage = async (e) => {
  const m = e.data; await cvReady;
  try {
    if (m.kind === "profile") { PROFILE = m.profile; return; }
    if (m.kind === "find") { postMessage({ kind: "found", id: m.id, found: S().findItem(cv, new Uint8ClampedArray(m.buf), m.w, m.h) }); return; }
    if (m.kind === "features") {   // a favorite photo: measure the whole image, like the original favorites setup
      const im = S().loadBGR(cv, new Uint8ClampedArray(m.buf), m.w, m.h); const f = S().features(cv, im, null); im.delete();
      postMessage({ kind: "result", id: m.id, f }); return;
    }
    if (m.kind === "patches") { postMessage({ kind: "result", id: m.id, colors: patches(cv, new Uint8ClampedArray(m.buf), m.w, m.h, m.pts) }); return; }
    if (!PROFILE) throw new Error("set up your profile first");
    const r = S().score(cv, new Uint8ClampedArray(m.buf), m.w, m.h, PROFILE);
    postMessage({ kind: "result", id: m.id, s: r.score, f: r.face, v: r.fav, top: null, parts: r.parts, metrics: r.metrics, targets: r.targets, favParts: r.favParts });
  } catch (err) { postMessage({ kind: m.kind === "find" ? "found" : "result", id: m.id, error: String(err.message || err) }); }
};
