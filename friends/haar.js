// The desktop face finder, ported to run in the browser: OpenCV's Haar cascade detector (haarcascade_frontalface_default.xml,
// the same face finder the original Caleb Style setup used), re-implemented from OpenCV's cascadedetect.cpp, including its
// bit-exact image shrinking, variance check, float math and box grouping, so it finds the same face box.
(function (G) {
  "use strict";
  const f32 = Math.fround;
  const cvRound = (v) => { const r = Math.round(v); return (Math.abs(v % 1) === 0.5 && r % 2 !== 0) ? r - 1 : r; };   // round half to even, like cvRound
  let C = null;
  async function load(url) {
    if (C) return C;
    const j = await (await fetch(url)).json();
    for (const s of j.stages) s.t = f32(f32(s.t) - f32(1e-5));   // stage threshold minus THRESHOLD_EPS, in float
    C = j; return C;
  }
  // OpenCV's INTER_LINEAR_EXACT resize for one channel 8-bit (8.8 fixed-point coefficients, round half to even)
  function axis(inv, srcN, dstN) {
    const scale = 1 / inv, off = new Int32Array(dstN), c0 = new Int32Array(dstN), c1 = new Int32Array(dstN);
    let minO = 0, maxO = dstN;
    for (let v = 0; v < dstN; v++) {
      const fv = scale * (v + 0.5) - 0.5, iv = Math.floor(fv);
      if (iv >= 0 && srcN > 1) {
        if (iv < srcN - 1) { off[v] = iv; const c = cvRound((fv - iv) * 256); c1[v] = c; c0[v] = 256 - c; }
        else { off[v] = srcN - 1; maxO = Math.min(maxO, v); }
      } else minO = Math.max(minO, v + 1);
    }
    return { off, c0, c1, minO, maxO };
  }
  function resize(src, sw, sh, dw, dh) {
    const X = axis(dw / sw, sw, dw), Y = axis(dh / sh, sh, dh), out = new Uint8Array(dw * dh);
    const hrow = (r) => {   // horizontal pass for source row r, in 8.8 fixed point
      const h = new Int32Array(dw), base = r * sw;
      for (let x = 0; x < dw; x++) {
        if (x < X.minO) h[x] = src[base] * 256;
        else if (x >= X.maxO) h[x] = src[base + sw - 1] * 256;
        else { const o = base + X.off[x]; h[x] = src[o] * X.c0[x] + src[o + 1] * X.c1[x]; }
      }
      return h;
    };
    const cache = new Map(), row = (r) => { let h = cache.get(r); if (!h) { h = hrow(r); cache.set(r, h); if (cache.size > 4) cache.delete(cache.keys().next().value); } return h; };
    for (let y = 0; y < dh; y++) {
      const o = y * dw;
      if (y < Y.minO || y >= Y.maxO) { const h = row(y < Y.minO ? 0 : sh - 1); for (let x = 0; x < dw; x++) out[o + x] = Math.min(255, (h[x] + 128) >> 8); continue; }
      const a = row(Y.off[y]), b = row(Y.off[y] + 1), cy0 = Y.c0[y], cy1 = Y.c1[y];
      for (let x = 0; x < dw; x++) out[o + x] = Math.min(255, Math.floor((a[x] * cy0 + b[x] * cy1 + 32768) / 65536));
    }
    return out;
  }
  function detect(gray, W, H, opts) {
    const scaleFactor = opts.scaleFactor || 1.1, minNeighbors = opts.minNeighbors ?? 3, minSize = opts.minSize || [0, 0];
    const ow = C.w, oh = C.h, all = [], scales = [];
    for (let factor = 1; ; factor *= scaleFactor) { if (cvRound(ow * factor) > W || cvRound(oh * factor) > H) break; all.push(f32(factor)); }
    for (const s of all) { const ww = cvRound(f32(ow * s)), wh = cvRound(f32(oh * s)); if (ww > W || wh > H) break; if (ww < minSize[0] || wh < minSize[1]) continue; scales.push(s); }
    const rects = [], feats = C.features, stages = C.stages;
    for (const sc of scales) {
      const sw = cvRound(f32(W / sc)), sh = cvRound(f32(H / sc)), ystep = sc >= 2 ? 1 : 2;
      const img = resize(gray, W, H, sw, sh), IW = sw + 1;
      const sum = new Float64Array(IW * (sh + 1)), sq = new Float64Array(IW * (sh + 1));
      for (let y = 0; y < sh; y++) { let rs = 0, rq = 0; for (let x = 0; x < sw; x++) { const v = img[y * sw + x]; rs += v; rq += v * v; sum[(y + 1) * IW + x + 1] = sum[y * IW + x + 1] + rs; sq[(y + 1) * IW + x + 1] = sq[y * IW + x + 1] + rq; } }
      const rsum = (A, x, y, w, h) => A[y * IW + x] - A[y * IW + x + w] - A[(y + h) * IW + x] + A[(y + h) * IW + x + w];
      const szwW = Math.max(sw + 1 - ow, 0), szwH = Math.max(sh + 1 - oh, 0), winW = cvRound(f32(ow * sc)), winH = cvRound(f32(oh * sc));
      for (let y = 0; y < szwH; y += ystep) for (let x = 0; x < szwW; x += ystep) {
        let result;
        if (x + ow >= sw + 1 || y + oh >= sh + 1) result = -1;
        else {
          const vs = rsum(sum, x + 1, y + 1, ow - 2, oh - 2), vq = rsum(sq, x + 1, y + 1, ow - 2, oh - 2), area = (ow - 2) * (oh - 2);
          let nf = area * vq - vs * vs, vnf, ok;
          if (nf > 0) { nf = Math.sqrt(nf); vnf = f32(1 / nf); ok = area * vnf < 0.1; } else { vnf = 1; ok = false; }
          if (!ok) result = -1;
          else {
            result = 1;
            for (let si = 0; si < stages.length; si++) {
              const st = stages[si]; let tmp = 0;
              for (const [fi, thr, left, right] of st.s) {
                const R = feats[fi];
                let ret = f32(f32(R[0][4] * rsum(sum, x + R[0][0], y + R[0][1], R[0][2], R[0][3])) + f32(R[1][4] * rsum(sum, x + R[1][0], y + R[1][1], R[1][2], R[1][3])));
                if (R[2] && R[2][4] !== 0) ret = f32(ret + f32(R[2][4] * rsum(sum, x + R[2][0], y + R[2][1], R[2][2], R[2][3])));
                const value = f32(ret * vnf);
                tmp += value < thr ? left : right;
              }
              if (tmp < st.t) { result = -si; break; }
            }
          }
        }
        if (result > 0) rects.push([cvRound(f32(x * sc)), cvRound(f32(y * sc)), winW, winH]);
        if (result === 0) x += ystep;
      }
    }
    return group(rects, minNeighbors, 0.2);
  }
  // OpenCV's groupRectangles: cluster similar boxes, average each cluster, keep clusters with enough members
  function group(list, thr, eps) {
    if (thr <= 0 || !list.length) return list;
    const n = list.length, parent = list.map((_, i) => i), find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    const similar = (a, b) => { const d = eps * (Math.min(a[2], b[2]) + Math.min(a[3], b[3])) * 0.5;
      return Math.abs(a[0] - b[0]) <= d && Math.abs(a[1] - b[1]) <= d && Math.abs(a[0] + a[2] - b[0] - b[2]) <= d && Math.abs(a[1] + a[3] - b[1] - b[3]) <= d; };
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (similar(list[i], list[j])) { const a = find(i), b = find(j); if (a !== b) parent[a] = b; }
    const cls = new Map(); list.forEach((r, i) => { const c = find(i); if (!cls.has(c)) cls.set(c, { s: [0, 0, 0, 0], n: 0 }); const o = cls.get(c); for (let k = 0; k < 4; k++) o.s[k] += r[k]; o.n++; });
    const R = [...cls.values()].map((o) => { const s = f32(1 / o.n); return { r: o.s.map((v) => cvRound(f32(v * s))), n: o.n }; });
    const out = [];
    for (let i = 0; i < R.length; i++) {
      const r1 = R[i].r, n1 = R[i].n; if (n1 <= thr) continue;
      let keep = true;
      for (let j = 0; j < R.length; j++) {
        const n2 = R[j].n; if (j === i || n2 <= thr) continue;
        const r2 = R[j].r, dx = cvRound(r2[2] * eps), dy = cvRound(r2[3] * eps);
        if (r1[0] >= r2[0] - dx && r1[1] >= r2[1] - dy && r1[0] + r1[2] <= r2[0] + r2[2] + dx && r1[1] + r1[3] <= r2[1] + r2[3] + dy && (n2 > Math.max(3, n1) || n1 < 3)) { keep = false; break; }
      }
      if (keep) out.push(r1);
    }
    return out;
  }
  G.HAAR = { load, detect, resize };
})(self);
