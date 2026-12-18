/* GeoWizard – gate puzzles. Each gate asks questions about the shape the
 * player has just learned. Difficulty decides how many questions there are and
 * how tricky they get. A question is:
 *   { type: 'choice' | 'multi' | 'draw', text, fig?, options?: [{html, ok}], tag, explain }
 */
(function (root) {
  'use strict';
  const GW = root.GW = root.GW || {};
  const T2 = (en, he) => ({ en, he });
  const L = o => GW.i18n.L(o);
  const t = (k, p) => GW.i18n.t(k, p);
  const K = () => GW.svgKit;

  // ---------------- fun facts found in treasure chests ----------------
  GW.FACTS = {
    angles: [
      T2('The tip of a pizza slice is an acute angle!', 'החוד של משולש פיצה הוא זווית חדה!'),
      T2('The corner of this screen is a right angle.', 'הפינה של המסך הזה היא זווית ישרה.'),
      T2('When you open a laptop wide, the screen and keyboard make an obtuse angle.', 'כשפותחים מחשב נייד לרווחה, המסך והמקלדת יוצרים זווית קהה.'),
      T2('At 6 o\'clock the clock hands make a straight angle: 180°.', 'בשעה 6 מחוגי השעון יוצרים זווית שטוחה: 180°.'),
    ],
    lines: [
      T2('The lines on a notebook page are parallel.', 'השורות בדף של מחברת הן ישרים מקבילים.'),
      T2('Many streets cross at right angles, so they are perpendicular.', 'הרבה רחובות נחתכים בזווית ישרה, כלומר הם מאונכים.'),
      T2('The strings of a guitar are parallel.', 'המיתרים של גיטרה מקבילים זה לזה.'),
      T2('The two lines of a + sign are perpendicular.', 'שני הקווים של סימן + מאונכים זה לזה.'),
    ],
    triangles: [
      T2('Bridges and cranes use triangles because triangles are very strong.', 'גשרים ומנופים בנויים ממשולשים כי משולשים חזקים מאוד.'),
      T2('Many "give way" road signs are equilateral triangles.', 'הרבה תמרורי "תן זכות קדימה" הם משולשים שווי צלעות.'),
      T2('The three angles of any triangle always add up to 180°.', 'שלוש הזוויות של כל משולש תמיד מסתכמות ב-180°.'),
      T2('A slice cut from a square sandwich corner to corner makes two right triangles.', 'כשחותכים כריך מרובע מפינה לפינה מקבלים שני משולשים ישרי זווית.'),
    ],
    quads: [
      T2('A chessboard has 64 squares on it.', 'בלוח שחמט יש 64 ריבועים.'),
      T2('Every square is also a rectangle, a rhombus and a parallelogram!', 'כל ריבוע הוא גם מלבן, גם מעוין וגם מקבילית!'),
      T2('Doors, books and phone screens are usually rectangles.', 'דלתות, ספרים ומסכים של טלפונים הם בדרך כלל מלבנים.'),
      T2('A playing-card diamond ♦ is a rhombus.', 'היהלום ♦ בקלפים הוא מעוין.'),
    ],
    triangles2: [
      T2('An equilateral triangle is always an acute triangle: all its angles are 60°.', 'משולש שווה צלעות הוא תמיד חד זווית: כל הזוויות שלו 60°.'),
      T2('A triangle can never have two obtuse angles. They would add up to more than 180°!', 'למשולש אף פעם אין שתי זוויות קהות. ביחד הן היו יותר מ-180°!'),
      T2('A coat hanger is often an obtuse triangle.', 'קולב בגדים הוא הרבה פעמים משולש קהה זווית.'),
      T2('Crystals grow in flat faces and sharp angles, which is why they sparkle.', 'גבישים גדלים עם פאות ישרות וזוויות חדות, ולכן הם נוצצים.'),
    ],
    linekite: [
      T2('The letter X is made of two intersecting lines.', 'האות X בנויה משני ישרים נחתכים.'),
      T2('Perpendicular lines are intersecting lines that meet at a right angle.', 'ישרים מאונכים הם ישרים נחתכים שנפגשים בזווית ישרה.'),
      T2('A kite’s two diagonals are always perpendicular.', 'שני האלכסונים של דלתון תמיד מאונכים זה לזה.'),
      T2('Scissors are two intersecting blades: when you open them, the angle grows.', 'מספריים הם שני להבים נחתכים: כשפותחים אותם, הזווית גדלה.'),
    ],
  };

  const DEF_EXTRA = {
    tri_acute: T2('An acute triangle has 3 acute angles (all less than 90°).', 'במשולש חד זווית כל 3 הזוויות חדות (קטנות מ-90°).'),
    tri_obtuse: T2('An obtuse triangle has one obtuse angle (more than 90°).', 'במשולש קהה זווית יש זווית קהה אחת (יותר מ-90°).'),
    lines_intersecting: T2('Intersecting lines cross each other.', 'ישרים נחתכים חוצים זה את זה.'),
    quad_kite: T2('A kite has two pairs of equal sides that are next to each other.', 'לדלתון יש שני זוגות של צלעות שוות שנמצאות זו ליד זו.'),
  };
  function def(tag) {
    const id = GW.TAG_SPELL[tag];
    if (id) return L(GW.SPELLS[id].def);
    return DEF_EXTRA[tag] ? L(DEF_EXTRA[tag]) : '';
  }

  // ---------------- helpers ----------------
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rnd(a, b + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const svg = (inner, cls = '') => `<svg class="pz-fig ${cls}" viewBox="0 0 120 120" aria-hidden="true">${inner}</svg>`;
  const text = (x, y, s, cls = 'lb') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="middle" dominant-baseline="middle">${s}</text>`;
  const ln = (a, b, cls = 'sh', extra = '') => `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${cls}" ${extra}/>`;
  const rot = (p, deg, c = { x: 60, y: 60 }) => {
    const r = deg * Math.PI / 180, dx = p.x - c.x, dy = p.y - c.y;
    return { x: +(c.x + dx * Math.cos(r) - dy * Math.sin(r)).toFixed(1), y: +(c.y + dx * Math.sin(r) + dy * Math.cos(r)).toFixed(1) };
  };
  const nameOf = tag => GW.i18n.shapeName(tag);

  // ---------------- figures ----------------
  function angleFig(deg, r0, label) {
    const k = K(), v = { x: 60, y: 60 }, Lr = 44;
    // keep the whole angle inside the box: vertex shifts away from the opening
    const mid = (r0 + deg / 2) * Math.PI / 180;
    v.x = 60 - Math.cos(mid) * 18; v.y = 60 + Math.sin(mid) * 18;
    const a = { x: v.x + Math.cos(r0 * Math.PI / 180) * Lr, y: v.y - Math.sin(r0 * Math.PI / 180) * Lr };
    const b = { x: v.x + Math.cos((r0 + deg) * Math.PI / 180) * Lr, y: v.y - Math.sin((r0 + deg) * Math.PI / 180) * Lr };
    let s = ln(v, a) + ln(v, b);
    s += Math.abs(deg - 90) < 0.5 ? k.rightMark(v, a, b, 9) : k.arc(v, a, b, 13);
    s += `<circle cx="${v.x}" cy="${v.y}" r="3" class="dot"/>`;
    if (label) {
      const lx = v.x + Math.cos(mid) * 26, ly = v.y - Math.sin(mid) * 26;
      s += text(lx, ly, Math.round(deg) + '°');
    }
    return svg(s);
  }
  function linesFig(kind, r0) {
    const c = { x: 60, y: 60 }, k = K();
    const seg = (dirDeg, off, shift = 0, len = 80) => {
      const d = dirDeg * Math.PI / 180, ux = Math.cos(d), uy = Math.sin(d);
      const cx = c.x - uy * off + ux * shift, cy = c.y + ux * off + uy * shift;
      return [{ x: +(cx - ux * len / 2).toFixed(1), y: +(cy - uy * len / 2).toFixed(1) }, { x: +(cx + ux * len / 2).toFixed(1), y: +(cy + uy * len / 2).toFixed(1) }];
    };
    let a, b, extra = '';
    if (kind === 'lines_parallel') { a = seg(r0, -17, rnd(-8, 8)); b = seg(r0, 17, rnd(-8, 8)); }
    else if (kind === 'lines_perpendicular') {
      if (Math.random() < 0.5) { a = seg(r0, 0); b = seg(r0 + 90, 0); }
      else { a = seg(r0, -20); b = seg(r0 + 90, 0, 20, 60); } // a "T"
    } else if (kind === 'lines_intersecting') { a = seg(r0, 0); b = seg(r0 + pick([35, 45, 140, 150]), 0); }
    else { a = seg(r0 + 14, -22, 0, 66); b = seg(r0 - 14, 22, 0, 66); } // not parallel, not touching
    if (kind === 'lines_perpendicular') {
      const p = lineX(a, b);
      if (p) extra = k.rightMark(p, a[1], Math.hypot(b[0].x - p.x, b[0].y - p.y) > 4 ? b[0] : b[1], 8);
    }
    return svg(ln(a[0], a[1]) + ln(b[0], b[1]) + extra);
  }
  function lineX(a, b) {
    const [p1, p2] = a, [p3, p4] = b;
    const d = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
    if (Math.abs(d) < 1e-6) return null;
    const tt = ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) / d;
    return { x: p1.x + tt * (p2.x - p1.x), y: p1.y + tt * (p2.y - p1.y) };
  }
  function clockFig(hour) {
    let s = `<circle cx="60" cy="60" r="50" class="clk"/>`;
    for (let i = 0; i < 12; i++) {
      const a = i * 30 * Math.PI / 180;
      s += ln({ x: 60 + Math.sin(a) * 43, y: 60 - Math.cos(a) * 43 }, { x: 60 + Math.sin(a) * 49, y: 60 - Math.cos(a) * 49 }, 'mk');
      if (i % 3 === 0) s += text(60 + Math.sin(a) * 35, 61 - Math.cos(a) * 35, i === 0 ? 12 : i, 'lb sm');
    }
    const ha = hour * 30 * Math.PI / 180;
    s += ln({ x: 60, y: 60 }, { x: 60, y: 18 }, 'hand');
    s += ln({ x: 60, y: 60 }, { x: 60 + Math.sin(ha) * 27, y: 60 - Math.cos(ha) * 27 }, 'hand thick');
    s += `<circle cx="60" cy="60" r="4" class="dot"/>`;
    return svg(s);
  }
  const LETTERS = {
    H: { s: [[[25, 15], [25, 85]], [[75, 15], [75, 85]], [[25, 50], [75, 50]]], par: 1, perp: 1 },
    T: { s: [[[15, 18], [85, 18]], [[50, 18], [50, 88]]], par: 0, perp: 1 },
    L: { s: [[[30, 12], [30, 85]], [[30, 85], [80, 85]]], par: 0, perp: 1 },
    Z: { s: [[[20, 18], [80, 18]], [[80, 18], [20, 85]], [[20, 85], [80, 85]]], par: 1, perp: 0 },
    N: { s: [[[25, 85], [25, 15]], [[25, 15], [75, 85]], [[75, 85], [75, 15]]], par: 1, perp: 0 },
    V: { s: [[[20, 15], [50, 85]], [[50, 85], [80, 15]]], par: 0, perp: 0 },
    X: { s: [[[30, 12], [70, 88]], [[70, 12], [30, 88]]], par: 0, perp: 0 },
    A: { s: [[[20, 88], [50, 12]], [[50, 12], [80, 88]], [[33, 58], [67, 58]]], par: 0, perp: 0 },
    E: { s: [[[28, 12], [28, 88]], [[28, 12], [78, 12]], [[28, 50], [68, 50]], [[28, 88], [78, 88]]], par: 1, perp: 1 },
    F: { s: [[[28, 12], [28, 88]], [[28, 12], [78, 12]], [[28, 50], [68, 50]]], par: 1, perp: 1 },
  };
  function letterFig(ch) {
    return svg(`<g transform="translate(10 10)">${LETTERS[ch].s.map(([a, b]) => ln({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, 'letter')).join('')}</g>`);
  }
  // triangle specs: angles at the 3 corners, side lengths opposite them, and what they are
  const TRI = {
    equi:      { ang: [60, 60, 60],  len: [6, 6, 6], tags: ['tri_equilateral', 'tri_isosceles', 'tri_acute'] },
    iso:       { ang: [70, 70, 40],  len: [7, 7, 5], tags: ['tri_isosceles', 'tri_acute'] },
    isoRight:  { ang: [45, 45, 90],  len: [5, 5, 7], tags: ['tri_isosceles', 'tri_right'] },
    isoObtuse: { ang: [30, 30, 120], len: [4, 4, 7], tags: ['tri_isosceles', 'tri_obtuse'] },
    scaAcute:  { ang: [50, 60, 70],  len: [5, 6, 7], tags: ['tri_scalene', 'tri_acute'] },
    scaRight:  { ang: [37, 53, 90],  len: [3, 4, 5], tags: ['tri_scalene', 'tri_right'] },
    scaObtuse: { ang: [25, 45, 110], len: [3, 5, 7], tags: ['tri_scalene', 'tri_obtuse'] },
  };
  function triPoints(ang, r0) {
    const [A, B] = ang.map(a => a * Math.PI / 180), C = Math.PI - A - B;
    const b = Math.sin(B) / Math.sin(C);
    let pts = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: b * Math.cos(A), y: -b * Math.sin(A) }];
    // corners: pts[0] has angle A, pts[1] angle B, pts[2] angle C
    const r = r0 * Math.PI / 180;
    pts = pts.map(p => ({ x: p.x * Math.cos(r) - p.y * Math.sin(r), y: p.x * Math.sin(r) + p.y * Math.cos(r) }));
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), sc = 84 / Math.max(w, h);
    const ox = 60 - (Math.max(...xs) + Math.min(...xs)) / 2 * sc, oy = 60 - (Math.max(...ys) + Math.min(...ys)) / 2 * sc;
    return pts.map(p => ({ x: +(p.x * sc + ox).toFixed(1), y: +(p.y * sc + oy).toFixed(1) }));
  }
  function triFig(spec, mode, r0 = rnd(0, 360)) {
    const k = K(), p = triPoints(spec.ang, r0);
    const cx = (p[0].x + p[1].x + p[2].x) / 3, cy = (p[0].y + p[1].y + p[2].y) / 3;
    let s = k.poly(p);
    // side opposite corner i joins the other two corners
    const side = i => [p[(i + 1) % 3], p[(i + 2) % 3]];
    if (mode === 'marks') {
      const groups = {};
      spec.ang.forEach((a, i) => { groups[a] = (groups[a] || []).concat(i); });
      for (const a in groups) if (groups[a].length > 1) for (const i of groups[a]) { const [u, v] = side(i); s += k.tick(u, v, 1); }
      spec.ang.forEach((a, i) => { if (a === 90) s += k.rightMark(p[i], p[(i + 1) % 3], p[(i + 2) % 3], 8); });
    }
    if (mode === 'lengths') {
      spec.len.forEach((l, i) => {
        const [u, v] = side(i), mx = (u.x + v.x) / 2, my = (u.y + v.y) / 2, d = Math.hypot(mx - cx, my - cy) || 1;
        s += text(mx + (mx - cx) / d * 9, my + (my - cy) / d * 9, l);
      });
    }
    if (mode === 'angles') {
      spec.ang.forEach((a, i) => {
        const d = Math.hypot(cx - p[i].x, cy - p[i].y) || 1;
        s += text(p[i].x + (cx - p[i].x) / d * 15, p[i].y + (cy - p[i].y) / d * 15, a + '°', 'lb sm');
      });
    }
    return svg(s);
  }
  const QUAD = {
    quad_square:        { p: [[-30, -30], [30, -30], [30, 30], [-30, 30]], tags: ['quad_square', 'quad_rectangle', 'quad_rhombus', 'quad_parallelogram'] },
    quad_rectangle:     { p: [[-42, -24], [42, -24], [42, 24], [-42, 24]], tags: ['quad_rectangle', 'quad_parallelogram'] },
    quad_rhombus:       { p: [[0, -40], [28, 0], [0, 40], [-28, 0]], tags: ['quad_rhombus', 'quad_parallelogram'] },
    quad_parallelogram: { p: [[-30, -22], [42, -22], [30, 22], [-42, 22]], tags: ['quad_parallelogram'] },
    quad_trapezoid:     { p: [[-22, -24], [22, -24], [44, 24], [-44, 24]], tags: ['quad_trapezoid'] },
    quad_kite:          { p: [[0, -40], [24, -12], [0, 38], [-24, -12]], tags: ['quad_kite'] },
  };
  function quadFig(kind, marks, r0 = rnd(0, 360)) {
    const k = K(), q = QUAD[kind];
    const p = q.p.map(([x, y]) => rot({ x: 60 + x, y: 60 + y }, r0));
    let s = k.poly(p);
    if (marks) {
      const sides = [0, 1, 2, 3].map(i => [p[i], p[(i + 1) % 4]]);
      if (kind === 'quad_square' || kind === 'quad_rhombus') sides.forEach(([a, b]) => { s += k.tick(a, b, 1); });
      if (kind === 'quad_rectangle' || kind === 'quad_parallelogram') { s += k.tick(...sides[0], 1) + k.tick(...sides[2], 1) + k.tick(...sides[1], 2) + k.tick(...sides[3], 2); }
      if (kind === 'quad_kite') { s += k.tick(...sides[0], 1) + k.tick(...sides[3], 1) + k.tick(...sides[1], 2) + k.tick(...sides[2], 2); }
      if (kind === 'quad_square' || kind === 'quad_rectangle') for (let i = 0; i < 4; i++) s += k.rightMark(p[i], p[(i + 3) % 4], p[(i + 1) % 4], 7);
      if (kind === 'quad_parallelogram' || kind === 'quad_rhombus') s += k.arrow(p[0], p[1], 1) + k.arrow(p[3], p[2], 1) + k.arrow(p[0], p[3], 2) + k.arrow(p[1], p[2], 2);
      if (kind === 'quad_trapezoid') s += k.arrow(p[0], p[1], 1) + k.arrow(p[3], p[2], 1);
    }
    return svg(s);
  }
  // four coloured lines: one parallel and one perpendicular to the red one
  const COLORS = [['red', '#ff5a5a', T2('red', 'האדום')], ['orange', '#ffa53d', T2('orange', 'הכתום')], ['blue', '#5ab0ff', T2('blue', 'הכחול')], ['green', '#6be07a', T2('green', 'הירוק')]];
  function colorLinesFig(r0) {
    const segs = {
      red: [{ x: 14, y: 40 }, { x: 106, y: 40 }],
      orange: [{ x: 22, y: 92 }, { x: 98, y: 92 }],
      blue: [{ x: 46, y: 14 }, { x: 46, y: 110 }],
      green: [{ x: 70, y: 16 }, { x: 104, y: 106 }],
    };
    let s = '';
    for (const [name, col] of COLORS) {
      const [a, b] = segs[name].map(p => rot(p, r0));
      s += ln(a, b, 'cl', `style="stroke:${col}"`);
    }
    return svg(s);
  }

  // ---------------- question generators ----------------
  const ANG = ['angle_acute', 'angle_right', 'angle_obtuse', 'angle_straight'];
  function angDeg(tag, diff) {
    if (tag === 'angle_right') return 90;
    if (tag === 'angle_straight') return 180;
    if (tag === 'angle_acute') return diff === 'easy' ? ri(30, 50) : ri(25, 75);
    return diff === 'easy' ? ri(125, 150) : ri(105, 160);
  }
  const tapText = tag => t('pzTap', { shape: GW.i18n.t(tag) });
  const allText = tag => t('pzAll', { shape: GW.i18n.t(tag) });

  function choiceFrom(tag, pool, n, figFn) {
    const others = shuffle(pool.filter(x => x !== tag)).slice(0, n - 1);
    return shuffle([tag, ...others]).map(x => ({ html: figFn(x), ok: x === tag }));
  }

  const GEN = {
    angles: {
      identify(tag, diff) {
        if (diff === 'hard') {
          const nums = { angle_acute: [60, 85, 89, 45], angle_right: [90], angle_obtuse: [91, 95, 120, 175], angle_straight: [180] };
          const opts = [];
          const want = tag === 'angle_right' || tag === 'angle_straight' ? 1 : 2;
          const own = shuffle(nums[tag].slice()).slice(0, want);
          own.forEach(d => opts.push({ d, ok: true }));
          for (const o of shuffle(ANG.filter(x => x !== tag))) opts.push({ d: pick(nums[o]), ok: false });
          while (opts.length < 6) { const o = pick(ANG.filter(x => x !== tag)); const d = pick(nums[o]); if (!opts.some(q => q.d === d)) opts.push({ d, ok: false }); }
          return { type: 'multi', text: allText(tag), options: shuffle(opts).map(o => ({ html: angleFig(o.d, rnd(0, 360), true), ok: o.ok })), tag };
        }
        return { type: 'choice', text: tapText(tag), tag,
          options: choiceFrom(tag, ANG, diff === 'easy' ? 3 : 4, x => angleFig(angDeg(x, diff), rnd(0, 360), false)) };
      },
      measure(tag, diff) {
        const d = diff === 'hard' ? ({ angle_acute: pick([89, 85, 80]), angle_right: 90, angle_obtuse: pick([91, 95, 179]), angle_straight: 180 })[tag] : angDeg(tag, diff);
        return { type: 'choice', text: t('pzMeasure', { n: d }), tag, options: ANG.map(x => ({ html: nameOf(x), ok: x === tag, text: true })) };
      },
      clock(tag) {
        const hours = { angle_acute: [1, 2, 10, 11], angle_right: [3, 9], angle_obtuse: [4, 5, 7, 8], angle_straight: [6] };
        const h = pick(hours[tag]);
        return { type: 'choice', text: t('pzClock', { h }), fig: clockFig(h), tag, options: ANG.map(x => ({ html: nameOf(x), ok: x === tag, text: true })) };
      },
      pools: { easy: ['identify', 'identify', 'draw'], medium: ['identify', 'measure', 'clock', 'draw'], hard: ['identify', 'measure', 'clock', 'draw'] },
    },
    lines: {
      identify(tag, diff) {
        const kinds = ['lines_parallel', 'lines_perpendicular', 'lines_intersecting', 'lines_neither'];
        if (diff === 'hard') {
          const opts = [];
          for (let i = 0; i < 3; i++) opts.push({ k: tag, ok: true });
          for (const o of shuffle(kinds.filter(x => x !== tag))) opts.push({ k: o, ok: false });
          return { type: 'multi', text: allText(tag), tag, options: shuffle(opts.slice(0, ri(5, 6))).map(o => ({ html: linesFig(o.k, rnd(0, 180)), ok: o.ok })) };
        }
        return { type: 'choice', text: tapText(tag), tag, options: choiceFrom(tag, kinds, diff === 'easy' ? 3 : 4, x => linesFig(x, rnd(0, 180))) };
      },
      letters(tag, diff) {
        if (tag === 'lines_intersecting') return this.identify(tag, diff);
        const key = tag === 'lines_parallel' ? 'par' : 'perp';
        const yes = Object.keys(LETTERS).filter(c => LETTERS[c][key]), no = Object.keys(LETTERS).filter(c => !LETTERS[c][key]);
        if (diff === 'hard') {
          const set = shuffle([...shuffle(yes).slice(0, 3), ...shuffle(no).slice(0, 3)]);
          return { type: 'multi', text: t('pzLetterAll', { shape: t(tag) }), tag, options: set.map(c => ({ html: letterFig(c), ok: !!LETTERS[c][key] })) };
        }
        const set = shuffle([pick(yes), ...shuffle(no).slice(0, diff === 'easy' ? 2 : 3)]);
        return { type: 'choice', text: t('pzLetter', { shape: t(tag) }), tag, options: set.map(c => ({ html: letterFig(c), ok: !!LETTERS[c][key] })) };
      },
      colors(tag, diff) {
        if (tag === 'lines_intersecting') return this.identify(tag, diff);
        const ans = tag === 'lines_parallel' ? 'orange' : 'blue';
        return { type: 'choice', text: t(tag === 'lines_parallel' ? 'pzParRed' : 'pzPerpRed'), fig: colorLinesFig(rnd(0, 360)), tag,
          options: COLORS.slice(1).map(([n, col, nm]) => ({ html: `<span class="swatch" style="background:${col}"></span>${L(nm)}`, ok: n === ans, text: true })) };
      },
      pools: { easy: ['identify', 'letters', 'draw'], medium: ['identify', 'letters', 'colors', 'draw'], hard: ['identify', 'letters', 'colors', 'draw'] },
    },
    triangles: {
      identify(tag, diff) {
        const byAngle = tag === 'tri_right' || tag === 'tri_acute' || tag === 'tri_obtuse';
        const mode = byAngle && tag !== 'tri_right' ? 'angles' : diff === 'easy' ? 'marks' : (byAngle ? 'angles' : 'lengths');
        const keys = Object.keys(TRI);
        if (diff === 'hard') {
          const yes = shuffle(keys.filter(k => TRI[k].tags.includes(tag))).slice(0, 3), no = shuffle(keys.filter(k => !TRI[k].tags.includes(tag))).slice(0, 3);
          const m = byAngle ? 'angles' : 'lengths';
          return { type: 'multi', text: allText(tag), tag, options: shuffle([...yes, ...no]).map(k => ({ html: triFig(TRI[k], m), ok: TRI[k].tags.includes(tag) })) };
        }
        const yes = pick(keys.filter(k => TRI[k].tags.includes(tag)));
        const no = shuffle(keys.filter(k => !TRI[k].tags.includes(tag))).slice(0, diff === 'easy' ? 2 : 3);
        return { type: 'choice', text: tapText(tag), tag, options: shuffle([yes, ...no]).map(k => ({ html: triFig(TRI[k], mode), ok: k === yes })) };
      },
      numbers(tag, diff) {
        const angleTag = ['tri_right', 'tri_acute', 'tri_obtuse'].includes(tag);
        if (angleTag || (diff === 'hard' && Math.random() < 0.5)) {
          // classify by angles
          const want = angleTag ? tag : pick(['tri_right', 'tri_acute', 'tri_obtuse']);
          const spec = TRI[pick(Object.keys(TRI).filter(k => TRI[k].tags.includes(want)))];
          const a = shuffle(spec.ang.slice());
          const opts = ['tri_right', 'tri_acute', 'tri_obtuse'].map(x => ({ html: nameOf(x), ok: x === want, text: true }));
          if (diff === 'hard') return { type: 'choice', text: t('pzTwoAngles', { a: a[0], b: a[1] }), tag: want, options: opts, extra: t('pzSum180', { c: a[2] }) };
          return { type: 'choice', text: t('pzAngles', { a: a[0], b: a[1], c: a[2] }), tag: want, options: opts };
        }
        const map = { tri_equilateral: ['equi'], tri_isosceles: ['iso', 'isoRight', 'isoObtuse'], tri_scalene: ['scaAcute', 'scaRight', 'scaObtuse'] };
        const spec = TRI[pick(map[tag] || map.tri_scalene)];
        const l = shuffle(spec.len.slice()).map(x => diff === 'hard' ? x * 2 + (x === 7 ? 1 : 0) : x);
        const bestTag = map[tag] ? tag : 'tri_scalene';
        return { type: 'choice', text: t('pzSides', { a: l[0], b: l[1], c: l[2] }), tag: bestTag,
          options: ['tri_equilateral', 'tri_isosceles', 'tri_scalene'].map(x => ({ html: nameOf(x), ok: x === bestTag, text: true })) };
      },
      pools: { easy: ['identify', 'identify', 'draw'], medium: ['identify', 'numbers', 'draw'], hard: ['identify', 'numbers', 'numbers', 'draw'] },
    },
    quads: {
      identify(tag, diff) {
        const keys = Object.keys(QUAD);
        if (diff === 'hard') {
          return { type: 'multi', text: allText(tag), tag, options: shuffle(keys.slice()).map(k => ({ html: quadFig(k, true), ok: QUAD[k].tags.includes(tag) })) };
        }
        const no = shuffle(keys.filter(k => !QUAD[k].tags.includes(tag))).slice(0, diff === 'easy' ? 2 : 3);
        return { type: 'choice', text: tapText(tag), tag, options: shuffle([tag, ...no]).map(k => ({ html: quadFig(k, true), ok: k === tag })) };
      },
      riddle(tag) {
        const R = {
          quad_square: T2('I have 4 equal sides AND 4 right angles. What am I?', 'יש לי 4 צלעות שוות וגם 4 זוויות ישרות. מי אני?'),
          quad_rectangle: T2('I have 4 right angles, but my sides are not all equal. What am I?', 'יש לי 4 זוויות ישרות, אבל לא כל הצלעות שלי שוות. מי אני?'),
          quad_rhombus: T2('I have 4 equal sides, but no right angles. What am I?', 'יש לי 4 צלעות שוות, אבל אין לי זוויות ישרות. מי אני?'),
          quad_parallelogram: T2('I have 2 pairs of parallel sides, no right angles, and my sides are not all equal. What am I?', 'יש לי 2 זוגות של צלעות מקבילות, אין לי זוויות ישרות, ולא כל הצלעות שלי שוות. מי אני?'),
          quad_trapezoid: T2('I have exactly 1 pair of parallel sides. What am I?', 'יש לי בדיוק זוג אחד של צלעות מקבילות. מי אני?'),
          quad_kite: T2('I have 2 pairs of equal sides that are next to each other, and no parallel sides. What am I?', 'יש לי 2 זוגות של צלעות שוות שנמצאות זו ליד זו, ואין לי צלעות מקבילות. מי אני?'),
        };
        const names = shuffle(['quad_square', 'quad_rectangle', 'quad_rhombus', 'quad_parallelogram', 'quad_trapezoid', 'quad_kite'].filter(x => x !== tag)).slice(0, 3);
        return { type: 'choice', text: L(R[tag]), tag, options: shuffle([tag, ...names]).map(x => ({ html: nameOf(x), ok: x === tag, text: true })) };
      },
      truth(tag) {
        const S = [
          [T2('Every square is a rectangle.', 'כל ריבוע הוא מלבן.'), true, 'quad_square'],
          [T2('Every rectangle is a square.', 'כל מלבן הוא ריבוע.'), false, 'quad_rectangle'],
          [T2('Every square is a rhombus.', 'כל ריבוע הוא מעוין.'), true, 'quad_rhombus'],
          [T2('Every rhombus is a parallelogram.', 'כל מעוין הוא מקבילית.'), true, 'quad_rhombus'],
          [T2('Every parallelogram is a rectangle.', 'כל מקבילית היא מלבן.'), false, 'quad_parallelogram'],
          [T2('Every rectangle is a parallelogram.', 'כל מלבן הוא מקבילית.'), true, 'quad_parallelogram'],
          [T2('A trapezoid is a parallelogram.', 'טרפז הוא מקבילית.'), false, 'quad_trapezoid'],
          [T2('A trapezoid has exactly one pair of parallel sides.', 'לטרפז יש בדיוק זוג אחד של צלעות מקבילות.'), true, 'quad_trapezoid'],
          [T2('A rectangle has 4 right angles.', 'למלבן יש 4 זוויות ישרות.'), true, 'quad_rectangle'],
          [T2('A kite has 2 pairs of equal sides next to each other.', 'לדלתון יש 2 זוגות של צלעות שוות זו ליד זו.'), true, 'quad_kite'],
          [T2('Every kite is a parallelogram.', 'כל דלתון הוא מקבילית.'), false, 'quad_kite'],
        ];
        const mine = S.filter(s => s[2] === tag);
        const [st, val] = pick(mine.length ? mine : S);
        return { type: 'choice', text: t('pzTrue') + ' “' + L(st) + '”', tag,
          options: [{ html: '✔ ' + t('yesTrue'), ok: val, text: true }, { html: '✘ ' + t('noFalse'), ok: !val, text: true }] };
      },
      pools: { easy: ['identify', 'identify', 'draw'], medium: ['identify', 'riddle', 'draw'], hard: ['identify', 'riddle', 'truth', 'draw'] },
    },
  };
  const familyOf = tag => tag.startsWith('angle') ? 'angles' : tag.startsWith('lines') ? 'lines' : tag.startsWith('tri') ? 'triangles' : 'quads';

  /** Build the questions for one gate. focusTags: shapes the question may be about. */
  GW.makePuzzles = function (focusTags, diff, count) {
    const out = [];
    let usedDraw = false, lastKind = '';
    for (let i = 0; i < count; i++) {
      const tag = focusTags[i % focusTags.length];
      const fam = GEN[familyOf(tag)];
      let kinds = fam.pools[diff].filter(k => k !== lastKind && !(usedDraw && k === 'draw'));
      if (i === 0 && count > 1) kinds = kinds.filter(k => k !== 'draw'); // warm up with a tap question
      const kind = pick(kinds.length ? kinds : ['identify']);
      lastKind = kind;
      let q;
      if (kind === 'draw') { usedDraw = true; q = { type: 'draw', text: t('pzDraw', { shape: t(tag) }), tag }; }
      else q = fam[kind](tag, diff);
      q.explain = (q.extra ? q.extra + ' ' : '') + t('pzAnswerIs', { shape: nameOf(q.tag) }) + ' ' + def(q.tag);
      q.focusTag = tag;
      out.push(q);
    }
    return out;
  };
  GW.puzzleDef = def;
})(window);
