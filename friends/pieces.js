// Pieces: finds the separate pieces of clothing on a model (top, bottoms, shoes) so one piece can be scored on its own,
// the same way a plain product photo of it would be, and scores whole outfits piece by piece.
// Runs in the scorer worker. Needs OpenCV (cv), CalebStyleScorer and HAAR.
(function (G) {
  "use strict";
  const S = () => G.CalebStyleScorer;
  const SEG = 360;                         // working size for finding pieces
  let last = null;                         // the most recent photo's pieces, so scoring one doesn't redo the search

  // Lab distance on OpenCV 8-bit Lab, with lightness scaled back to 0-100
  const dLab = (a, b) => Math.hypot((a[0] - b[0]) * 100 / 255, a[1] - b[1], a[2] - b[2]);

  // the person (or item) against its background: plain light backgrounds exactly, busier ones with GrabCut
  function foreground(cv, im) {
    const H = im.rows, W = im.cols, fg = new Uint8Array(W * H);
    const om = S().objectMask(cv, im);
    if (om.mask) {
      const r = om.rect, x0 = Math.round(r.x * W), y0 = Math.round(r.y * H), cw = om.crop.cols, ch = om.crop.rows;
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (om.mask[y * cw + x]) fg[(y0 + y) * W + x0 + x] = 1;
      // background showing inside the silhouette (between arms and body, between legs) and the floor shadow aren't the person.
      // Only pixels that match the background's own color are taken out, so a white tee stays.
      const lab = new cv.Mat(); cv.cvtColor(im, lab, cv.COLOR_BGR2Lab); const d = lab.data, P = (i) => [d[i * 3], d[i * 3 + 1], d[i * 3 + 2]];
      const edge = []; for (let x = 0; x < W; x += 2) edge.push(P(x), P((H - 1) * W + x)); for (let y = 0; y < H; y += 2) edge.push(P(y * W), P(y * W + W - 1));
      const bg = [0, 1, 2].map((k) => { const v = edge.map((e) => e[k]).sort((a, b) => a - b); return v[v.length >> 1]; });
      let yb = 0; for (let i = 0; i < W * H; i++) if (fg[i]) yb = Math.floor(i / W);
      const shadowFrom = y0 + (yb - y0) * .86;
      for (let i = 0; i < W * H; i++) {
        if (!fg[i]) continue;
        const p = P(i), da = p[1] - bg[1], db = p[2] - bg[2], dL = (bg[0] - p[0]) * 100 / 255;
        if (Math.hypot(dL, da, db) < 5) fg[i] = 0;
        else if (Math.floor(i / W) > shadowFrom && Math.hypot(da, db) < 4 && dL > 0 && dL < 30) fg[i] = 0;   // floor shadow: the background, only darker
      }
      lab.delete(); om.crop.delete();
      return { fg, plain: true };
    }
    om.crop.delete();
    const mask = new cv.Mat(), bgd = new cv.Mat(), fgd = new cv.Mat(), rgb = new cv.Mat(); cv.cvtColor(im, rgb, cv.COLOR_BGR2RGB);
    cv.grabCut(rgb, mask, new cv.Rect(Math.round(W * .04), Math.round(H * .02), Math.round(W * .92), Math.round(H * .96)), bgd, fgd, 4, cv.GC_INIT_WITH_RECT);
    rgb.delete(); bgd.delete(); fgd.delete();
    for (let i = 0; i < W * H; i++) fg[i] = (mask.data[i] === 1 || mask.data[i] === 3) ? 1 : 0;
    mask.delete();
    return { fg, plain: false };
  }

  // faces: the backup finder's boxes (0-1 of the photo), used when Haar finds none
  function face(cv, im, faces) {
    const fb = () => {
      if (!faces || !faces.length) return null;
      // the backup box runs from the brows to the chin; shaped like a Haar box (which starts higher, on the forehead) so the chin and skin spots line up
      const [x, y, w, h] = faces[0], W = im.cols, H = im.rows;
      return [Math.round((x - .05 * w) * W), Math.round((y - .12 * h) * H), Math.round(1.1 * w * W), Math.round(h * H)];
    };
    if (!G.HAAR) return fb();
    const g = new cv.Mat(); cv.cvtColor(im, g, cv.COLOR_BGR2GRAY);
    let found = [];
    try { found = G.HAAR.detect(new Uint8Array(g.data), g.cols, g.rows, { scaleFactor: 1.1, minNeighbors: 5, minSize: [Math.max(20, Math.round(g.cols / 16)), Math.max(20, Math.round(g.cols / 16))] }); } catch (e) { found = []; }
    g.delete();
    if (!found.length) return fb();
    return found.reduce((a, b) => (b[2] * b[3] > a[2] * a[3] ? b : a));
  }

  // connected areas of a 0/1 mask: label image plus each area's size and bounds
  function blobs(cv, m, W, H) {
    const a = new cv.Mat(H, W, cv.CV_8UC1); a.data.set(m);
    const lab = new cv.Mat(), st = new cv.Mat(), ce = new cv.Mat();
    const n = cv.connectedComponentsWithStats(a, lab, st, ce, 8, cv.CV_32S);
    const L = new Int32Array(lab.data32S), out = [];
    for (let i = 1; i < n; i++) out.push({ i, x: st.intAt(i, 0), y: st.intAt(i, 1), w: st.intAt(i, 2), h: st.intAt(i, 3), n: st.intAt(i, 4) });
    a.delete(); lab.delete(); st.delete(); ce.delete();
    return { L, list: out };
  }

  // Split the clothing into bands down the body where the color changes (best split by least color spread, a small cost per band).
  function bands(rows, minH) {
    const n = rows.length; if (!n) return [];
    const pre = (f) => { const p = new Float64Array(n + 1); for (let i = 0; i < n; i++) p[i + 1] = p[i] + f(rows[i]); return p; };
    const w = pre((r) => r.c), sL = pre((r) => r.c * r.m[0]), sA = pre((r) => r.c * r.m[1]), sB = pre((r) => r.c * r.m[2]);
    const sQ = pre((r) => r.c * (r.m[0] * r.m[0] + r.m[1] * r.m[1] + r.m[2] * r.m[2]));
    const cost = (i, j) => { const c = w[j] - w[i]; if (c <= 0) return 0; const l = sL[j] - sL[i], a = sA[j] - sA[i], b = sB[j] - sB[i]; return (sQ[j] - sQ[i]) - (l * l + a * a + b * b) / c; };
    const total = w[n], lam = Math.max(1, cost(0, n)) * 0.008 + total * 4;   // a new band has to explain real color change
    const best = new Float64Array(n + 1).fill(Infinity), from = new Int32Array(n + 1); best[0] = 0;
    for (let j = 1; j <= n; j++) for (let i = 0; i < j; i++) {
      if (j - i < minH && !(i === 0 && j === n)) continue;
      const v = best[i] + cost(i, j) + lam; if (v < best[j]) { best[j] = v; from[j] = i; }
    }
    if (!isFinite(best[n])) return [[0, n]];
    const cuts = []; for (let j = n; j > 0; j = from[j]) cuts.unshift([from[j], j]);
    return cuts;
  }

  // blur the clothing's color using clothing pixels only, so edges don't pick up the background
  function clothBlur(ld, m, W, H, r) {
    const N = W * H, acc = new Float32Array(N * 4), tmp = new Float32Array(N * 4), out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) if (m[i]) { acc[i * 4] = ld[i * 3]; acc[i * 4 + 1] = ld[i * 3 + 1]; acc[i * 4 + 2] = ld[i * 3 + 2]; acc[i * 4 + 3] = 1; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; for (let k = 0; k < 4; k++) { let s = 0; for (let d = Math.max(0, x - r); d <= Math.min(W - 1, x + r); d++) s += acc[(y * W + d) * 4 + k]; tmp[o + k] = s; } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; const s = [0, 0, 0, 0]; for (let d = Math.max(0, y - r); d <= Math.min(H - 1, y + r); d++) for (let k = 0; k < 4; k++) s[k] += tmp[(d * W + x) * 4 + k]; const c = Math.max(s[3], 1e-6); out[(y * W + x) * 3] = s[0] / c; out[(y * W + x) * 3 + 1] = s[1] / c; out[(y * W + x) * 3 + 2] = s[2] / c; }
    return out;
  }
  // a piece's few main colors in a band of rows (a small k-means), so stripes and color-blocking keep each of their colors
  function palette(Q, m, W, lo, hi, fallback) {
    const pts = []; let step = 1, cnt = 0;
    for (let y = lo; y < hi; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) cnt++;
    step = Math.max(1, Math.floor(cnt / 1500)); let k = 0;
    for (let y = lo; y < hi; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (m[i] && (k++ % step === 0)) pts.push(Q(i)); }
    if (pts.length < 30) return [fallback];
    pts.sort((a, b) => a[0] - b[0]);
    let C = [.15, .5, .85].map((f) => pts[Math.floor(f * (pts.length - 1))].slice());
    for (let it = 0; it < 8; it++) {
      const s = C.map(() => [0, 0, 0, 0]);
      for (const p of pts) { let bi = 0, bd = 1e9; C.forEach((c, j) => { const d = dLab(p, c); if (d < bd) { bd = d; bi = j; } }); s[bi][0] += p[0]; s[bi][1] += p[1]; s[bi][2] += p[2]; s[bi][3]++; }
      C = C.map((c, j) => (s[j][3] ? [s[j][0] / s[j][3], s[j][1] / s[j][3], s[j][2] / s[j][3]] : c));
      if (it === 7) C = C.filter((_, j) => s[j][3] >= .08 * pts.length);   // drop colors that are only a stray detail
    }
    return C.length ? C : [fallback];
  }
  function meanOf(rows, a, b) { let c = 0; const m = [0, 0, 0]; for (let i = a; i < b; i++) { c += rows[i].c; for (let k = 0; k < 3; k++) m[k] += rows[i].c * rows[i].m[k]; } return c ? m.map((v) => v / c) : m; }

  function find(cv, rgba, w, h, opts) {
    const im = S().loadBGR(cv, rgba, w, h, SEG), W = im.cols, H = im.rows, N = W * H;
    try {
      const { fg, plain } = foreground(cv, im);
      let fgN = 0; for (let i = 0; i < N; i++) fgN += fg[i];
      if (fgN < .03 * N) return { person: false };
      const lab = new cv.Mat(); cv.cvtColor(im, lab, cv.COLOR_BGR2Lab); const ld = lab.data;
      const ycc = new cv.Mat(); cv.cvtColor(im, ycc, cv.COLOR_BGR2YCrCb); const yd = ycc.data;
      const px = (i) => [ld[i * 3], ld[i * 3 + 1], ld[i * 3 + 2]];
      // skin: matched to the face when there is one, otherwise the usual skin-tone range, kept to smaller areas (hands, neck, a cut-off face)
      const F = face(cv, im, opts && opts.faces), skin = new Uint8Array(N);
      let ref = null;
      if (F) {
        const [fx, fy, fw, fh] = F, ss = [];
        for (let y = Math.round(fy + .5 * fh); y < fy + .8 * fh; y++) for (let x = Math.round(fx + .25 * fw); x < fx + .75 * fw; x++) ss.push(px(y * W + x));
        ss.sort((a, b) => a[0] - b[0]); const mid = ss.slice(Math.floor(ss.length * .2), Math.ceil(ss.length * .8));
        ref = [0, 1, 2].map((k) => mid.reduce((t, v) => t + v[k], 0) / Math.max(1, mid.length));
      }
      for (let i = 0; i < N; i++) {
        if (!fg[i]) continue;
        const Y = yd[i * 3], Cr = yd[i * 3 + 1], Cb = yd[i * 3 + 2];
        const tone = Y > 45 && Cr >= 133 && Cr <= 178 && Cb >= 80 && Cb <= 128;
        skin[i] = ref ? (tone && dLab(px(i), ref) < 26 ? 1 : 0) : (tone ? 1 : 0);
      }
      const sb = blobs(cv, skin, W, H), keepSkin = new Set();
      let fy0 = H, fy1 = 0; for (let i = 0; i < N; i++) if (fg[i]) { const y = (i - i % W) / W; if (y < fy0) fy0 = y; if (y > fy1) fy1 = y; }
      const fh = Math.max(1, fy1 - fy0);
      // the shoulders, from the outline: the head is a narrow part at the top, and the outline widens sharply at the shoulders
      let shoulders = -1;
      if (!F) {
        const wr = new Int32Array(H); let maxW = 0;
        for (let y = fy0; y <= fy1; y++) { let c = 0; for (let x = 0; x < W; x++) c += fg[y * W + x]; wr[y] = c; maxW = Math.max(maxW, c); }
        const head = Array.from(wr.slice(fy0, fy0 + Math.max(3, Math.round(.06 * fh)))).sort((a, b) => a - b), hw = head[head.length >> 1];
        if (hw > 0 && hw < .45 * maxW) for (let y = fy0 + Math.round(.05 * fh); y < fy0 + .35 * fh; y++) if (wr[y] >= 2 * hw) { shoulders = y; break; }
      }
      for (const b of sb.list) {
        if (b.n < .0015 * fgN || b.n > .14 * fgN) continue;               // big tan areas are khakis or a camel coat, not skin
        if (b.y > fy0 + .85 * fh && !F) continue;                         // tan at the very bottom is brown shoes, not feet
        if (shoulders >= 0 && b.y > shoulders && b.n > .045 * fgN) continue;   // below the shoulders, skin is hands; bigger tan patches are brown leather or suede
        keepSkin.add(b.i);
      }
      let skinN = 0; for (let i = 0; i < N; i++) { skin[i] = skin[i] && keepSkin.has(sb.L[i]) ? 1 : 0; skinN += skin[i]; }
      // with no face, it's only a person when the shape is body-like (taller than wide). A hat, a pair of shoes or a bag on a plain
      // background is wider than tall, and cream canvas or tan suede can pass for skin, so those go to the single-item box instead.
      let bx0 = W, bx1 = 0; for (let i = 0; i < N; i++) if (fg[i]) { const x = i % W; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; }
      const bodyLike = fh / Math.max(1, bx1 - bx0) >= 1.35;
      // a clearly standing figure (much taller than wide) needs less visible skin: sunglasses hide the face from the face finder,
      // and deeper skin next to a brown leather jacket can read as one big area that gets set aside
      const standing = fh / Math.max(1, bx1 - bx0) >= 1.8;
      const person = !!F || (skinN > .015 * fgN && bodyLike) || (skinN > .005 * fgN && standing);
      if (!person) { lab.delete(); ycc.delete(); return { person: false, bodyLike }; }
      // clothing = the person minus skin, minus the head (hats and hair aren't the piece you're scoring)
      // no face found (turned to the side, or cut off): a skin area up top is the face and neck, so everything above it is head (hats, hair)
      let chin = F ? Math.min(H, Math.round(F[1] + F[3] * 1.12)) : 0;
      if (!F) for (const b of sb.list) if (keepSkin.has(b.i) && b.y < fy0 + .15 * fh && b.y + b.h < fy0 + .3 * fh) chin = Math.max(chin, b.y + b.h);
      if (!F && shoulders >= 0) chin = Math.max(chin, shoulders - Math.round(.02 * fh));
      const cloth = new Uint8Array(N);
      for (let y = chin; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; cloth[i] = fg[i] && !skin[i] ? 1 : 0; }
      { const m = new cv.Mat(H, W, cv.CV_8UC1); m.data.set(cloth); const k = cv.Mat.ones(3, 3, cv.CV_8U); cv.morphologyEx(m, m, cv.MORPH_OPEN, k); k.delete(); cloth.set(m.data); m.delete(); }
      // rows down the body: how much clothing, its average color, and whether it splits into two legs.
      // Two legs are two runs of about the same width; arms beside a torso are thin runs next to one wide one, so they don't count.
      const rows = [], ys = [];
      let maxC = 0; for (let y = 0; y < H; y++) { let c = 0; for (let x = 0; x < W; x++) c += cloth[y * W + x]; maxC = Math.max(maxC, c); }
      for (let y = 0; y < H; y++) {
        let c = 0, gap = 99; const m = [0, 0, 0], lens = [];
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          if (cloth[i]) { c++; m[0] += ld[i * 3]; m[1] += ld[i * 3 + 1]; m[2] += ld[i * 3 + 2]; if (gap >= 2 || !lens.length) lens.push(0); lens[lens.length - 1]++; gap = 0; }
          else gap++;
        }
        lens.sort((a, b) => b - a);
        const runs = lens.length >= 2 && lens[1] >= .3 * (lens[0] + lens[1]) ? 2 : 1;
        if (c >= Math.max(3, .06 * maxC)) { rows.push({ y, c, m: m.map((v) => v / c), runs }); ys.push(y); }
      }
      const ld0 = new Uint8Array(ld); lab.delete(); ycc.delete();
      if (rows.length < 8) return { person: false };
      // smooth each row's color with its neighbors, so a stripe or a shadow doesn't read as a new piece
      const sm = rows.map((r, i) => { const a = Math.max(0, i - 3), b = Math.min(rows.length, i + 4); return { c: r.c, m: meanOf(rows, a, b), runs: r.runs, y: r.y }; });
      let segs = bands(sm, Math.max(4, Math.round(rows.length * .035)));
      // a gap down the body (a bare midriff, a belt of skin) also ends a band
      const cut = []; for (const [a, b] of segs) { let s = a; for (let i = a + 1; i < b; i++) if (sm[i].y - sm[i - 1].y > Math.max(3, H * .02)) { cut.push([s, i]); s = i; } cut.push([s, b]); }
      segs = cut.filter(([a, b]) => b - a >= 3);
      // merge neighbors that are really the same color
      for (let i = 1; i < segs.length; i++) if (dLab(meanOf(sm, ...segs[i - 1]), meanOf(sm, ...segs[i])) < 9) { segs[i - 1] = [segs[i - 1][0], segs[i][1]]; segs.splice(i--, 1); }
      // name each band: legs (two runs of clothing side by side) are bottoms; a short band at the very bottom is shoes; the rest is the top
      const yTop = sm[0].y, yBot = sm[sm.length - 1].y, span = Math.max(1, yBot - yTop);
      const info = segs.map(([a, b]) => {
        const y0 = sm[a].y, y1 = sm[b - 1].y + 1, lower = sm.slice(a + Math.floor((b - a) / 2), b);
        const legs = lower.filter((r) => r.runs >= 2).length / Math.max(1, lower.length);
        let wsum = 0; for (let i = a; i < b; i++) wsum += sm[i].c;
        return { a, b, y0, y1, legs, wide: wsum / (b - a), color: meanOf(sm, a, b) };
      });
      const last_ = info[info.length - 1];
      info.forEach((s) => (s.label = null));
      if (info.length > 1 && last_.y1 >= yBot - 1 && (last_.y1 - last_.y0) < .16 * span && (last_.y1 - last_.y0) < 0.9 * last_.wide) last_.label = "Shoes";
      // bottoms: the first band from the top that has legs, and everything under it that isn't shoes
      // the first band is the top, unless it's already legs with no face above it (a photo of just the pants);
      // a later band is bottoms when it has legs, or it's a clear color change to something narrower than the top (no sleeves)
      let firstLegs = -1;
      // Same-color top and pants (a matching sweatsuit) read as one band. Find where the legs split apart (the crotch), then the
      // top's hem just above it: the row where the fabric's lightness jumps most (the hem's fold and shadow), since the color doesn't change.
      const rowAt = (y) => { let lo = 0, hi = sm.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sm[m].y < y) lo = m + 1; else hi = m; } return lo; };
      const crotchIn = (s) => {
        const k = Math.max(4, Math.round(.05 * (s.b - s.a)));
        for (let i = s.a; i + k <= s.b; i++) {
          if (sm[i].y < yTop + .25 * span || rows[i].runs < 2) continue;
          let n = 0; for (let j = i; j < i + k; j++) n += rows[j].runs >= 2; if (n >= .7 * k) return i;
        }
        return -1;
      };
      const hemAbove = (c) => {
        const lo = Math.max(yTop + 2, sm[c].y - Math.round(.24 * span)), hi = sm[c].y - Math.round(.02 * span), e = [];
        for (let y = lo; y < hi; y++) {
          let t = 0, n = 0;
          for (let x = 0; x < W; x++) { const a = (y - 2) * W + x, b = (y + 2) * W + x; if (cloth[a] && cloth[b]) { t += Math.abs(ld0[a * 3] - ld0[b * 3]); n++; } }
          e.push({ y, v: n > 4 ? t / n : 0 });
        }
        if (e.length < 5) return null;
        const sv = e.map((r, i) => ({ y: r.y, v: (e[Math.max(0, i - 1)].v + r.v + e[Math.min(e.length - 1, i + 1)].v) / 3 }));
        const best = sv.reduce((a, b) => (b.v > a.v ? b : a)), med = sv.map((r) => r.v).sort((a, b) => a - b)[sv.length >> 1];
        return best.v > 1.6 * med + 1 ? best.y : null;   // a clear hem line; otherwise no guess
      };
      const splitAt = (k, y) => {   // cut band k in two at row y: the top above, legs below
        const s = info[k], at = rowAt(y);
        if (at <= s.a + 3 || at >= s.b - 3) return false;
        info.splice(k, 1, { ...s, b: at, y1: sm[at].y, legs: 0 }, { ...s, a: at, y0: sm[at].y, legs: 1 });
        return true;
      };
      if (!F && info[0].legs > .45) {
        // legs at the top with no face: just a pair of pants, unless there's a body above the legs (head, shoulders, a long torso)
        const c = crotchIn(info[0]);
        // (a skin area up top can be hands at the waistband, so it doesn't count; on pants alone the legs split within the top third)
        const torso = c >= 0 && (shoulders >= 0 || sm[c].y > info[0].y0 + .45 * span);
        if (torso) {
          const hy = hemAbove(c), y = hy != null ? hy : sm[c].y - Math.round(.1 * span);
          if (y - info[0].y0 > .2 * span && splitAt(0, y)) firstLegs = 1;   // the top has to be a real piece, not a waistband
        }
        if (firstLegs < 0) firstLegs = 0;
      }
      else for (let i = 1; i < info.length; i++) {
        const s = info[i]; if (s.label) break;
        const lowEnough = s.y0 + (s.y1 - s.y0) / 2 > yTop + .35 * span && (s.y1 - s.y0) > .08 * span;   // a collar or a hand at the top isn't legs
        const longToFeet = s.y1 > yTop + .85 * span && (s.y1 - s.y0) > .3 * span && dLab(s.color, info[i - 1].color) > 12;   // wide-leg pants with no gap between the legs
        if ((s.legs > .3 && lowEnough) || longToFeet || (s.wide < .92 * info[0].wide && s.y0 > yTop + .25 * span && dLab(s.color, info[i - 1].color) > 15)) { firstLegs = i; break; }
      }
      if (firstLegs < 0 && F) {   // matching top and pants: split at the top's hem above the legs, else about 3 face-heights below the chin
        const k0 = info.findIndex((s) => !s.label && s.y0 < chin + F[3] * 3.0 && s.y1 > chin + F[3] * 4.0), c = k0 >= 0 ? crotchIn(info[k0]) : -1, hy = c >= 0 ? hemAbove(c) : null;
        if (hy != null && Math.abs(hy - (chin + F[3] * 3.0)) < 1.3 * F[3] && splitAt(k0, hy)) firstLegs = k0 + 1;
      }
      if (firstLegs < 0 && F) {
        const waist = chin + F[3] * 3.0;
        const k = info.findIndex((s) => !s.label && s.y0 < waist && s.y1 > waist + F[3]);
        if (k >= 0 && info[k].y1 - waist > F[3]) {
          const s = info[k], at = sm.findIndex((r) => r.y >= waist);
          if (at > s.a + 3 && at < s.b - 3) { info.splice(k, 1, { ...s, b: at, y1: sm[at].y }, { ...s, a: at, y0: sm[at].y, legs: 1 }); firstLegs = k + 1; }
        }
      }
      // the band where the legs start can still hold a same-color top above them (only a collar or neckline read as its own band):
      // a long stretch of it above the crotch is torso, so cut it at the top's hem too. Pants alone rise only a little above the crotch.
      if (firstLegs >= 1 && !info[firstLegs].label) {
        const s = info[firstLegs], c = crotchIn(s);
        if (c >= 0 && sm[c].y - s.y0 > .25 * span) {
          const hy = hemAbove(c), y = hy != null ? hy : sm[c].y - Math.round(.1 * span);
          if (y - s.y0 > .1 * span && splitAt(firstLegs, y)) firstLegs++;
        }
      }
      info.forEach((s, i) => { if (s.label) return; s.label = firstLegs >= 0 && i >= firstLegs ? "Bottoms" : "Top"; });
      // join neighbors with the same name
      const joined = [];
      for (const s of info) { const p = joined[joined.length - 1]; if (p && p.label === s.label) { p.b = s.b; p.y1 = s.y1; } else joined.push({ ...s }); }
      // where two pieces meet, rows aren't enough (a sleeve hangs past the jacket's hem, a shirt tail over the waistband):
      // near each seam, every pixel goes to whichever piece's colors it's closest to (each piece keeps its 3 main colors, so a navy stripe
      // stays with a striped shirt even next to dark pants), on a slightly blurred copy so busy prints read as their main colors
      const owner = new Int8Array(N).fill(-1);
      joined.forEach((s, k) => { for (let y = s.y0; y < s.y1; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (cloth[i]) owner[i] = k; } });
      if (joined.length > 1) {
        const bd = clothBlur(ld0, cloth, W, H, 6), Q = (i) => [bd[i * 3], bd[i * 3 + 1], bd[i * 3 + 2]], z = Math.round(.15 * span);
        for (let k = 0; k + 1 < joined.length; k++) {
          const A = joined[k], B = joined[k + 1], seam = B.y0, mean = (s, lo, hi) => { const m = [0, 0, 0]; let c = 0; for (let y = lo; y < hi; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (cloth[i]) { const q = Q(i); m[0] += q[0]; m[1] += q[1]; m[2] += q[2]; c++; } } return c ? m.map((v) => v / c) : s.color; };
          const ca = mean(A, Math.max(A.y0, seam - 3 * z), Math.max(A.y0 + 1, seam - z)), cb = mean(B, Math.min(B.y1 - 1, seam + z), Math.min(B.y1, seam + 3 * z));
          if (dLab(ca, cb) < 10) continue;
          const pa = palette(Q, cloth, W, Math.max(A.y0, seam - 3 * z), Math.max(A.y0 + 1, seam - Math.round(.04 * span)), ca);
          const pb = palette(Q, cloth, W, Math.min(B.y1 - 1, seam + z), Math.min(B.y1, seam + 3 * z), cb);
          const near = (q, pal) => Math.min(...pal.map((c) => dLab(q, c)));
          for (let y = Math.max(A.y0, seam - Math.round(.04 * span)); y < Math.min(B.y1, seam + z); y++)   // sleeves and hems hang down past the seam; bottoms barely rise above it
           for (let x = 0; x < W; x++) {
            const i = y * W + x; if (!cloth[i]) continue; const q = Q(i);
            owner[i] = near(q, pa) <= near(q, pb) ? k : k + 1;
          }
        }
      }
      // stray bits cut off from their piece (a dark patch of a print that read as the pants) go to the piece next to them
      if (joined.length > 1) for (let k = 0; k < joined.length; k++) {
        const m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = owner[i] === k ? 1 : 0;
        const bl = blobs(cv, m, W, H); if (!bl.list.length) continue;
        const big = Math.max(...bl.list.map((b) => b.n)), small = new Set(bl.list.filter((b) => b.n < .12 * big).map((b) => b.i));
        for (let i = 0; i < N; i++) if (m[i] && small.has(bl.L[i])) owner[i] = Math.floor(i / W) < joined[k].y0 + (joined[k].y1 - joined[k].y0) / 2 ? Math.max(0, k - 1) : Math.min(joined.length - 1, k + 1);
      }
      // each piece: its clothing pixels, keeping only its main areas
      const pieces = [];
      for (const [k, s] of joined.entries()) {
        const m = new Uint8Array(N); let n = 0;
        for (let i = 0; i < N; i++) if (owner[i] === k) { m[i] = 1; n++; }
        if (n < .003 * N) continue;
        const bl = blobs(cv, m, W, H), big = Math.max(...bl.list.map((b) => b.n)), keep = new Set(bl.list.filter((b) => b.n >= .12 * big).map((b) => b.i));
        let x0 = W, y0 = H, x1 = -1, y1 = -1, area = 0, cx = 0;
        for (let i = 0; i < N; i++) {
          if (!m[i]) continue;
          if (!keep.has(bl.L[i])) { m[i] = 0; continue; }
          const x = i % W, y = (i - x) / W; area++; cx += x;
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
        if (!area) continue;
        pieces.push({ label: s.label, mask: m, area, box: { x: x0 / W, y: y0 / H, w: (x1 - x0 + 1) / W, h: (y1 - y0 + 1) / H }, cx: cx / area / W });
      }
      if (!pieces.length) return { person: false };
      // best guess for "the item": the biggest piece, nudged toward the middle of the photo (product shots center the item for sale)
      let guess = 0, gv = -1;
      const lean = { Top: 1.3, Bottoms: 1, Shoes: .8 };   // with nothing else to go on, the top is the likelier thing for sale
      pieces.forEach((p, i) => { const pv = lean[p.label] * p.area * (1 - .8 * Math.abs(p.box.y + p.box.h / 2 - .5)) * (1 - .5 * Math.abs(p.cx - .5)); if (pv > gv) { gv = pv; guess = i; } });
      let ux0 = 1, uy0 = 1, ux1 = 0, uy1 = 0;
      for (const p of pieces) { ux0 = Math.min(ux0, p.box.x); uy0 = Math.min(uy0, p.box.y); ux1 = Math.max(ux1, p.box.x + p.box.w); uy1 = Math.max(uy1, p.box.y + p.box.h); }
      const id = Math.random().toString(36).slice(2);
      last = { id, W, H, pieces };
      return { person: true, id, plain, face: !!F, guess, outfit: { x: ux0, y: uy0, w: ux1 - ux0, h: uy1 - uy0 },
               pieces: pieces.map((p) => ({ label: p.label, box: p.box, share: p.area / fgN })) };
    } finally { im.delete(); }
  }

  // Score one piece: its pixels only, on white, like a product shot of just that piece.
  function scorePiece(cv, rgba, w, h, id, idx, P, opts) {
    if (!last || last.id !== id || (idx >= 0 && !last.pieces[idx])) throw new Error("find the pieces first");
    // idx -1: every piece at once, as one look (keeps the light-to-dark contrast between pieces, which no single piece has)
    const pc = idx >= 0 ? last.pieces[idx] : whole(last), b = pc.box, pad = .03;
    const x0 = Math.max(0, Math.floor((b.x - pad) * w)), y0 = Math.max(0, Math.floor((b.y - pad) * h));
    const x1 = Math.min(w, Math.ceil((b.x + b.w + pad) * w)), y1 = Math.min(h, Math.ceil((b.y + b.h + pad) * h));
    const cw = x1 - x0, ch = y1 - y0, out = new Uint8ClampedArray(cw * ch * 4), msk = new Uint8Array(cw * ch);
    const sx = last.W / w, sy = last.H / h;
    for (let y = 0; y < ch; y++) {
      const my = Math.min(last.H - 1, Math.floor((y + y0 + .5) * sy));
      for (let x = 0; x < cw; x++) {
        const mx = Math.min(last.W - 1, Math.floor((x + x0 + .5) * sx)), on = pc.mask[my * last.W + mx], o = (y * cw + x) * 4, s = ((y + y0) * w + x + x0) * 4;
        msk[y * cw + x] = on;
        if (on) { out[o] = rgba[s]; out[o + 1] = rgba[s + 1]; out[o + 2] = rgba[s + 2]; } else out[o] = out[o + 1] = out[o + 2] = 255;
        out[o + 3] = 255;
      }
    }
    // the same measuring as the main scorer, at its working size, with this piece's own outline as the mask
    const im = S().loadBGR(cv, out, cw, ch), W = im.cols, H = im.rows, mask = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) mask[y * W + x] = msk[Math.min(ch - 1, Math.floor((y + .5) * ch / H)) * cw + Math.min(cw - 1, Math.floor((x + .5) * cw / W))];
    opts = opts || {}; const bt = opts.bottoms === "auto" || opts.bottoms == null ? pc.label === "Bottoms" : !!opts.bottoms;
    const r = S().scoreMasked(cv, im, mask, P, { bottoms: bt, colors: opts.colors }); im.delete();
    return { ...r, label: pc.label, box: pc.box };
  }

  function whole(L) {
    const m = new Uint8Array(L.W * L.H); let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
    for (const p of L.pieces) { for (let i = 0; i < m.length; i++) if (p.mask[i]) m[i] = 1; x0 = Math.min(x0, p.box.x); y0 = Math.min(y0, p.box.y); x1 = Math.max(x1, p.box.x + p.box.w); y1 = Math.max(y1, p.box.y + p.box.h); }
    return { label: "Whole look", mask: m, box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
  }
  // How the pieces work together: colors that pair, light-to-dark contrast that suits your coloring, and texture that isn't fighting itself.
  function together(ps, P) {
    const col = ps.map((p) => p.color), busy = ps.map((p) => p.busy);
    const chroma = (c) => Math.hypot(c[1] - 128, c[2] - 128), hue = (c) => (Math.atan2(c[2] - 128, c[1] - 128) * 180 / Math.PI + 360) % 360;
    // pairing: neutrals go with anything; two real colors pair when close in hue or opposite, and clash in between
    let pair = 1, worst = null;
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      if (chroma(col[i]) < 12 || chroma(col[j]) < 12) continue;
      let d = Math.abs(hue(col[i]) - hue(col[j])); d = Math.min(d, 360 - d);
      const v = d <= 35 ? 1 : d >= 150 ? .9 : d <= 60 ? 1 - (d - 35) / 25 * .35 : .55 + Math.max(0, d - 100) / 50 * .35;
      if (v < pair) { pair = v; worst = [ps[i].label, ps[j].label]; }
    }
    // contrast: the gap between the lightest and darkest piece, next to the gap between your skin and hair
    const yours = Math.abs(P.coloring_lab[0][0] - P.coloring_lab[2][0]) / 255, Ls = col.map((c) => c[0] / 255);
    const outfitC = Math.max(...Ls) - Math.min(...Ls), cz = (outfitC - yours * .7) / .3, contrast = Math.exp(-cz * cz);
    // texture: one busy piece reads as a statement; two or more fight each other
    const nBusy = busy.filter((b) => b > .09).length, texture = nBusy <= 1 ? 1 : nBusy === 2 ? .55 : .35;
    const score = 100 * (.4 * pair + .35 * contrast + .25 * texture);
    return { score, pair, contrast, texture, worst, outfitC, yours, nBusy };
  }

  G.Pieces = { find, scorePiece, together };
})(self);
