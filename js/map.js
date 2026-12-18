/* GeoWizard – level layout. Builds a semi-open valley: a winding main path of
 * clearings joined by corridors (with puzzle gates), side paths that lead to
 * treasure, and scenery points around the edges. The walkable area is a union
 * of circles and thick segments, which is also what collision uses. */
(function (root) {
  'use strict';
  const GW = root.GW = root.GW || {};

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function segDist(px, pz, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    let t = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - ax - t * dx, pz - az - t * dz);
  }
  function crosses(x0, z0, x1, z1, ax, az, bx, bz) {
    const o = (px, pz, qx, qz, rx, rz) => Math.sign((qx - px) * (rz - pz) - (qz - pz) * (rx - px));
    return o(x0, z0, x1, z1, ax, az) !== o(x0, z0, x1, z1, bx, bz) &&
           o(ax, az, bx, bz, x0, z0) !== o(ax, az, bx, bz, x1, z1);
  }

  class GameMap {
    constructor() { this.shapes = []; this.gates = []; this.props = []; this.inner = []; }
    circle(x, z, r, tag) { const s = { t: 'c', x, z, r, tag }; this.shapes.push(s); return s; }
    seg(ax, az, bx, bz, w, tag) { const s = { t: 's', ax, az, bx, bz, w, tag }; this.shapes.push(s); return s; }
    // signed distance to the edge of the walkable area (negative = inside)
    edge(x, z, skip) {
      let best = Infinity;
      for (const s of this.shapes) {
        if (s === skip) continue;
        const d = s.t === 'c' ? Math.hypot(x - s.x, z - s.z) - s.r : segDist(x, z, s.ax, s.az, s.bx, s.bz) - s.w / 2;
        if (d < best) best = d;
      }
      return best;
    }
    inside(x, z, m = 0) { return this.edge(x, z) < -m; }
    blocked(x0, z0, x1, z1) {
      for (const g of this.gates) if (!g.open && crosses(x0, z0, x1, z1, g.ax, g.az, g.bx, g.bz)) return true;
      return false;
    }
    /** move a point by (dx,dz), sliding along walls; returns true if it moved */
    move(p, dx, dz, m = 0.4) {
      const tryTo = (nx, nz) => {
        if (this.inside(nx, nz, m) && !this.blocked(p.x, p.z, nx, nz)) { p.x = nx; p.z = nz; return true; }
        return false;
      };
      return tryTo(p.x + dx, p.z + dz) || tryTo(p.x + dx, p.z) || tryTo(p.x, p.z + dz);
    }
  }

  GW.buildMap = function (li) {
    const level = GW.LEVELS[li];
    const R = rng(1013 + li * 7919);
    const rr = (a, b) => a + R() * (b - a);
    const pick = a => a[Math.floor(R() * a.length)];
    const map = new GameMap();
    map.objectives = []; map.chests = []; map.potions = []; map.spawns = [];
    const ns = level.spells.length, nz = ns + (level.review || 0); // clearings before the boss
    const base = Math.PI; // the valley runs towards -z
    let h = base, cx = 0, cz = 0;
    const zones = [];
    const W = 7; // corridor width
    const S = 1.6; // map scale: bigger distances give more time to draw spells
    let nextR = null;

    for (let i = 0; i <= nz; i++) {
      const boss = i === nz;
      const r = nextR !== null ? nextR : 12 * S;
      const zone = { i, x: cx, z: cz, r, boss };
      zone.shape = map.circle(cx, cz, r, 'zone');
      zones.push(zone);
      if (i === 0) map.start = { x: cx - Math.sin(h) * (r - 3), z: cz - Math.cos(h) * (r - 3), yaw: h };
      if (boss) {
        map.objectives.push({ kind: 'boss', x: cx + Math.sin(h) * 3, z: cz + Math.cos(h) * 3, zone: i, r });
        break;
      }
      // shrine in the middle of the clearing (review clearings have none)
      if (i < ns) map.objectives.push({ kind: 'shrine', spell: level.spells[i], x: cx, z: cz, zone: i });
      // monsters on the far half of the clearing. At the very start of the game the player
      // has no spells yet, so those monsters wait on the path after the first shrine instead.
      const firstOfGame = li === 0 && i === 0;
      if (!firstOfGame) for (const k in level.zones[i]) for (let n = 0; n < level.zones[i][k]; n++) {
        const a = h + rr(-1.3, 1.3), d = rr(r * 0.45, r * 0.8);
        map.spawns.push({ kind: k, x: cx + Math.sin(a) * d, z: cz + Math.cos(a) * d, zone: i });
      }
      const firstSpawns = [];
      if (firstOfGame) for (const k in level.zones[i]) for (let n = 0; n < level.zones[i][k]; n++) firstSpawns.push(k);
      if (R() < 0.6) map.potions.push({ x: cx + rr(-r / 2, r / 2), z: cz + rr(-r / 2, r / 2) });
      // corridor to the next clearing, with a gate in it
      const nh = Math.max(base - 0.7, Math.min(base + 0.7, h + rr(-0.6, 0.6)));
      const fx = Math.sin(nh), fz = Math.cos(nh);
      const L = rr(22, 28) * S, r2 = (i + 1 === nz ? 17 : rr(10, 13)) * S;
      nextR = r2;
      const nx = cx + fx * (r + L + r2), nzz = cz + fz * (r + L + r2);
      map.seg(cx + fx * (r - 2), cz + fz * (r - 2), nx - fx * (r2 - 2), nzz - fz * (r2 - 2), W, 'path');
      const gx = cx + fx * (r + L * 0.6), gz = cz + fz * (r + L * 0.6), half = W / 2 + 0.8;
      const gate = { kind: 'gate', x: gx, z: gz, yaw: nh, zone: i, open: false,
        ax: gx - fz * half, az: gz + fx * half, bx: gx + fz * half, bz: gz - fx * half,
        focus: i + 1 === nz || i >= ns ? 'mixed' : level.spells[i], last: i + 1 === nz };
      map.gates.push(gate);
      // the first monsters of the game: on the path between the first shrine and the first gate,
      // and they only show up after the player has learned the first spell (see game.js)
      firstSpawns.forEach((k, n) => {
        const t = 0.15 + 0.2 * n / Math.max(1, firstSpawns.length - 1), off = (n % 2 ? 1 : -1) * 1.2;
        map.spawns.push({ kind: k, x: cx + fx * (r + L * t) + fz * off, z: cz + fz * (r + L * t) - fx * off, zone: i, afterShrine: true });
      });
      map.objectives.push(gate);
      if (R() < 0.5 && !(li === 0 && i === 0)) {
        const t = rr(0.15, 0.35);
        map.spawns.push({ kind: pick(level.pockets), x: cx + fx * (r + L * t), z: cz + fz * (r + L * t), zone: i });
      }
      zone.exitH = nh;
      h = nh; cx = nx; cz = nzz;
    }

    // side paths: each leads to a small clearing with a chest (and maybe a guard)
    const mainShapes = map.shapes.slice();
    const facts = (GW.FACTS && GW.FACTS[level.subject]) || [];
    let factIdx = 0;
    for (const z of zones) {
      if (z.boss) continue;
      const tries = z.i === 0 ? 1 : 2;
      for (let k = 0; k < tries; k++) {
        for (let attempt = 0; attempt < 6; attempt++) {
          const side = R() < 0.5 ? -1 : 1;
          const dirH = (z.exitH || base) + side * (Math.PI / 2 + rr(-0.5, 0.4));
          const dx = Math.sin(dirH), dz = Math.cos(dirH);
          const len = rr(9, 16) * S, pr = rr(4.5, 6.5) * S;
          const px = z.x + dx * (z.r + len + pr), pz = z.z + dz * (z.r + len + pr);
          // the side path must not touch any other part of the valley (no shortcuts past gates)
          let ok = true;
          for (let s = 0; s <= 10 && ok; s++) {
            const tt = s / 10, qx = z.x + dx * (z.r + 1 + (len + pr) * tt), qz = z.z + dz * (z.r + 1 + (len + pr) * tt);
            for (const sh of map.shapes) {
              if (sh === z.shape) continue;
              const d = sh.t === 'c' ? Math.hypot(qx - sh.x, qz - sh.z) - sh.r : segDist(qx, qz, sh.ax, sh.az, sh.bx, sh.bz) - sh.w / 2;
              if (d < (s === 10 ? pr + 9 : 9)) { ok = false; break; }
            }
          }
          if (!ok) continue;
          map.seg(z.x + dx * (z.r - 2), z.z + dz * (z.r - 2), px, pz, 4, 'side');
          map.circle(px, pz, pr, 'pocket');
          map.chests.push({ x: px + dx * (pr * 0.4), z: pz + dz * (pr * 0.4), yaw: dirH + Math.PI, gems: 3 + Math.floor(R() * 4),
            fact: facts.length ? facts[factIdx++ % facts.length] : null });
          if (R() < 0.55 && !(li === 0 && z.i === 0)) map.spawns.push({ kind: pick(level.pockets), x: px - dx * 1.5, z: pz - dz * 1.5, zone: z.i });
          if (R() < 0.4) map.potions.push({ x: px - dz * 2, z: pz + dx * 2 });
          break;
        }
      }
    }
    void mainShapes;

    // scenery: rings of props just outside the edges, plus big far-away props
    const seen = new Set();
    const addProp = (x, z, kind, s) => {
      const key = Math.round(x / 1.6) + ',' + Math.round(z / 1.6);
      if (seen.has(key)) return;
      seen.add(key);
      map.props.push({ x, z, kind, s, rot: R() * Math.PI * 2, v: R() });
    };
    for (const sh of map.shapes) {
      const ring = (x, z, off) => { if (map.edge(x, z) > 0.9) addProp(x, z, off > 3 ? 'edge2' : 'edge', rr(0.8, 1.3)); };
      if (sh.t === 'c') {
        const n = Math.ceil(2 * Math.PI * sh.r / 2.0);
        for (let k = 0; k < n; k++) {
          const a = k / n * Math.PI * 2;
          for (const off of [1.5, 4]) {
            const d = sh.r + off + R() * 1.2;
            ring(sh.x + Math.sin(a) * d, sh.z + Math.cos(a) * d, off);
          }
        }
      } else {
        const L = Math.hypot(sh.bx - sh.ax, sh.bz - sh.az), ux = (sh.bx - sh.ax) / L, uz = (sh.bz - sh.az) / L;
        for (let d = 0; d <= L; d += 2.0) for (const side of [-1, 1]) for (const off of [1.5, 4]) {
          const o = sh.w / 2 + off + R() * 1.2;
          ring(sh.ax + ux * d - uz * o * side, sh.az + uz * d + ux * o * side, off);
        }
      }
    }
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const sh of map.shapes) {
      const pts = sh.t === 'c' ? [[sh.x - sh.r, sh.z - sh.r], [sh.x + sh.r, sh.z + sh.r]] : [[sh.ax, sh.az], [sh.bx, sh.bz]];
      for (const [x, z] of pts) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
    }
    map.bounds = { minX, maxX, minZ, maxZ };
    for (let k = 0; k < 900; k++) {
      const x = rr(minX - 48, maxX + 48), z = rr(minZ - 48, maxZ + 48);
      const e = map.edge(x, z);
      if (e > 7) addProp(x, z, e > 16 ? 'far2' : 'far', rr(1.2, 2.2));
    }
    // small decorations on the walkable ground (no collision)
    for (const sh of map.shapes) {
      if (sh.t !== 'c') continue;
      for (let k = 0; k < sh.r * 1.5; k++) {
        const a = R() * Math.PI * 2, d = Math.sqrt(R()) * (sh.r - 1);
        map.inner.push({ x: sh.x + Math.sin(a) * d, z: sh.z + Math.cos(a) * d, rot: R() * 6, v: R() });
      }
    }
    map.zones = zones;
    return map;
  };
  GW.GameMap = GameMap;
})(window);
