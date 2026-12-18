/* GeoWizard – freehand shape recognizer.
 * Takes the strokes the player drew (arrays of {x,y} in screen pixels) and
 * works out which geometric figure they are: angles, parallel/perpendicular
 * lines, triangles (by sides and by angles) and quadrilaterals.
 * The result carries a set of "tags" (a square is also a rectangle, a rhombus
 * and a parallelogram) so that spells can be matched the mathematical way.
 */
(function (root) {
  'use strict';
  const GW = root.GW = root.GW || {};

  // Tolerances per difficulty. right: ± degrees for a right angle,
  // par: max difference in direction for parallel sides, side: relative
  // difference for "equal" sides, straightMin: angle (deg) treated as straight.
  const TOL = {
    // forgive: extra-lenient limits for triangles and quadrilaterals only. A drawing that is
    // "close enough" also counts as that shape (for a chosen spell, the practice card and
    // puzzle gates), while names and auto-picked spells still use the normal limits above.
    easy:   { right: 15, par: 15, side: 0.15, straightMin: 160, straightness: 0.13, forgive: { right: 22, par: 20, side: 0.30, quadSide: 0.24, scalene: 0.08 } },
    medium: { right: 11, par: 11, side: 0.14, straightMin: 165, straightness: 0.10, forgive: { right: 17, par: 15, side: 0.22, quadSide: 0.18, scalene: 0.09 } },
    hard:   { right: 7,  par: 8,  side: 0.09, straightMin: 170, straightness: 0.08, forgive: { right: 12, par: 11, side: 0.15, quadSide: 0.12, scalene: 0.07 } },
  };

  // Which spell-shape wins when a drawing has several tags (most specific first).
  const PRIORITY = [
    'quad_square', 'quad_rectangle', 'quad_rhombus', 'quad_parallelogram', 'quad_trapezoid',
    'quad_kite', 'tri_equilateral', 'tri_right', 'tri_isosceles', 'tri_scalene', 'tri_acute', 'tri_obtuse',
    'lines_perpendicular', 'lines_parallel', 'lines_intersecting',
    'angle_acute', 'angle_right', 'angle_obtuse', 'angle_straight',
  ];

  // ---------- small vector helpers ----------
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  function pathLen(p) { let L = 0; for (let i = 1; i < p.length; i++) L += dist(p[i - 1], p[i]); return L; }
  function segDist(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    if (l2 === 0) return dist(p, a);
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }
  function lineDist(p, a, b) { // distance to the infinite line ab
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    return Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / l;
  }
  // angle at vertex v between rays v->a and v->b, 0..180 degrees
  function angleAt(a, v, b) {
    const a1 = Math.atan2(a.y - v.y, a.x - v.x), a2 = Math.atan2(b.y - v.y, b.x - v.x);
    let d = Math.abs(a1 - a2) * 180 / Math.PI;
    if (d > 180) d = 360 - d;
    return d;
  }
  // direction of a line (undirected) 0..180
  function dirOf(a, b) { let d = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI; return ((d % 180) + 180) % 180; }
  function dirDiff(d1, d2) { const d = Math.abs(d1 - d2) % 180; return Math.min(d, 180 - d); } // 0..90
  function lineIntersect(p1, p2, p3, p4) { // infinite lines
    const d = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
    if (Math.abs(d) < 1e-9) return null;
    const t = ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) / d;
    return { x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) };
  }
  function segIntersect(a, b, c, d) { // proper or touching intersection of segments
    const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    const o1 = o(a, b, c), o2 = o(a, b, d), o3 = o(c, d, a), o4 = o(c, d, b);
    return o1 !== o2 && o3 !== o4;
  }
  function extend(a, b, f) { // lengthen segment ab by fraction f at each end
    const dx = (b.x - a.x) * f, dy = (b.y - a.y) * f;
    return [{ x: a.x - dx, y: a.y - dy }, { x: b.x + dx, y: b.y + dy }];
  }

  function resample(pts, n) {
    const L = pathLen(pts);
    const p = pts.map(q => ({ x: q.x, y: q.y }));
    if (L === 0) return p.slice(0, 1);
    const I = L / (n - 1);
    let D = 0;
    const out = [{ x: p[0].x, y: p[0].y }];
    for (let i = 1; i < p.length; i++) {
      const d = dist(p[i - 1], p[i]);
      if (d > 0 && D + d >= I) {
        const t = (I - D) / d;
        const q = { x: p[i - 1].x + t * (p[i].x - p[i - 1].x), y: p[i - 1].y + t * (p[i].y - p[i - 1].y) };
        out.push(q);
        p.splice(i, 0, q);
        D = 0;
      } else D += d;
    }
    while (out.length < n) out.push({ x: p[p.length - 1].x, y: p[p.length - 1].y });
    out[out.length - 1] = { x: pts[pts.length - 1].x, y: pts[pts.length - 1].y };
    return out;
  }

  function rdp(pts, eps) {
    if (pts.length < 3) return pts.slice();
    const a = pts[0], b = pts[pts.length - 1];
    let maxD = -1, idx = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const d = segDist(pts[i], a, b);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > eps) {
      const l = rdp(pts.slice(0, idx + 1), eps), r = rdp(pts.slice(idx), eps);
      return l.slice(0, -1).concat(r);
    }
    return [a, b];
  }

  function isStraight(pts, tol) {
    const a = pts[0], b = pts[pts.length - 1], L = dist(a, b);
    if (L < 1) return false;
    let m = 0;
    for (const p of pts) m = Math.max(m, segDist(p, a, b));
    return m / L < tol.straightness && pathLen(pts) < L * 1.25;
  }

  // ---------- polyline cleanup ----------
  // Remove interior vertices of an open polyline whose angle is almost straight.
  function pruneOpen(v, straightMin) {
    v = v.slice();
    for (;;) {
      let best = -1, bestA = straightMin;
      for (let i = 1; i < v.length - 1; i++) {
        const a = angleAt(v[i - 1], v[i], v[i + 1]);
        if (a > bestA) { bestA = a; best = i; }
      }
      if (best < 0) return v;
      v.splice(best, 1);
    }
  }
  function pruneCyclic(v, maxAngle) {
    v = v.slice();
    while (v.length > 3) {
      let best = -1, bestA = maxAngle;
      for (let i = 0; i < v.length; i++) {
        const a = angleAt(v[(i - 1 + v.length) % v.length], v[i], v[(i + 1) % v.length]);
        if (a > bestA) { bestA = a; best = i; }
      }
      if (best < 0) break;
      v.splice(best, 1);
    }
    return v;
  }
  // Merge corners that sit very close together (rounded corners, closing gap).
  function mergeCloseCyclic(v, thr) {
    v = v.slice();
    let changed = true;
    while (changed && v.length > 3) {
      changed = false;
      for (let i = 0; i < v.length; i++) {
        const j = (i + 1) % v.length;
        if (dist(v[i], v[j]) < thr) {
          // if both ends are corners, the true corner is where the neighbour sides meet
          const p = v[(i - 1 + v.length) % v.length], n = v[(j + 1) % v.length];
          let m = lineIntersect(p, v[i], v[j], n);
          if (!m || dist(m, mid(v[i], v[j])) > thr * 2) m = mid(v[i], v[j]);
          v[i] = m;
          v.splice(j, 1);
          changed = true;
          break;
        }
      }
    }
    return v;
  }
  function mergeShortOpen(v, thr) {
    v = v.slice();
    let changed = true;
    while (changed && v.length > 3) {
      changed = false;
      for (let i = 1; i < v.length - 2; i++) {
        if (dist(v[i], v[i + 1]) < thr) {
          let m = lineIntersect(v[i - 1], v[i], v[i + 1], v[i + 2]);
          if (!m || dist(m, mid(v[i], v[i + 1])) > thr * 2) m = mid(v[i], v[i + 1]);
          v.splice(i, 2, m);
          changed = true;
          break;
        }
      }
    }
    return v;
  }
  function trimHooks(v, L) {
    v = v.slice();
    if (v.length > 2 && dist(v[0], v[1]) < 0.1 * L) v.shift();
    if (v.length > 2 && dist(v[v.length - 1], v[v.length - 2]) < 0.1 * L) v.pop();
    return v;
  }

  // ---------- classification ----------
  function classifyAngle(a, tol) {
    if (a >= tol.straightMin) return 'angle_straight';
    if (Math.abs(a - 90) <= tol.right) return 'angle_right';
    return a < 90 ? 'angle_acute' : 'angle_obtuse';
  }
  const shown = (a, tol) => { // the degrees we show the player
    if (Math.abs(a - 90) <= tol.right) return 90;
    if (a >= tol.straightMin) return 180;
    return Math.max(5, Math.round(a / 5) * 5);
  };
  const eqLen = (a, b, tol) => Math.abs(a - b) / Math.max(a, b) <= tol.side;

  function analyzeTriangle(v, tol) {
    const sides = [dist(v[0], v[1]), dist(v[1], v[2]), dist(v[2], v[0])];
    const angles = [0, 1, 2].map(i => angleAt(v[(i + 2) % 3], v[i], v[(i + 1) % 3]));
    const tags = new Set(['triangle']);
    const e01 = eqLen(sides[0], sides[1], tol), e12 = eqLen(sides[1], sides[2], tol), e20 = eqLen(sides[2], sides[0], tol);
    let sideTag;
    if (e01 && e12 && e20) { sideTag = 'tri_equilateral'; tags.add('tri_equilateral'); tags.add('tri_isosceles'); }
    else if (e01 || e12 || e20) { sideTag = 'tri_isosceles'; tags.add('tri_isosceles'); }
    else { sideTag = 'tri_scalene'; tags.add('tri_scalene'); }
    let angTag;
    if (angles.some(a => Math.abs(a - 90) <= tol.right)) angTag = 'tri_right';
    else if (angles.some(a => a > 90)) angTag = 'tri_obtuse';
    else angTag = 'tri_acute';
    tags.add(angTag);
    // a triangle whose biggest angle is clearly under / over 90° is also acute / obtuse
    const big = Math.max(...angles);
    if (big < 87) tags.add('tri_acute');
    if (big > 93) tags.add('tri_obtuse');
    // equal-side marks for the drawing feedback: side i goes v[i]->v[i+1]
    const ticks = [0, 0, 0];
    if (sideTag === 'tri_equilateral') ticks.fill(1);
    else if (sideTag === 'tri_isosceles') { if (e01) { ticks[0] = ticks[1] = 1; } else if (e12) { ticks[1] = ticks[2] = 1; } else { ticks[2] = ticks[0] = 1; } }
    let shownAngles = angles.map(a => shown(a, tol));
    if (sideTag === 'tri_equilateral') shownAngles = [60, 60, 60];
    return {
      ok: true, tags, primary: sideTag, names: [sideTag, angTag],
      shape: { kind: 'poly', closed: true, pts: v, angles: shownAngles, ticks,
        rightAt: angles.map(a => Math.abs(a - 90) <= tol.right) },
    };
  }

  function analyzeQuad(v, tol) {
    // make the order consistent and check convexity
    const n = 4;
    const cross = [];
    for (let i = 0; i < n; i++) {
      const a = v[i], b = v[(i + 1) % n], c = v[(i + 2) % n];
      cross.push((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x));
    }
    const convex = cross.every(c => c > 0) || cross.every(c => c < 0);
    const sides = [0, 1, 2, 3].map(i => dist(v[i], v[(i + 1) % n]));
    const dirs = [0, 1, 2, 3].map(i => dirOf(v[i], v[(i + 1) % n]));
    const angles = [0, 1, 2, 3].map(i => angleAt(v[(i + 3) % n], v[i], v[(i + 1) % n]));
    const tags = new Set(['quad']);
    const par02 = dirDiff(dirs[0], dirs[2]) <= tol.par, par13 = dirDiff(dirs[1], dirs[3]) <= tol.par;
    const allRight = angles.every(a => Math.abs(a - 90) <= tol.right);
    const mx = Math.max(...sides), mn = Math.min(...sides);
    const allEq = (mx - mn) / mx <= tol.side * 1.15;
    let primary = 'quad_other';
    if (convex) {
      const rect = allRight;
      const rhombus = allEq && (par02 && par13 || allRight || dirDiff(dirs[0], dirs[2]) <= tol.par * 1.6 && dirDiff(dirs[1], dirs[3]) <= tol.par * 1.6);
      const para = (par02 && par13) || rect || rhombus;
      if (rect && rhombus) tags.add('quad_square');
      if (rect) tags.add('quad_rectangle');
      if (rhombus) tags.add('quad_rhombus');
      if (para) tags.add('quad_parallelogram');
      if (!para && (par02 || par13)) tags.add('quad_trapezoid');
      const kite = !rhombus && ((eqLen(sides[0], sides[1], tol) && eqLen(sides[2], sides[3], tol)) ||
                                (eqLen(sides[1], sides[2], tol) && eqLen(sides[3], sides[0], tol)));
      if (kite) tags.add('quad_kite');
      primary = ['quad_square', 'quad_rectangle', 'quad_rhombus', 'quad_parallelogram', 'quad_trapezoid', 'quad_kite']
        .find(t => tags.has(t)) || 'quad_other';
    }
    // feedback decorations
    const ticks = [0, 0, 0, 0];
    if (tags.has('quad_rhombus')) ticks.fill(1);
    else if (tags.has('quad_parallelogram')) { ticks[0] = ticks[2] = 1; ticks[1] = ticks[3] = 2; }
    const arrows = [0, 0, 0, 0];
    if (tags.has('quad_parallelogram')) { arrows[0] = arrows[2] = 1; arrows[1] = arrows[3] = 2; }
    else if (tags.has('quad_trapezoid')) { if (par02) arrows[0] = arrows[2] = 1; else arrows[1] = arrows[3] = 1; }
    return {
      ok: true, tags, primary, names: [primary],
      shape: { kind: 'poly', closed: true, pts: v, angles: angles.map(a => shown(a, tol)), ticks, arrows,
        rightAt: angles.map(a => Math.abs(a - 90) <= tol.right) },
    };
  }

  /** Analyse a polygon twice: with the normal limits (what it looks like) and with the
   * forgiving limits. lookTags = what it looks like; tags = everything it is close enough to. */
  function forgiving(fn, v, tol, quad) {
    const res = fn(v, tol);
    const f = tol.forgive;
    if (!res.ok || !f) return res;
    // quads compare their longest and shortest side with side * 1.15
    const loose = fn(v, Object.assign({}, tol, { right: f.right, par: f.par, side: quad ? f.quadSide / 1.15 : f.side }));
    res.lookTags = new Set(res.tags);
    for (const tg of loose.tags) res.tags.add(tg);
    // the other way round: no two sides nearly equal is close enough to scalene
    if (!quad) {
      const sd = [dist(v[0], v[1]), dist(v[1], v[2]), dist(v[2], v[0])];
      const near = (a, b) => Math.abs(a - b) / Math.max(a, b) < f.scalene;
      if (!near(sd[0], sd[1]) && !near(sd[1], sd[2]) && !near(sd[2], sd[0])) res.tags.add('tri_scalene');
    }
    return res;
  }

  function analyzeClosed(r, L, tol) {
    let v = rdp(r, Math.max(5, 0.03 * L));
    v = mergeCloseCyclic(v, 0.07 * L);
    v = pruneCyclic(v, 152);
    v = mergeCloseCyclic(v, 0.07 * L);
    v = pruneCyclic(v, 152);
    if (v.length === 3) return forgiving(analyzeTriangle, v, tol, false);
    if (v.length === 4) return forgiving(analyzeQuad, v, tol, true);
    if (v.length > 4 && v.length <= 6) {
      return { ok: false, tags: new Set(['polygon']), primary: 'poly_n', names: ['poly_n'], n: v.length,
        shape: { kind: 'poly', closed: true, pts: v } };
    }
    return { ok: false, tags: new Set(['curve']), primary: 'curve', names: ['curve'], shape: { kind: 'raw' } };
  }

  function analyzeOpen(r, L, tol) {
    let v = rdp(r, Math.max(5, 0.045 * L));
    v = trimHooks(v, L);
    v = pruneOpen(v, tol.straightMin);
    v = mergeShortOpen(v, 0.1 * L);
    v = pruneOpen(v, tol.straightMin);
    if (v.length === 2) {
      return { ok: true, tags: new Set(['line', 'angle_straight']), primary: 'angle_straight', names: ['angle_straight'],
        shape: { kind: 'polyline', pts: [v[0], mid(v[0], v[1]), v[1]], vertexAngle: 180, straight: true } };
    }
    if (v.length === 3) {
      const a = angleAt(v[0], v[1], v[2]);
      const arm1 = dist(v[0], v[1]), arm2 = dist(v[1], v[2]);
      if (Math.min(arm1, arm2) / Math.max(arm1, arm2) < 0.12) {
        // one arm is just a tiny flick: treat as a straight line
        return { ok: true, tags: new Set(['line', 'angle_straight']), primary: 'angle_straight', names: ['angle_straight'],
          shape: { kind: 'polyline', pts: arm1 > arm2 ? [v[0], mid(v[0], v[1]), v[1]] : [v[1], mid(v[1], v[2]), v[2]], vertexAngle: 180, straight: true } };
      }
      const tag = classifyAngle(a, tol);
      return { ok: true, tags: new Set(['angle', tag]), primary: tag, names: [tag], degrees: shown(a, tol),
        shape: { kind: 'polyline', pts: v, vertexAngle: shown(a, tol), right: tag === 'angle_right' } };
    }
    return { ok: false, tags: new Set(['zigzag']), primary: 'zigzag', names: ['zigzag'], shape: { kind: 'polyline', pts: v } };
  }

  function analyzePath(pts, tol, closeThr) {
    const L = pathLen(pts);
    const r = resample(pts, 96);
    const gap = dist(r[0], r[r.length - 1]);
    const closed = gap < Math.max(15, closeThr || 0, 0.12 * L);
    return closed ? analyzeClosed(r, L, tol) : analyzeOpen(r, L, tol);
  }

  // Join strokes whose ends touch into one long path (shapes drawn side by side).
  function chain(strokes, thr) {
    let path = strokes[0].slice();
    const rest = strokes.slice(1);
    while (rest.length) {
      let best = null;
      const head = path[0], tail = path[path.length - 1];
      for (let i = 0; i < rest.length; i++) {
        const s = rest[i], s0 = s[0], s1 = s[s.length - 1];
        const opts = [[dist(tail, s0), 'tail', false], [dist(tail, s1), 'tail', true],
                      [dist(head, s1), 'head', false], [dist(head, s0), 'head', true]];
        for (const [d, end, rev] of opts) if (d < thr && (!best || d < best.d)) best = { d, i, end, rev };
      }
      if (!best) return null;
      let s = rest.splice(best.i, 1)[0];
      if (best.rev) s = s.slice().reverse();
      path = best.end === 'tail' ? path.concat(s) : s.concat(path);
    }
    return path;
  }

  function analyzeTwoLines(a, b, tol) {
    const da = dirOf(a[0], a[1]), db = dirOf(b[0], b[1]);
    const dd = dirDiff(da, db);
    const lenA = dist(a[0], a[1]), lenB = dist(b[0], b[1]);
    const shape = { kind: 'segments', segs: [a, b] };
    if (dd <= tol.par) {
      const sep = (lineDist(b[0], a[0], a[1]) + lineDist(b[1], a[0], a[1])) / 2;
      if (sep > 0.1 * Math.min(lenA, lenB) && sep > 12) {
        shape.arrows = true;
        return { ok: true, tags: new Set(['lines', 'lines_parallel']), primary: 'lines_parallel', names: ['lines_parallel'], shape };
      }
      return null; // collinear: let the chaining logic treat it as one line
    }
    const [a0, a1] = extend(a[0], a[1], 0.12), [b0, b1] = extend(b[0], b[1], 0.12);
    if (segIntersect(a0, a1, b0, b1)) {
      const deg = Math.round(90 - dd); // angle between them, 0..90
      const perp = dd >= 90 - tol.right;
      shape.cross = lineIntersect(a[0], a[1], b[0], b[1]);
      shape.right = perp;
      const tag = perp ? 'lines_perpendicular' : 'lines_intersecting';
      return { ok: true, tags: new Set(['lines', tag]), primary: tag, names: [tag], degrees: perp ? 90 : Math.round((90 - deg) / 5) * 5, shape };
    }
    return { ok: false, tags: new Set(['lines', 'lines_neither']), primary: 'lines_neither', names: ['lines_neither'], shape };
  }

  /** Main entry. strokes: Array<Array<{x,y}>>, difficulty: 'easy'|'medium'|'hard' */
  function recognize(strokes, difficulty) {
    const tol = TOL[difficulty] || TOL.medium;
    strokes = strokes.filter(s => s.length >= 2 && pathLen(s) > 6);
    if (!strokes.length) return { ok: false, primary: 'notRecognized', names: [], tags: new Set() };
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const s of strokes) for (const p of s) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
    if (Math.hypot(maxX - minX, maxY - minY) < 45) return { ok: false, primary: 'tooSmall', names: [], tags: new Set() };

    const total = strokes.reduce((s, p) => s + pathLen(p), 0);
    const joinThr = Math.max(25, 0.09 * total);
    const straight = strokes.map(s => isStraight(resample(s, 32), tol));
    const segs = strokes.map(s => [s[0], s[s.length - 1]]);

    if (strokes.length === 2 && straight[0] && straight[1]) {
      const a = segs[0], b = segs[1];
      const dd = dirDiff(dirOf(a[0], a[1]), dirOf(b[0], b[1]));
      // two lines meeting at their ends make an angle, not a pair of lines
      const endsMeet = Math.min(dist(a[0], b[0]), dist(a[0], b[1]), dist(a[1], b[0]), dist(a[1], b[1])) < joinThr;
      if (dd <= tol.par || !endsMeet) {
        const res = analyzeTwoLines(a, b, tol);
        if (res) return res;
      }
    }
    if (strokes.length > 2 && straight.every(Boolean)) {
      const path = chain(strokes, joinThr);
      if (path) return analyzePath(path, tol, joinThr);
      // all lines parallel to each other?
      const d0 = dirOf(segs[0][0], segs[0][1]);
      if (segs.every(s => dirDiff(dirOf(s[0], s[1]), d0) <= tol.par))
        return { ok: true, tags: new Set(['lines', 'lines_parallel']), primary: 'lines_parallel', names: ['lines_parallel'], shape: { kind: 'segments', segs, arrows: true } };
      return { ok: false, primary: 'notRecognized', names: [], tags: new Set() };
    }
    const path = strokes.length === 1 ? strokes[0] : chain(strokes, joinThr);
    if (!path) return { ok: false, primary: 'notRecognized', names: [], tags: new Set() };
    return analyzePath(path, tol, strokes.length > 1 ? joinThr : 0);
  }

  GW.Geometry = { recognize, PRIORITY, TOL, angleAt, dist };
  if (typeof module !== 'undefined') module.exports = GW.Geometry;
})(typeof window !== 'undefined' ? window : globalThis);
