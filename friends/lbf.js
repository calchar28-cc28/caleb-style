// The desktop face reading, ported to run in the browser: OpenCV's LBF 68-point face model (lbfmodel.yaml, the same file the
// original Caleb Style setup used), re-implemented line for line from OpenCV's facemarkLBF.cpp. Checked against OpenCV itself
// to within 0.0001 px. The model ships as lbf.bin.gz (single-precision weights, byte-shuffled, gzipped, ~15 MB).
(function (G) {
  "use strict";
  let M = null;
  async function load(url) {
    if (M) return M;
    const res = await fetch(url); if (!res.ok) throw new Error("couldn't download the face model");
    if (typeof DecompressionStream === "undefined") throw new Error("this browser is too old for the face model; update iOS and try again");
    const buf = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const dv = new DataView(buf), hl = dv.getUint32(0, true);
    const hdr = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)).trim());
    let off = 4 + hl; off += (8 - (off % 8)) % 8;
    const S = hdr.S, T = hdr.T, D = hdr.D, L = hdr.L, F = hdr.F;
    const mean = new Float64Array(buf.slice(off, off + L * 2 * 8)); off += L * 2 * 8;
    const nf = S * L * T * 15 * 4, nt = S * L * T * 15;
    const feats = new Float32Array(buf.slice(off, off + nf * 4)); off += nf * 4;
    const th = new Int16Array(buf.slice(off, off + nt * 2)); off += nt * 2; off += (4 - (off % 4)) % 4;
    // weights were stored byte-shuffled (all first bytes, then all second bytes...) so they compress; put them back together
    const nw = S * L * T * F * L * 2, src = new Uint8Array(buf, off, nw * 4), wb = new Uint8Array(nw * 4);
    for (let b = 0; b < 4; b++) { const base = b * nw; for (let i = 0; i < nw; i++) wb[i * 4 + b] = src[base + i]; }
    M = { S, T, D, L, F, mean, feats, th, W: new Float32Array(wb.buffer) };
    return M;
  }
  // grayscale exactly like OpenCV's 8-bit BGR2GRAY (fixed point, 15-bit coefficients)
  function gray(rgba, w, h) {
    const g = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (rgba[j] * 9798 + rgba[j + 1] * 19235 + rgba[j + 2] * 3735 + 16384) >> 15;
    return g;
  }
  // similarity transform taking shape2 onto shape1 (OpenCV's calcSimilarityTransform)
  function sim(s1, s2, L) {
    let x1 = 0, y1 = 0, x2 = 0, y2 = 0;
    for (let i = 0; i < L; i++) { x1 += s1[2 * i]; y1 += s1[2 * i + 1]; x2 += s2[2 * i]; y2 += s2[2 * i + 1]; }
    x1 /= L; y1 /= L; x2 /= L; y2 /= L;
    const a = new Float64Array(2 * L), b = new Float64Array(2 * L);
    let q1 = 0, q2 = 0;
    for (let i = 0; i < L; i++) {
      a[2 * i] = s1[2 * i] - x1; a[2 * i + 1] = s1[2 * i + 1] - y1; b[2 * i] = s2[2 * i] - x2; b[2 * i + 1] = s2[2 * i + 1] - y2;
      q1 += (a[2 * i] - a[2 * i + 1]) ** 2; q2 += (b[2 * i] - b[2 * i + 1]) ** 2;
    }
    const sc1 = Math.sqrt(0.5 * q1), sc2 = Math.sqrt(0.5 * q2);   // sqrt(norm(covariance)) with COVAR_COLS
    let num = 0, den = 0;
    for (let i = 0; i < L; i++) {
      const ax = a[2 * i] / sc1, ay = a[2 * i + 1] / sc1, bx = b[2 * i] / sc2, by = b[2 * i + 1] / sc2;
      num += ay * bx - ax * by; den += ax * bx + ay * by;
    }
    const n = Math.sqrt(num * num + den * den), s = num / n, c = den / n;
    return { scale: sc1 / sc2, r00: c, r01: -s, r10: s, r11: c };
  }
  // one fit from a face box [x, y, w, h] (OpenCV's FacemarkLBF fit with detectROI)
  function fit(g, W, H, box) {
    const { S, T, D, L, F, mean, feats, th } = M, Wt = M.W;
    const x = Math.trunc(box[0]), y = Math.trunc(box[1]), w = Math.trunc(box[2]), h = Math.trunc(box[3]);
    const hw = Math.trunc(w / 2), hh = Math.trunc(h / 2);
    const minX = Math.max(0, x - hw), maxX = Math.min(W - 1, x + w + hw), minY = Math.max(0, y - hh), maxY = Math.min(H - 1, y + h + hh);
    const cw = Math.trunc(maxX - minX), ch = Math.trunc(maxY - minY), ox = Math.trunc(minX), oy = Math.trunc(minY);
    const at = (X, Y) => g[(oy + Y) * W + ox + X];   // read the crop without copying it
    const bx = x - minX, by = y - minY, xc = bx + w / 2, yc = by + h / 2, xs = w / 2, ys = h / 2;
    const cur = new Float64Array(2 * L), pr = new Float64Array(2 * L);
    for (let i = 0; i < L; i++) { cur[2 * i] = mean[2 * i] * xs + xc; cur[2 * i + 1] = mean[2 * i + 1] * ys + yc; }
    const project = () => { for (let i = 0; i < L; i++) { pr[2 * i] = (cur[2 * i] - xc) / xs; pr[2 * i + 1] = (cur[2 * i + 1] - yc) / ys; } return pr; };
    const nfeat = L * T * F, idxs = new Int32Array(L * T), delta = new Float64Array(2 * L);
    for (let k = 0; k < S; k++) {
      let t = sim(project(), mean, L);
      for (let i = 0; i < L; i++) for (let j = 0; j < T; j++) {
        let code = 0, idx = 1;
        const tb = ((k * L + i) * T + j) * 15;
        for (let d = 1; d < D; d++) {
          const f = (tb + idx - 1) * 4;
          const fx1 = feats[f], fy1 = feats[f + 1], fx2 = feats[f + 2], fy2 = feats[f + 3];
          let X1 = t.scale * (t.r00 * fx1 + t.r01 * fy1), Y1 = t.scale * (t.r10 * fx1 + t.r11 * fy1);
          let X2 = t.scale * (t.r00 * fx2 + t.r01 * fy2), Y2 = t.scale * (t.r10 * fx2 + t.r11 * fy2);
          X1 = X1 * xs + cur[2 * i]; Y1 = Y1 * ys + cur[2 * i + 1]; X2 = X2 * xs + cur[2 * i]; Y2 = Y2 * ys + cur[2 * i + 1];
          X1 = Math.max(0, Math.min(cw - 1, X1)); Y1 = Math.max(0, Math.min(ch - 1, Y1)); X2 = Math.max(0, Math.min(cw - 1, X2)); Y2 = Math.max(0, Math.min(ch - 1, Y2));
          const dens = at(Math.trunc(X1), Math.trunc(Y1)) - at(Math.trunc(X2), Math.trunc(Y2));
          code <<= 1;
          if (dens < th[tb + idx - 1]) idx = 2 * idx; else { code += 1; idx = 2 * idx + 1; }
        }
        idxs[i * T + j] = (i * T + j) * F + code;
      }
      // global regression: weights stored per feature as 2L outputs
      delta.fill(0);
      const wb = k * nfeat * 2 * L;
      for (let q = 0; q < idxs.length; q++) { const o = wb + idxs[q] * 2 * L; for (let r = 0; r < 2 * L; r++) delta[r] += Wt[o + r]; }
      t = sim(project(), mean, L);
      for (let i = 0; i < L; i++) {
        const dx = delta[2 * i], dy = delta[2 * i + 1];
        const nx = pr[2 * i] + t.scale * (dx * t.r00 + dy * t.r01), ny = pr[2 * i + 1] + t.scale * (dx * t.r10 + dy * t.r11);
        cur[2 * i] = nx * xs + xc; cur[2 * i + 1] = ny * ys + yc;
      }
    }
    const P = []; for (let i = 0; i < L; i++) P.push([cur[2 * i] + minX, cur[2 * i + 1] + minY]);
    return P;
  }
  // the face boxes averaged over: small shifts and size changes around the found box, so the reading doesn't hinge on one exact box
  function jitter(box) {
    const [x, y, w, h] = box, out = [];
    for (const fx of [-0.02, 0, 0.02]) for (const fy of [-0.02, 0, 0.02]) for (const fs of [-0.03, 0, 0.03]) {
      const s = w * (1 + fs); out.push([Math.round(x + w / 2 - s / 2 + fx * w), Math.round(y + h / 2 - s / 2 + fy * w), Math.round(s), Math.round(s)]);
    }
    return out;
  }
  function fitAveraged(g, W, H, box) {
    const all = jitter(box).map((b) => fit(g, W, H, b));
    return all[0].map((_, i) => [all.reduce((a, P) => a + P[i][0], 0) / all.length, all.reduce((a, P) => a + P[i][1], 0) / all.length]);
  }
  G.LBF = { load, gray, fit, fitAveraged, jitter, mean: () => M && M.mean };
})(self);
