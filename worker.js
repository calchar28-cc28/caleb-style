// Caleb Style scorer worker: loads OpenCV (no-eval build) and scores photo pixels sent from the page.
importScripts("opencv-noeval.js", "scorer.js");
let PROFILE = null;
const cvReady = new Promise((res) => { const t = () => (self.cv && self.cv.Mat ? res() : setTimeout(t, 40)); t(); });
const profReady = fetch("profile.json").then((r) => r.json()).then((p) => (PROFILE = p));
function topPercent(s) { let n = 0; for (const v of PROFILE.ref_scores) if (v >= s) n++; return Math.max(1, Math.round((100 * n) / PROFILE.ref_scores.length)); }
Promise.all([cvReady, profReady]).then(() => postMessage({ kind: "ready" })).catch((e) => postMessage({ kind: "fail", error: String(e) }));
onmessage = async (e) => {
  const m = e.data; await Promise.all([cvReady, profReady]);
  try {
    const r = CalebStyleScorer.score(cv, new Uint8ClampedArray(m.buf), m.w, m.h, PROFILE);
    postMessage({ kind: "result", id: m.id, s: r.score, f: r.face, v: r.fav, top: topPercent(r.score) });
  } catch (err) { postMessage({ kind: "result", id: m.id, error: String(err.message || err) }); }
};
