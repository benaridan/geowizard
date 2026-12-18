/* GeoWizard – spell book: which shape casts which spell, and why. */
(function (root) {
  'use strict';
  const GW = root.GW = root.GW || {};

  const SPELLS = {
    dagger: {
      tag: 'angle_acute', power: 1, color: '#cfd8ff', cd: 0.6, emoji: '🗡️',
      name: { en: 'Dagger Volley', he: 'מטח פגיונות' },
      def: { en: 'An acute angle is smaller than a right angle: less than 90°. It is sharp and pointy.',
             he: 'זווית חדה קטנה מזווית ישרה: פחות מ-90°. היא חדה ומחודדת.' },
      why: { en: 'A dagger has a sharp point, just like an acute angle!',
             he: 'לפגיון יש קצה חד, בדיוק כמו זווית חדה!' },
      effect: { en: 'Throws 3 daggers at the closest monster.', he: 'זורק 3 פגיונות על המפלצת הקרובה ביותר.' },
    },
    corner: {
      tag: 'angle_right', power: 1, color: '#7fc8ff', cd: 7, emoji: '🛡️',
      name: { en: 'Corner Shield', he: 'מגן הפינה' },
      def: { en: 'A right angle is exactly 90°, like the corner of a book or a room. We mark it with a little square.',
             he: 'זווית ישרה היא בדיוק 90°, כמו פינה של ספר או של חדר. מסמנים אותה בריבוע קטן.' },
      why: { en: 'Strong walls meet at right angles. Build a magic corner wall that blocks attacks!',
             he: 'קירות חזקים נפגשים בזווית ישרה. בנו קיר פינה קסום שחוסם התקפות!' },
      effect: { en: 'A wall that blocks 40 damage for 8 seconds.', he: 'קיר שחוסם 40 נקודות נזק למשך 8 שניות.' },
    },
    wind: {
      tag: 'angle_obtuse', power: 1, color: '#b8fff0', cd: 4, emoji: '🌬️',
      name: { en: 'Wind Fan', he: 'מניפת רוח' },
      def: { en: 'An obtuse angle is bigger than a right angle but smaller than a straight angle: between 90° and 180°. It is wide open.',
             he: 'זווית קהה גדולה מזווית ישרה וקטנה מזווית שטוחה: בין 90° ל-180°. היא פתוחה ורחבה.' },
      why: { en: 'A wide-open angle makes a wide gust of wind that hits ALL the monsters!',
             he: 'זווית פתוחה ורחבה יוצרת משב רוח רחב שפוגע בכל המפלצות!' },
      effect: { en: 'Hits every monster near you and pushes them back.', he: 'פוגע בכל המפלצות שלידכם ודוחף אותן אחורה.' },
    },
    quake: {
      tag: 'angle_straight', power: 0.9, color: '#e0a060', cd: 5, emoji: '🌋',
      name: { en: 'Earthquake', he: 'רעידת אדמה' },
      def: { en: 'A straight angle is exactly 180°. Its two arms point in opposite directions, so it looks like a straight line. Draw one straight line.',
             he: 'זווית שטוחה היא בדיוק 180°. שתי השוקיים שלה פונות לכיוונים הפוכים, ולכן היא נראית כמו קו ישר. ציירו קו ישר אחד.' },
      why: { en: 'A straight angle is flat, like the ground. Slam the ground and shake every monster!',
             he: 'זווית שטוחה היא שטוחה כמו האדמה. הכו באדמה וטלטלו את כל המפלצות!' },
      effect: { en: 'Hurts every monster near you and stuns them for a moment.', he: 'פוגע בכל המפלצות שלידכם ומשתק אותן לרגע.' },
    },
    rails: {
      tag: 'lines_parallel', power: 1.3, color: '#fff27a', cd: 3.5, emoji: '⚡',
      name: { en: 'Lightning Rails', he: 'מסילת ברקים' },
      def: { en: 'Parallel lines go in the same direction and never meet, no matter how long they get. Draw two lines, one after the other.',
             he: 'ישרים מקבילים הולכים באותו כיוון ואף פעם לא נפגשים, לא משנה כמה נאריך אותם. ציירו שני קווים, אחד אחרי השני.' },
      why: { en: 'Train tracks are parallel lines. Lightning races down the two rails and zaps two monsters!',
             he: 'פסי רכבת הם ישרים מקבילים. ברק דוהר לאורך שני הפסים ופוגע בשתי מפלצות!' },
      effect: { en: 'Strikes the two closest monsters.', he: 'פוגע בשתי המפלצות הקרובות ביותר.' },
    },
    heal: {
      tag: 'lines_perpendicular', power: 1.3, color: '#7dff9a', cd: 8, emoji: '➕',
      name: { en: 'Plus Heal', he: 'ריפוי פלוס' },
      def: { en: 'Perpendicular lines meet or cross at a right angle (90°). Draw two lines that cross like a + sign.',
             he: 'ישרים מאונכים נפגשים או נחתכים בזווית ישרה (90°). ציירו שני קווים שנחתכים כמו סימן +.' },
      why: { en: 'Two perpendicular lines make a + sign, and plus means MORE. More health for you!',
             he: 'שני ישרים מאונכים יוצרים סימן +, ופלוס פירושו עוד. עוד חיים בשבילכם!' },
      effect: { en: 'Heals you by 30.', he: 'מרפא אתכם ב-30 נקודות.' },
    },
    fireball: {
      tag: 'tri_equilateral', power: 1.8, color: '#ff8a3d', cd: 2.5, emoji: '🔥',
      name: { en: 'Fireball', he: 'כדור אש' },
      def: { en: 'An equilateral triangle has 3 equal sides. Its 3 angles are equal too: 60° each.',
             he: 'במשולש שווה צלעות כל 3 הצלעות שוות. גם 3 הזוויות שלו שוות: 60° כל אחת.' },
      why: { en: 'Long ago, alchemists drew a triangle as the symbol for fire!',
             he: 'לפני הרבה שנים, האלכימאים ציירו משולש כסמל של אש!' },
      effect: { en: 'A big blast at the closest monster that also burns the ones nearby.', he: 'פיצוץ גדול על המפלצת הקרובה ששורף גם את אלה שלידה.' },
    },
    spear: {
      tag: 'tri_isosceles', power: 1.6, color: '#ffe9a8', cd: 3, emoji: '🔱',
      name: { en: 'Spear of Light', he: 'חנית האור' },
      def: { en: 'An isosceles triangle has 2 equal sides. (So an equilateral triangle is isosceles too!)',
             he: 'במשולש שווה שוקיים יש 2 צלעות שוות. (לכן גם משולש שווה צלעות הוא שווה שוקיים!)' },
      why: { en: 'A tall isosceles triangle looks like a spear tip: two long equal sides that meet at a point.',
             he: 'משולש שווה שוקיים גבוה נראה כמו ראש של חנית: שתי צלעות ארוכות ושוות שנפגשות בחוד.' },
      effect: { en: 'A powerful spear thrown at the closest monster.', he: 'חנית חזקה שנזרקת על המפלצת הקרובה ביותר.' },
    },
    rockslide: {
      tag: 'tri_right', power: 1.6, color: '#b0957a', cd: 5, emoji: '🪨',
      name: { en: 'Rockslide', he: 'מפולת סלעים' },
      def: { en: 'A right triangle has one right angle (90°).', he: 'במשולש ישר זווית יש זווית ישרה אחת (90°).' },
      why: { en: 'A right triangle looks like a ramp. Boulders roll down the slope onto all the monsters!',
             he: 'משולש ישר זווית נראה כמו מדרון. סלעים מתגלגלים במורד ונופלים על כל המפלצות!' },
      effect: { en: 'Boulders hit every monster near you.', he: 'סלעים פוגעים בכל המפלצות שלידכם.' },
    },
    shards: {
      tag: 'tri_scalene', power: 1.5, color: '#d08cff', cd: 2, emoji: '💠',
      name: { en: 'Chaos Shards', he: 'רסיסי כאוס' },
      def: { en: 'A scalene triangle has 3 sides that are all different lengths.', he: 'במשולש שונה צלעות כל 3 הצלעות באורכים שונים.' },
      why: { en: 'Nothing matches in a scalene triangle, so its shards fly every which way!',
             he: 'שום דבר לא שווה במשולש שונה צלעות, ולכן הרסיסים שלו עפים לכל הכיוונים!' },
      effect: { en: '6 shards fly at random monsters near you.', he: '6 רסיסים עפים על מפלצות אקראיות שלידכם.' },
    },
    icecube: {
      tag: 'quad_square', power: 2.4, color: '#a8ecff', cd: 4, emoji: '🧊',
      name: { en: 'Ice Cube', he: 'קוביית קרח' },
      def: { en: 'A square has 4 equal sides and 4 right angles.', he: 'לריבוע יש 4 צלעות שוות ו-4 זוויות ישרות.' },
      why: { en: 'Every face of an ice cube is a square! Freeze a monster inside a block of ice.',
             he: 'כל פאה של קוביית קרח היא ריבוע! הקפיאו מפלצת בתוך גוש קרח.' },
      effect: { en: 'Freezes the closest monster for 5 seconds and hurts it.', he: 'מקפיא את המפלצת הקרובה ל-5 שניות ופוגע בה.' },
    },
    door: {
      tag: 'quad_rectangle', power: 2.1, color: '#c58bff', cd: 8, emoji: '🚪',
      name: { en: 'Banishing Door', he: 'דלת הגירוש' },
      def: { en: 'A rectangle has 4 right angles. Its opposite sides are equal and parallel. (A square is a special rectangle!)',
             he: 'למלבן יש 4 זוויות ישרות. הצלעות הנגדיות שלו שוות ומקבילות. (ריבוע הוא מלבן מיוחד!)' },
      why: { en: 'Doors are rectangles! Open a magic door and send a monster far, far away.',
             he: 'דלתות הן מלבנים! פתחו דלת קסומה ושלחו מפלצת רחוק רחוק.' },
      effect: { en: 'Sends the closest monster away. A boss takes big damage instead.', he: 'שולח את המפלצת הקרובה הרחק. בוס מקבל במקום זה נזק גדול.' },
    },
    diamond: {
      tag: 'quad_rhombus', power: 2.3, color: '#7ff6ff', cd: 4.5, emoji: '💎',
      name: { en: 'Diamond Lance', he: 'רומח היהלום' },
      def: { en: 'A rhombus has 4 equal sides. Its opposite sides are parallel, but its angles do not have to be right angles.',
             he: 'למעוין יש 4 צלעות שוות. הצלעות הנגדיות שלו מקבילות, אבל הזוויות שלו לא חייבות להיות ישרות.' },
      why: { en: 'A rhombus is the diamond shape ♦. Diamonds are the hardest gems, so this is the strongest attack!',
             he: 'מעוין הוא צורת היהלום ♦. יהלום הוא האבן הקשה ביותר, ולכן זו ההתקפה החזקה ביותר!' },
      effect: { en: 'Huge damage to the closest monster.', he: 'נזק עצום למפלצת הקרובה ביותר.' },
    },
    mirror: {
      tag: 'quad_parallelogram', power: 2.1, color: '#e8f0ff', cd: 9, emoji: '🪞',
      name: { en: 'Mirror Wall', he: 'קיר המראות' },
      def: { en: 'A parallelogram has 2 pairs of parallel sides, and its opposite sides are equal. (Rectangles, rhombuses and squares are parallelograms too!)',
             he: 'למקבילית יש 2 זוגות של צלעות מקבילות, והצלעות הנגדיות שלה שוות. (גם מלבן, מעוין וריבוע הם מקביליות!)' },
      why: { en: 'Its opposite sides are parallel, like two mirrors facing each other. Monster attacks bounce right back!',
             he: 'הצלעות הנגדיות שלה מקבילות, כמו שתי מראות זו מול זו. התקפות המפלצות קופצות חזרה אליהן!' },
      effect: { en: 'For 8 seconds, attacks bounce back at the monsters.', he: 'במשך 8 שניות, התקפות חוזרות אל המפלצות.' },
    },
    volcano: {
      tag: 'quad_trapezoid', power: 2.0, color: '#ff5a2a', cd: 6, emoji: '🌋',
      name: { en: 'Volcano', he: 'הר געש' },
      def: { en: 'A trapezoid has exactly one pair of parallel sides.', he: 'לטרפז יש בדיוק זוג אחד של צלעות מקבילות.' },
      why: { en: 'A trapezoid with its short side on top looks like a volcano. ERUPT!',
             he: 'טרפז שהצלע הקצרה שלו למעלה נראה כמו הר געש. התפרצות!' },
      effect: { en: 'Lava bursts under every monster near you.', he: 'לבה מתפרצת מתחת לכל המפלצות שלידכם.' },
    },
    // ---- level 5: Crystal Caverns ----
    thorns: {
      tag: 'tri_acute', power: 1.6, color: '#9bff5a', cd: 3, emoji: '🌵',
      name: { en: 'Thorn Burst', he: 'פרץ קוצים' },
      def: { en: 'An acute triangle has 3 acute angles: every angle is less than 90°.',
             he: 'במשולש חד זווית יש 3 זוויות חדות: כל זווית קטנה מ-90°.' },
      why: { en: 'All three corners are sharp, like three thorns!', he: 'כל שלוש הפינות חדות, כמו שלושה קוצים!' },
      effect: { en: 'Shoots sharp thorns at up to 3 monsters.', he: 'יורה קוצים חדים על עד 3 מפלצות.' },
    },
    wave: {
      tag: 'tri_obtuse', power: 1.6, color: '#4dc3ff', cd: 5, emoji: '🌊',
      name: { en: 'Tidal Wave', he: 'גל ענק' },
      def: { en: 'An obtuse triangle has one obtuse angle: more than 90°.', he: 'במשולש קהה זווית יש זווית קהה אחת: יותר מ-90°.' },
      why: { en: 'Its one wide-open corner spreads out like a big wave.', he: 'הפינה הרחבה שלו נפתחת לרווחה כמו גל גדול.' },
      effect: { en: 'A wave hits every monster near you and pushes them back.', he: 'גל פוגע בכל המפלצות שלידכם ודוחף אותן אחורה.' },
    },
    // ---- level 6: Storm Citadel ----
    crossfire: {
      tag: 'lines_intersecting', power: 1.2, color: '#ff9ad0', cd: 3, emoji: '✖️',
      name: { en: 'Crossfire', he: 'אש צולבת' },
      def: { en: 'Intersecting lines cross each other at one point. (Perpendicular lines are a special kind that cross at a right angle.)',
             he: 'ישרים נחתכים חוצים זה את זה בנקודה אחת. (ישרים מאונכים הם סוג מיוחד שנחתך בזווית ישרה.)' },
      why: { en: 'Two beams crossing make an X, and X marks the spot!', he: 'שתי קרניים שנחתכות יוצרות X, וה-X מסמן את המטרה!' },
      effect: { en: 'Two beams cross on the closest monster and hit it twice.', he: 'שתי קרניים נחתכות על המפלצת הקרובה ופוגעות בה פעמיים.' },
    },
    kite: {
      tag: 'quad_kite', power: 2.2, color: '#ffd24d', cd: 6, emoji: '🪁',
      name: { en: 'Storm Kite', he: 'עפיפון הסערה' },
      def: { en: 'A kite has two pairs of equal sides, and each pair of equal sides is next to each other.',
             he: 'לדלתון יש שני זוגות של צלעות שוות, וכל זוג של צלעות שוות נמצא זו ליד זו.' },
      why: { en: 'It is the shape of a real kite, and kites fly up into the storm clouds!', he: 'זו הצורה של עפיפון אמיתי, ועפיפונים עפים גבוה אל ענני הסערה!' },
      effect: { en: 'Calls lightning down on up to 3 monsters.', he: 'מוריד ברקים על עד 3 מפלצות.' },
    },
  };
  for (const id in SPELLS) SPELLS[id].id = id;
  SPELLS.quake.emoji = '💥';

  // ---------- shape icons (SVG, viewBox 0 0 100 100) ----------
  const P = (x, y) => ({ x, y });
  function tick(a, b, count) { // equal-side marks
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, l = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / l, uy = (b.y - a.y) / l, nx = -uy * 6, ny = ux * 6;
    let s = '';
    for (let i = 0; i < count; i++) {
      const o = (i - (count - 1) / 2) * 5;
      const cx = mx + ux * o, cy = my + uy * o;
      s += `<line x1="${cx - nx}" y1="${cy - ny}" x2="${cx + nx}" y2="${cy + ny}" class="mk"/>`;
    }
    return s;
  }
  function arrow(a, b, count) { // parallel marks ">"
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, l = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / l, uy = (b.y - a.y) / l, nx = -uy * 5, ny = ux * 5;
    let s = '';
    for (let i = 0; i < count; i++) {
      const cx = mx + ux * (i * 5 - (count - 1) * 2.5), cy = my + uy * (i * 5 - (count - 1) * 2.5);
      s += `<polyline points="${cx - ux * 5 + nx},${cy - uy * 5 + ny} ${cx},${cy} ${cx - ux * 5 - nx},${cy - uy * 5 - ny}" class="mk"/>`;
    }
    return s;
  }
  function rightMark(v, a, b, size = 9) {
    const la = Math.hypot(a.x - v.x, a.y - v.y), lb = Math.hypot(b.x - v.x, b.y - v.y);
    const ua = P((a.x - v.x) / la * size, (a.y - v.y) / la * size), ub = P((b.x - v.x) / lb * size, (b.y - v.y) / lb * size);
    return `<polyline points="${v.x + ua.x},${v.y + ua.y} ${v.x + ua.x + ub.x},${v.y + ua.y + ub.y} ${v.x + ub.x},${v.y + ub.y}" class="mk"/>`;
  }
  function arc(v, a, b, r = 14) {
    let a1 = Math.atan2(a.y - v.y, a.x - v.x), a2 = Math.atan2(b.y - v.y, b.x - v.x);
    let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const sweep = d > 0 ? 1 : 0;
    return `<path d="M${v.x + r * Math.cos(a1)},${v.y + r * Math.sin(a1)} A${r},${r} 0 0 ${sweep} ${v.x + r * Math.cos(a1 + d)},${v.y + r * Math.sin(a1 + d)}" class="mk"/>`;
  }
  const poly = pts => `<polygon points="${pts.map(p => p.x + ',' + p.y).join(' ')}" class="sh"/>`;
  const line = (a, b) => `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="sh"/>`;

  function iconBody(tag) {
    switch (tag) {
      case 'angle_acute': { const v = P(15, 80), a = P(88, 80), b = P(75, 22); return line(v, a) + line(v, b) + arc(v, a, b, 20) + `<circle cx="15" cy="80" r="3" class="dot"/>`; }
      case 'angle_right': { const v = P(20, 82), a = P(88, 82), b = P(20, 14); return line(v, a) + line(v, b) + rightMark(v, a, b, 12) + `<circle cx="20" cy="82" r="3" class="dot"/>`; }
      case 'angle_obtuse': { const v = P(52, 78), a = P(92, 78), b = P(12, 34); return line(v, a) + line(v, b) + arc(v, a, b, 16) + `<circle cx="52" cy="78" r="3" class="dot"/>`; }
      case 'angle_straight': { const v = P(50, 64), a = P(92, 64), b = P(8, 64); return line(v, a) + line(v, b) + arc(v, a, b, 16) + `<circle cx="50" cy="64" r="3.5" class="dot"/>`; }
      case 'lines_parallel': { const a = P(10, 34), b = P(90, 34), c = P(10, 68), d = P(90, 68); return line(a, b) + line(c, d) + arrow(a, b, 1) + arrow(c, d, 1); }
      case 'lines_perpendicular': { const c = P(50, 50); return line(P(50, 8), P(50, 92)) + line(P(8, 50), P(92, 50)) + rightMark(c, P(92, 50), P(50, 8), 10); }
      case 'tri_equilateral': { const p = [P(50, 12), P(90, 82), P(10, 82)]; return poly(p) + tick(p[0], p[1], 1) + tick(p[1], p[2], 1) + tick(p[2], p[0], 1); }
      case 'tri_isosceles': { const p = [P(50, 6), P(74, 90), P(26, 90)]; return poly(p) + tick(p[0], p[1], 1) + tick(p[2], p[0], 1); }
      case 'tri_right': { const p = [P(18, 14), P(18, 86), P(88, 86)]; return poly(p) + rightMark(p[1], p[0], p[2], 10); }
      case 'tri_scalene': { const p = [P(10, 84), P(92, 84), P(32, 24)]; return poly(p) + tick(p[0], p[1], 1) + tick(p[1], p[2], 2) + tick(p[2], p[0], 3); }
      case 'quad_square': { const p = [P(18, 18), P(82, 18), P(82, 82), P(18, 82)]; return poly(p) + [0, 1, 2, 3].map(i => tick(p[i], p[(i + 1) % 4], 1)).join('') + rightMark(p[3], p[2], p[0]); }
      case 'quad_rectangle': { const p = [P(8, 26), P(92, 26), P(92, 74), P(8, 74)]; return poly(p) + tick(p[0], p[1], 1) + tick(p[2], p[3], 1) + tick(p[1], p[2], 2) + tick(p[3], p[0], 2) + rightMark(p[3], p[2], p[0]); }
      case 'quad_rhombus': { const p = [P(50, 6), P(84, 50), P(50, 94), P(16, 50)]; return poly(p) + [0, 1, 2, 3].map(i => tick(p[i], p[(i + 1) % 4], 1)).join(''); }
      case 'quad_parallelogram': { const p = [P(30, 24), P(94, 24), P(70, 76), P(6, 76)]; return poly(p) + arrow(p[0], p[1], 1) + arrow(p[3], p[2], 1) + arrow(p[3], p[0], 2) + arrow(p[2], p[1], 2); }
      case 'quad_trapezoid': { const p = [P(32, 24), P(68, 24), P(92, 78), P(8, 78)]; return poly(p) + arrow(p[0], p[1], 1) + arrow(p[3], p[2], 1); }
      case 'tri_acute': { const p = [P(40, 12), P(90, 84), P(10, 84)]; return poly(p) + arc(p[0], p[1], p[2], 12) + arc(p[1], p[2], p[0], 12) + arc(p[2], p[0], p[1], 12); }
      case 'tri_obtuse': { const p = [P(30, 50), P(94, 80), P(6, 80)]; return poly(p) + arc(p[0], p[1], p[2], 10); }
      case 'lines_intersecting': return line(P(10, 20), P(90, 80)) + line(P(10, 70), P(90, 30)) + `<circle cx="50" cy="50" r="3.5" class="dot"/>`;
      case 'quad_kite': { const p = [P(50, 6), P(78, 36), P(50, 94), P(22, 36)]; return poly(p) + tick(p[0], p[1], 1) + tick(p[3], p[0], 1) + tick(p[1], p[2], 2) + tick(p[2], p[3], 2); }
    }
    return '';
  }
  function shapeIcon(tag, cls = '') {
    return `<svg class="shape-icon ${cls}" viewBox="0 0 100 100" aria-hidden="true">${iconBody(tag)}</svg>`;
  }

  GW.SPELLS = SPELLS;
  GW.shapeIcon = shapeIcon;
  GW.svgKit = { tick, arrow, rightMark, arc, poly, line, P };
  /** How strong a spell is. Shapes that are harder to draw make stronger spells
   * (an angle is 2 lines, a square needs 4 equal sides AND 4 right angles), and every
   * spell grows 20% stronger for each level after the one where it was learned. */
  GW.spellPower = (id, li) => {
    const lv = GW.LEVELS ? GW.LEVELS.findIndex(l => l.spells.includes(id)) : 0;
    return SPELLS[id].power * (1 + 0.2 * Math.max(0, (li || 0) - Math.max(0, lv)));
  };
  GW.powerStars = id => Math.min(5, Math.max(1, Math.round(SPELLS[id].power * 2)));
  GW.TAG_SPELL = {};
  for (const id in SPELLS) GW.TAG_SPELL[SPELLS[id].tag] = id;
})(window);
