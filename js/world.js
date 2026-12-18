/* GeoWizard – the 3D world: the valley scenery, shrines, gates, chests,
 * camera (third / first person), particles and spell effects. */
(function (root) {
  'use strict';
  const GW = root.GW = root.GW || {};
  const T = root.THREE;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const rand = (a, b) => a + Math.random() * (b - a);
  const mat = (color, extra) => new T.MeshStandardMaterial(Object.assign({ color, flatShading: true, roughness: 0.9 }, extra));
  const glowMat = (color, opacity = 1) => new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });

  const THEMES = {
    forest: { sky: 0x9fd8f5, fog: 0xb9e3d6, ground: 0x4f8f3f, path: 0xa88a5a, inner: [0xff6b8a, 0xffe14d, 0xffffff, 0x7fc8ff], hemi: [0xe8f6ff, 0x3a5a2a, 1.0], sun: 0.85 },
    canyon: { sky: 0xf7c08a, fog: 0xf0b884, ground: 0xb8693a, path: 0xe0b07a, inner: [0x8a4a28, 0xa8602e, 0x6b8a3a], hemi: [0xffe8cc, 0x7a3a1a, 1.0], sun: 0.9 },
    peaks:  { sky: 0xb8d6f2, fog: 0xd8e8f6, ground: 0xdfe9f3, path: 0xc0d0e2, inner: [0xffffff, 0x9fe8ff, 0xb8c8d8], hemi: [0xffffff, 0x8aa0b8, 1.0], sun: 0.75 },
    cave:   { sky: 0x1a1530, fog: 0x2a2245, ground: 0x463c5e, path: 0x7a6f99, inner: [0xb07dff, 0x7ff6ff, 0xff7ac8], hemi: [0xc8b8ff, 0x2a2040, 0.95], sun: 0.55 },
    storm:  { sky: 0x58627a, fog: 0x6c778c, ground: 0x4f5a52, path: 0x8f948a, inner: [0xffe27a, 0xd8e0ea, 0x9aa4b0], hemi: [0xdde6f0, 0x3a4038, 0.95], sun: 0.6 },
    castle: { sky: 0x2c2552, fog: 0x3a2f63, ground: 0x3d3a55, path: 0x6c6888, inner: [0x8a86a8, 0x5e5a7a, 0xffa030], hemi: [0x9a8cff, 0x2a2240, 0.9], sun: 0.5 },
  };

  // Lines of each shape's emblem (0..100 coordinates, like the HUD icons)
  const EMBLEM = {
    angle_acute: [[[88, 80], [15, 80], [75, 22]]],
    angle_right: [[[88, 82], [20, 82], [20, 14]]],
    angle_obtuse: [[[92, 78], [52, 78], [12, 34]]],
    angle_straight: [[[8, 64], [92, 64]]],
    lines_parallel: [[[10, 34], [90, 34]], [[10, 68], [90, 68]]],
    lines_perpendicular: [[[50, 8], [50, 92]], [[8, 50], [92, 50]]],
    tri_equilateral: [[[50, 12], [90, 82], [10, 82], [50, 12]]],
    tri_isosceles: [[[50, 6], [74, 90], [26, 90], [50, 6]]],
    tri_right: [[[18, 14], [18, 86], [88, 86], [18, 14]]],
    tri_scalene: [[[10, 84], [92, 84], [32, 24], [10, 84]]],
    quad_square: [[[18, 18], [82, 18], [82, 82], [18, 82], [18, 18]]],
    quad_rectangle: [[[8, 26], [92, 26], [92, 74], [8, 74], [8, 26]]],
    quad_rhombus: [[[50, 6], [84, 50], [50, 94], [16, 50], [50, 6]]],
    quad_parallelogram: [[[30, 24], [94, 24], [70, 76], [6, 76], [30, 24]]],
    quad_trapezoid: [[[32, 24], [68, 24], [92, 78], [8, 78], [32, 24]]],
    tri_acute: [[[40, 12], [90, 84], [10, 84], [40, 12]]],
    tri_obtuse: [[[30, 50], [94, 80], [6, 80], [30, 50]]],
    lines_intersecting: [[[10, 20], [90, 80]], [[10, 70], [90, 30]]],
    quad_kite: [[[50, 6], [78, 36], [50, 94], [22, 36], [50, 6]]],
    mixed: [[[50, 8], [61, 38], [94, 38], [67, 58], [78, 90], [50, 70], [22, 90], [33, 58], [6, 38], [39, 38], [50, 8]]],
  };

  class World {
    constructor(container) {
      this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, 2));
      container.appendChild(this.renderer.domElement);
      this.scene = new T.Scene();
      this.camera = new T.PerspectiveCamera(65, 1, 0.1, 400);
      this.camera.position.set(0, 1.6, 0);
      this.scene.add(this.camera);
      this.hemi = new T.HemisphereLight(0xffffff, 0x444444, 1);
      this.sun = new T.DirectionalLight(0xffffff, 0.8);
      this.sun.position.set(6, 12, 4);
      this.scene.add(this.hemi, this.sun);
      this.levelGroup = new T.Group();
      this.scene.add(this.levelGroup);
      this.fx = [];
      this.animated = [];
      this.time = 0;
      this.shake = 0;
      this.mode = 'menu';      // menu | preview | play
      this.camMode = 'third';  // third | first
      this.staffKick = 0;
      this.camPos = V(0, 3, 5); this.camLook = V();
      this._buildStaff();
      this._buildParticles();
      this._buildTargetRing();
      this._buildBeacon();
      this.resize();
      root.addEventListener('resize', () => this.resize());
    }

    resize() {
      const w = root.innerWidth, h = root.innerHeight;
      this.renderer.setSize(w, h);
      this.camera.aspect = w / h;
      this.camera.fov = w < h ? 78 : 62;
      this.camera.updateProjectionMatrix();
      this.width = w; this.height = h;
      if (this.staffBase) this.staffBase.x = w < h ? 0.22 : 0.42;
    }

    // ---------------- level building ----------------
    buildLevel(map, theme) {
      const th = THEMES[theme] || THEMES.forest;
      this.themeName = theme; this.map = map;
      for (const c of [...this.levelGroup.children]) this.levelGroup.remove(c);
      this.animated = [];
      this.scene.background = new T.Color(th.sky);
      this.scene.fog = new T.Fog(th.fog, 32, 135);
      this.hemi.color.setHex(th.hemi[0]); this.hemi.groundColor.setHex(th.hemi[1]); this.hemi.intensity = th.hemi[2];
      this.sun.intensity = th.sun;
      const g = this.levelGroup, b = map.bounds;
      const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
      const ground = new T.Mesh(new T.PlaneGeometry(b.maxX - b.minX + 260, b.maxZ - b.minZ + 260), mat(th.ground));
      ground.rotation.x = -Math.PI / 2; ground.position.set(cx, 0, cz); g.add(ground);
      // the walkable valley floor, slightly lighter so the way is easy to see
      const pathM = mat(th.path);
      for (const s of map.shapes) {
        let m;
        if (s.t === 'c') { m = new T.Mesh(new T.CircleGeometry(s.r, 40), pathM); m.position.set(s.x, 0.02, s.z); }
        else {
          const L = Math.hypot(s.bx - s.ax, s.bz - s.az);
          m = new T.Mesh(new T.PlaneGeometry(s.w, L), pathM);
          m.position.set((s.ax + s.bx) / 2, 0.025, (s.az + s.bz) / 2);
          m.rotation.z = -Math.atan2(s.bx - s.ax, s.bz - s.az);
        }
        m.rotation.x = -Math.PI / 2;
        g.add(m);
      }
      this._props(map, theme, th);
      this._objects(map);
      this._ambience(map, theme);
    }

    _species(theme) {
      const P = (geo, color, x, y, z, extra) => ({ geo, m: mat(color, extra), x, y, z });
      const pine = (sc, tip) => [P(new T.CylinderGeometry(0.2, 0.3, 1.4, 6), 0x6b4a2b, 0, 0.7, 0),
        P(new T.ConeGeometry(1.4, 1.8, 7), 0x2f7d32, 0, 1.9, 0), P(new T.ConeGeometry(1.05, 1.5, 7), 0x3f9a3a, 0, 2.8, 0),
        P(new T.ConeGeometry(0.7, 1.2, 7), tip || 0x24692a, 0, 3.6, 0)].map(p => (p.sc = sc, p));
      switch (theme) {
        case 'canyon': return {
          edge: [[P(new T.DodecahedronGeometry(1.3, 0), 0xa8562e, 0, 0.7, 0)], [P(new T.CylinderGeometry(1.1, 1.5, 5, 7), 0xb5562e, 0, 2.5, 0), P(new T.CylinderGeometry(1.2, 1.1, 0.5, 7), 0xe8a060, 0, 5.2, 0)],
                 [P(new T.CylinderGeometry(0.25, 0.28, 2.2, 7), 0x4f8a3a, 0, 1.1, 0), P(new T.CylinderGeometry(0.16, 0.16, 0.8, 6), 0x4f8a3a, 0.4, 1.4, 0)]],
          edge2: [[P(new T.CylinderGeometry(1.6, 2.2, 8, 7), 0x9a4a28, 0, 4, 0)], [P(new T.DodecahedronGeometry(1.8, 0), 0xd27a42, 0, 1, 0)]],
          far: [[P(new T.CylinderGeometry(3, 3.8, 10, 7), 0xb5562e, 0, 5, 0), P(new T.CylinderGeometry(3.2, 3, 0.8, 7), 0xe8a060, 0, 10.3, 0)]],
          far2: [[P(new T.CylinderGeometry(5, 6, 18, 7), 0xa04a2a, 0, 9, 0), P(new T.CylinderGeometry(5.3, 5, 1, 7), 0xe8a060, 0, 18.4, 0)]],
          inner: P(new T.DodecahedronGeometry(0.18, 0), 0x8a4a28, 0, 0.1, 0),
        };
        case 'peaks': return {
          edge: [pine(1, 0xffffff), [P(new T.DodecahedronGeometry(1.1, 0), 0x8796a8, 0, 0.6, 0)], [P(new T.OctahedronGeometry(0.6, 0), 0x9fe8ff, 0, 1.2, 0, { emissive: 0x3aa0d0, emissiveIntensity: 0.5 })]],
          edge2: [pine(1.3, 0xffffff), [P(new T.ConeGeometry(2.5, 5, 4), 0x8796a8, 0, 2.5, 0)]],
          far: [pine(2, 0xffffff), [P(new T.ConeGeometry(5, 10, 4), 0x8796a8, 0, 5, 0), P(new T.ConeGeometry(1.8, 3.6, 4), 0xffffff, 0, 8.2, 0)]],
          far2: [[P(new T.ConeGeometry(10, 24, 4), 0x7d8ca0, 0, 12, 0), P(new T.ConeGeometry(3.6, 8.6, 4), 0xffffff, 0, 19.7, 0)]],
          inner: P(new T.SphereGeometry(0.3, 6, 4), 0xffffff, 0, 0, 0),
        };
        case 'cave': {
          const cry = (c, e) => ({ emissive: e || c, emissiveIntensity: 0.55, roughness: 0.25 });
          return {
            edge: [[P(new T.OctahedronGeometry(0.7, 0), 0xb07dff, 0, 1.4, 0, cry(0xb07dff, 0x6a2fd0)), P(new T.OctahedronGeometry(0.45, 0), 0x7ff6ff, 0.6, 0.8, 0.2, cry(0x7ff6ff, 0x2a8ab0))],
                   [P(new T.DodecahedronGeometry(1.2, 0), 0x3d3358, 0, 0.6, 0)],
                   [P(new T.ConeGeometry(0.8, 3.5, 6), 0x4a3d66, 0, 1.75, 0)]],
            edge2: [[P(new T.ConeGeometry(1.4, 6, 6), 0x3d3358, 0, 3, 0)], [P(new T.OctahedronGeometry(1.2, 0), 0xff7ac8, 0, 2.2, 0, cry(0xff7ac8, 0xa02a7a))]],
            far: [[P(new T.ConeGeometry(3, 14, 6), 0x2f2848, 0, 7, 0)], [P(new T.OctahedronGeometry(2.4, 0), 0x7ff6ff, 0, 4, 0, cry(0x7ff6ff, 0x2a6a9a))]],
            far2: [[P(new T.ConeGeometry(6, 26, 6), 0x241f3a, 0, 13, 0)]],
            inner: P(new T.OctahedronGeometry(0.16, 0), 0xb07dff, 0, 0.12, 0, cry(0xb07dff)),
          };
        }
        case 'storm': return {
          edge: [[P(new T.DodecahedronGeometry(1.2, 0), 0x5c6660, 0, 0.6, 0)],
                 [P(new T.CylinderGeometry(0.55, 0.65, 4, 8), 0xa8aca4, 0, 2, 0), P(new T.BoxGeometry(1.5, 0.35, 1.5), 0xa8aca4, 0, 4.1, 0)],
                 [P(new T.CylinderGeometry(0.55, 0.65, 1.8, 8), 0x9a9e96, 0, 0.9, 0)]],
          edge2: [[P(new T.BoxGeometry(2.4, 7, 2.4), 0x6a706c, 0, 3.5, 0), P(new T.ConeGeometry(1.9, 2, 4), 0x3a4152, 0, 8, 0)]],
          far: [[P(new T.CylinderGeometry(2.5, 2.8, 16, 8), 0x6a706c, 0, 8, 0), P(new T.ConeGeometry(3.2, 5, 8), 0x3a4152, 0, 18.5, 0)]],
          far2: [[P(new T.ConeGeometry(9, 22, 5), 0x4a5248, 0, 11, 0)]],
          inner: P(new T.DodecahedronGeometry(0.15, 0), 0x9aa4b0, 0, 0.1, 0),
        };
        case 'castle': return {
          edge: [[P(new T.BoxGeometry(2.2, 6, 2.2), 0x5e5a7a, 0, 3, 0), P(new T.BoxGeometry(0.8, 0.8, 0.8), 0x5e5a7a, 0, 6.4, 0)],
                 [P(new T.BoxGeometry(1.2, 7, 1.2), 0x3d3a55, 0, 3.5, 0), P(new T.ConeGeometry(0.25, 0.5, 6), 0xffa030, 0, 7.3, 0, { emissive: 0xff8a20, emissiveIntensity: 1 })]],
          edge2: [[P(new T.BoxGeometry(2.4, 8, 2.4), 0x4c4866, 0, 4, 0)]],
          far: [[P(new T.CylinderGeometry(2.5, 2.8, 14, 8), 0x5e5a7a, 0, 7, 0), P(new T.ConeGeometry(3.2, 5, 8), 0x6b2fa0, 0, 16.5, 0)]],
          far2: [[P(new T.CylinderGeometry(4, 4.4, 22, 8), 0x4c4866, 0, 11, 0), P(new T.ConeGeometry(5, 8, 8), 0x8a1f3a, 0, 26, 0)]],
          inner: P(new T.BoxGeometry(0.5, 0.08, 0.5), 0x8a86a8, 0, 0.04, 0),
        };
        default: return {
          edge: [pine(1), [P(new T.CylinderGeometry(0.25, 0.35, 2, 6), 0x6b4a2b, 0, 1, 0), P(new T.IcosahedronGeometry(1.6, 0), 0x3f9a3a, 0, 3, 0)], [P(new T.IcosahedronGeometry(0.9, 0), 0x2f7d32, 0, 0.5, 0)]],
          edge2: [pine(1.3), [P(new T.CylinderGeometry(0.3, 0.4, 2.4, 6), 0x6b4a2b, 0, 1.2, 0), P(new T.IcosahedronGeometry(2, 0), 0x2f7d32, 0, 3.6, 0)]],
          far: [pine(2)],
          far2: [pine(3)],
          inner: P(new T.ConeGeometry(0.12, 0.3, 5), 0xffffff, 0, 0.15, 0),
        };
      }
    }
    _props(map, theme, th) {
      const sp = this._species(theme);
      const bins = new Map(); // part -> matrices
      const m4 = new T.Matrix4(), part = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0);
      for (const p of map.props) {
        const list = sp[p.kind] || sp.edge;
        const parts = list[Math.floor(p.v * list.length)];
        const sc = p.s * (parts[0].sc || 1);
        q.setFromAxisAngle(up, p.rot);
        m4.compose(V(p.x, 0, p.z), q, V(sc, sc * (0.85 + p.v * 0.3), sc));
        for (const pt of parts) {
          part.makeTranslation(pt.x, pt.y, pt.z).premultiply(m4);
          if (!bins.has(pt)) bins.set(pt, []);
          bins.get(pt).push(part.clone());
        }
      }
      for (const [pt, ms] of bins) {
        const im = new T.InstancedMesh(pt.geo, pt.m, ms.length);
        ms.forEach((m, i) => im.setMatrixAt(i, m));
        im.instanceMatrix.needsUpdate = true;
        this.levelGroup.add(im);
      }
      // small decorations on the floor, in a few colours
      const inner = sp.inner, cols = th.inner;
      cols.forEach((c, ci) => {
        const pts = map.inner.filter((_, i) => i % cols.length === ci);
        if (!pts.length) return;
        const im = new T.InstancedMesh(inner.geo, mat(c), pts.length);
        pts.forEach((p, i) => { q.setFromAxisAngle(up, p.rot); m4.compose(V(p.x, inner.y, p.z), q, V(1, 1, 1)); im.setMatrixAt(i, m4); });
        this.levelGroup.add(im);
      });
    }

    emblem(tag, color = 0xffe27a, size = 2) {
      const grp = new T.Group(), m = glowMat(color);
      for (const line of EMBLEM[tag] || EMBLEM.mixed) {
        for (let i = 1; i < line.length; i++) {
          const a = V((line[i - 1][0] - 50) / 50 * size / 2, (50 - line[i - 1][1]) / 50 * size / 2, 0);
          const b = V((line[i][0] - 50) / 50 * size / 2, (50 - line[i][1]) / 50 * size / 2, 0);
          const bar = new T.Mesh(new T.BoxGeometry(0.09, 0.09, a.distanceTo(b) + 0.09), m);
          bar.position.copy(a).lerp(b, 0.5); bar.lookAt(b); grp.add(bar);
        }
      }
      grp.userData.mat = m;
      return grp;
    }

    _objects(map) {
      const g = this.levelGroup;
      const stone = mat(0x8a86a0), dark = mat(0x4c4866), gold = mat(0xe8c23a, { metalness: 0.5, roughness: 0.4 });
      for (const o of map.objectives) {
        if (o.kind === 'shrine') {
          const s = new T.Group(); s.position.set(o.x, 0, o.z);
          s.add(Object.assign(new T.Mesh(new T.CylinderGeometry(1.5, 1.8, 0.4, 6), dark), {}));
          const ped = new T.Mesh(new T.CylinderGeometry(0.55, 0.75, 1.1, 6), stone); ped.position.y = 0.95; s.add(ped);
          const top = new T.Mesh(new T.CylinderGeometry(0.85, 0.7, 0.2, 6), stone); top.position.y = 1.6; s.add(top);
          const tag = GW.SPELLS[o.spell].tag, col = new T.Color(GW.SPELLS[o.spell].color).getHex();
          const em = this.emblem(tag, col, 1.6); em.position.y = 3; s.add(em);
          const ring = new T.Mesh(new T.TorusGeometry(1.1, 0.05, 6, 30), glowMat(col, 0.8)); ring.position.y = 3; s.add(ring);
          g.add(s);
          o.mesh = s; o.emblem = em; o.ring = ring;
          this.animated.push(t => { em.rotation.y = t * 1.2; ring.rotation.x = t * 0.8; ring.rotation.y = t * 0.5; em.position.y = 3 + Math.sin(t * 2) * 0.15; });
        } else if (o.kind === 'gate') {
          const gt = new T.Group(); gt.position.set(o.x, 0, o.z); gt.rotation.y = o.yaw;
          const half = Math.hypot(o.bx - o.ax, o.bz - o.az) / 2;
          for (const s of [-1, 1]) {
            const p = new T.Mesh(new T.BoxGeometry(1.1, 5.4, 1.1), stone); p.position.set(s * half, 2.7, 0); gt.add(p);
            const cap = new T.Mesh(new T.ConeGeometry(0.85, 0.9, 4), dark); cap.position.set(s * half, 5.85, 0); cap.rotation.y = Math.PI / 4; gt.add(cap);
          }
          const beam = new T.Mesh(new T.BoxGeometry(half * 2 + 1.2, 0.7, 0.9), dark); beam.position.y = 5.2; gt.add(beam);
          const barM = new T.MeshBasicMaterial({ color: 0xb07dff, transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false });
          const bar = new T.Mesh(new T.PlaneGeometry(half * 2 - 1, 4.85), barM); bar.position.y = 2.42; gt.add(bar);
          const tag = o.focus === 'mixed' ? 'mixed' : GW.SPELLS[o.focus].tag;
          const em = this.emblem(tag, 0xffe27a, 1.6); em.position.set(0, 2.6, 0.05); gt.add(em);
          const em2 = this.emblem(tag, 0xffe27a, 1.6); em2.position.set(0, 2.6, -0.05); em2.rotation.y = Math.PI; gt.add(em2);
          g.add(gt);
          o.mesh = gt; o.barrier = bar; o.emblems = [em, em2];
          this.animated.push(t => { if (!o.open) { barM.opacity = 0.38 + Math.sin(t * 3) * 0.1; em.position.y = em2.position.y = 2.6 + Math.sin(t * 2) * 0.1; } });
        } else if (o.kind === 'boss') {
          // a ring of standing stones around the arena centre
          for (let k = 0; k < 8; k++) {
            const a = k / 8 * Math.PI * 2, st = new T.Mesh(new T.BoxGeometry(1, 3.4, 0.6), dark);
            st.position.set(o.x + Math.sin(a) * (o.r - 1.5), 1.7, o.z + Math.cos(a) * (o.r - 1.5)); st.rotation.y = a; g.add(st);
          }
        }
      }
      for (const c of map.chests) {
        const ch = new T.Group(); ch.position.set(c.x, 0, c.z); ch.rotation.y = c.yaw;
        const wood = mat(0x8a5a2b);
        const base = new T.Mesh(new T.BoxGeometry(1.0, 0.55, 0.65), wood); base.position.y = 0.28; ch.add(base);
        for (const x of [-0.35, 0.35]) { const band = new T.Mesh(new T.BoxGeometry(0.08, 0.57, 0.67), gold); band.position.set(x, 0.28, 0); ch.add(band); }
        const lid = new T.Group(); lid.position.set(0, 0.55, -0.32); ch.add(lid);
        const lt = new T.Mesh(new T.CylinderGeometry(0.33, 0.33, 1.0, 10, 1, false, 0, Math.PI), wood);
        lt.rotation.z = Math.PI / 2; lt.position.z = 0.32; lid.add(lt);
        const lock = new T.Mesh(new T.BoxGeometry(0.14, 0.16, 0.06), gold); lock.position.set(0, 0.5, 0.34); ch.add(lock);
        g.add(ch);
        c.mesh = ch; c.lid = lid;
      }
      for (const p of map.potions) {
        const pg = new T.Group(); pg.position.set(p.x, 0.6, p.z);
        pg.add(new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshStandardMaterial({ color: 0xff4d6d, emissive: 0xb0123a, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 })));
        const neck = new T.Mesh(new T.CylinderGeometry(0.07, 0.08, 0.18, 8), mat(0xddeeff)); neck.position.y = 0.26; pg.add(neck);
        const cork = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.08, 6), mat(0x8a5a2b)); cork.position.y = 0.38; pg.add(cork);
        g.add(pg); p.mesh = pg;
        const ph = Math.random() * 6;
        this.animated.push(t => { pg.position.y = 0.6 + Math.sin(t * 2 + ph) * 0.12; pg.rotation.y = t; });
      }
    }
    _ambience(map, theme) {
      const g = this.levelGroup;
      const col = { forest: 0xfff27a, canyon: 0xffd08a, peaks: 0xffffff, castle: 0xd8a0ff, cave: 0x9fe8ff, storm: 0xfff27a }[theme] || 0xffffff;
      const m = glowMat(col, 0.9), geo = new T.SphereGeometry(theme === 'peaks' ? 0.05 : 0.06, 5, 4);
      const pts = map.inner.filter((_, i) => i % 3 === 0).slice(0, 60);
      for (const p of pts) {
        const f = new T.Mesh(geo, m), ph = p.rot;
        g.add(f);
        if (theme === 'peaks') this.animated.push(t => f.position.set(p.x + Math.sin(t + ph) * 0.5, 8 - ((t * 0.9 + ph * 2) % 8), p.z));
        else this.animated.push(t => f.position.set(p.x + Math.sin(t * 0.7 + ph) * 0.8, 1.2 + Math.sin(t * 1.3 + ph) * 0.5, p.z + Math.cos(t * 0.5 + ph) * 0.8));
      }
      if (theme === 'castle') {
        const moon = new T.Mesh(new T.SphereGeometry(8, 16, 12), new T.MeshBasicMaterial({ color: 0xf2ecd0, fog: false }));
        g.add(moon);
        this.animated.push(() => moon.position.set(this.camera.position.x - 60, 70, this.camera.position.z - 160));
      }
      // floating geometric runes high over the valley
      const rm = new T.MeshBasicMaterial({ color: 0xffe27a, wireframe: true, transparent: true, opacity: 0.5 });
      const rgeo = { forest: new T.TetrahedronGeometry(1.3), canyon: new T.OctahedronGeometry(1.3), peaks: new T.TetrahedronGeometry(1.5), castle: new T.BoxGeometry(1.7, 1.7, 1.7),
        cave: new T.OctahedronGeometry(1.5), storm: new T.TetrahedronGeometry(1.6) }[theme] || new T.TetrahedronGeometry(1.3);
      if (theme === 'storm') {
        // a lightning flash every few seconds
        const base = new T.Color(THEMES.storm.sky), flash = new T.Color(0xe8f0ff), hemiI = THEMES.storm.hemi[2];
        let next = 4, f = 0;
        this.animated.push(t => {
          if (t > next) { f = 1; next = t + 4 + Math.random() * 6; }
          f = Math.max(0, f - 0.06);
          const k = f > 0.7 || (f > 0.3 && f < 0.45) ? 1 : 0;
          this.scene.background.copy(base).lerp(flash, k * 0.7);
          this.hemi.intensity = hemiI + k * 0.6;
        });
      }
      map.zones.forEach((z, i) => {
        const r = new T.Mesh(rgeo, rm), y = 10 + (i % 3) * 2;
        r.position.set(z.x + (i % 2 ? 8 : -8), y, z.z); g.add(r);
        this.animated.push(t => { r.rotation.x = t * 0.3 + i; r.rotation.y = t * 0.4; r.position.y = y + Math.sin(t + i) * 0.6; });
      });
    }

    openGate(o) {
      o.open = true;
      let t = 0;
      this.burst(V(o.x, 2.5, o.z), 0xb07dff, 50, 5, 0.5, 1);
      this.addFx(dt => {
        t += dt;
        const k = Math.min(1, t / 1.2);
        o.barrier.material.opacity = 0.45 * (1 - k);
        o.barrier.scale.y = 1 - k; o.barrier.position.y = 2.42 * (1 - k);
        for (const e of o.emblems) { e.position.y = 2.6 + k * 3; e.scale.setScalar(1 + k); e.userData.mat.transparent = true; e.userData.mat.opacity = 1 - k; }
        if (k >= 1) { o.barrier.visible = false; o.emblems.forEach(e => (e.visible = false)); return false; }
        return true;
      });
    }
    learnShrine(o) {
      o.done = true;
      this.burst(V(o.x, 3, o.z), new T.Color(GW.SPELLS[o.spell].color).getHex(), 50, 4, 0.5, 1);
      o.emblem.visible = false;
      o.ring.material.opacity = 0.2;
    }
    openChest(c) {
      let t = 0;
      this.burst(V(c.x, 1, c.z), 0xffe27a, 40, 3.5, 0.35, 1, -3);
      this.addFx(dt => { t += dt; c.lid.rotation.x = -Math.min(1, t * 3) * 1.9; return t < 0.5; });
    }

    // ---------------- wizard staff ----------------
    _buildStaff() {
      const s = new T.Group();
      const stick = new T.Mesh(new T.CylinderGeometry(0.025, 0.035, 1.1, 6), mat(0x5a3a1e));
      stick.position.y = -0.3; s.add(stick);
      const claw = new T.Mesh(new T.TorusGeometry(0.09, 0.015, 5, 10), mat(0xc9a227, { metalness: 0.7, roughness: 0.3 }));
      claw.position.y = 0.28; s.add(claw);
      this.gemMat = new T.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffe27a, emissiveIntensity: 1.3, flatShading: true });
      this.gem = new T.Mesh(new T.OctahedronGeometry(0.075, 0), this.gemMat);
      this.gem.position.y = 0.28; s.add(this.gem);
      // a sleeve and hand
      const sleeve = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 0.5, 8), mat(0x3b4fb0));
      sleeve.position.set(0.12, -0.55, 0.15); sleeve.rotation.z = 0.9; sleeve.rotation.x = -0.4; s.add(sleeve);
      const hand = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), mat(0xf0c8a0));
      hand.position.set(0, -0.35, 0.02); s.add(hand);
      s.position.set(0.42, -0.42, -0.85);
      s.rotation.set(0.15, 0, -0.18);
      this.staff = s;
      this.camera.add(s);
      this.staffBase = s.position.clone();
    }
    staffTip() { const p = V(); this.gem.getWorldPosition(p); return p; }
    flashStaff(color) {
      this.staffKick = 1;
      this.gemMat.color.set(color); this.gemMat.emissive.set(color);
      this.burst(this.staffTip(), color, 14, 1.5, 0.18, 0.4);
    }

    // ---------------- particles ----------------
    _buildParticles() {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      this.dotTex = new T.CanvasTexture(c);
      this.parts = [];
      this.partIdx = 0;
      for (let i = 0; i < 320; i++) {
        const sp = new T.Sprite(new T.SpriteMaterial({ map: this.dotTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
        sp.visible = false; this.scene.add(sp);
        this.parts.push({ sp, vel: V(), life: 0, max: 1, size: 0.2, grav: 0 });
      }
    }
    particle(pos, vel, color, size, life, grav = 0) {
      const p = this.parts[this.partIdx]; this.partIdx = (this.partIdx + 1) % this.parts.length;
      p.sp.position.copy(pos); p.vel.copy(vel); p.sp.material.color.set(color);
      p.life = p.max = life; p.size = size; p.grav = grav; p.sp.visible = true;
    }
    burst(pos, color, n = 20, speed = 3, size = 0.3, life = 0.7, grav = -2) {
      for (let i = 0; i < n; i++) {
        const v = V(rand(-1, 1), rand(-0.6, 1), rand(-1, 1)).normalize().multiplyScalar(speed * rand(0.4, 1));
        this.particle(pos, v, color, size * rand(0.6, 1.2), life * rand(0.6, 1.1), grav);
      }
    }

    // ---------------- target marker ----------------
    _buildTargetRing() {
      this.ring = new T.Mesh(new T.RingGeometry(0.75, 0.9, 32), glowMat(0xff4d6d, 0.8));
      this.ring.rotation.x = -Math.PI / 2;
      this.ring.visible = false;
      this.scene.add(this.ring);
    }
    setTarget(obj, scale = 1) {
      this.targetObj = obj; this.targetScale = scale;
      this.ring.visible = !!obj;
    }

    // ---------------- generic effects ----------------
    addFx(update) { this.fx.push(update); }
    remove(o) { if (o && o.parent) o.parent.remove(o); }

    /** Fly a mesh from `from` to the (moving) target. */
    projectile({ mesh, from, target, speed = 18, onHit, trail, delay = 0, spin = 0, arc = 0, hitSize = 0.45 }) {
      let started = false, t = 0, life = 0;
      const start = from.clone();
      const fx = dt => {
        t += dt;
        if (!started) {
          if (t < delay) return true;
          started = true; mesh.position.copy(start); this.scene.add(mesh);
        }
        life += dt;
        const goal = target();
        const dir = goal.clone().sub(mesh.position);
        const d = dir.length();
        const step = speed * dt;
        if (d <= Math.max(hitSize, step) || life > 4) {
          this.remove(mesh);
          if (onHit) onHit(goal);
          return false;
        }
        dir.normalize();
        mesh.position.addScaledVector(dir, step);
        if (arc) mesh.position.y += Math.sin(Math.min(1, life * speed / 10) * Math.PI) * arc * dt;
        if (spin) { mesh.rotation.x += spin * dt; mesh.rotation.y += spin * 0.7 * dt; }
        else mesh.lookAt(goal);
        if (trail && Math.random() < 0.9) this.particle(mesh.position, V(rand(-0.3, 0.3), rand(-0.3, 0.3), rand(-0.3, 0.3)), trail, 0.25, 0.35);
        return true;
      };
      this.addFx(fx);
    }

    make(kind, color) {
      const g = new T.Group();
      switch (kind) {
        case 'dagger': {
          const blade = new T.Mesh(new T.ConeGeometry(0.06, 0.45, 4), new T.MeshStandardMaterial({ color: 0xe8eeff, metalness: 0.9, roughness: 0.2, emissive: 0x404a70 }));
          blade.rotation.x = Math.PI / 2; blade.position.z = 0.2; g.add(blade);
          const hilt = new T.Mesh(new T.BoxGeometry(0.16, 0.03, 0.03), mat(0xc9a227)); g.add(hilt);
          const grip = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.14, 5), mat(0x5a2a1a)); grip.rotation.x = Math.PI / 2; grip.position.z = -0.08; g.add(grip);
          break;
        }
        case 'fireball':
          g.add(new T.Mesh(new T.IcosahedronGeometry(0.32, 1), glowMat(0xff7a1a)));
          g.add(new T.Mesh(new T.IcosahedronGeometry(0.2, 1), glowMat(0xffe14d)));
          break;
        case 'spear': {
          const shaft = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 1.2, 6), glowMat(0xffe9a8)); shaft.rotation.x = Math.PI / 2; g.add(shaft);
          const tip = new T.Mesh(new T.ConeGeometry(0.09, 0.35, 4), glowMat(0xffffff)); tip.rotation.x = Math.PI / 2; tip.position.z = 0.75; g.add(tip);
          break;
        }
        case 'diamond': {
          const d = new T.Mesh(new T.OctahedronGeometry(0.35, 0), new T.MeshStandardMaterial({ color: 0x9ffcff, emissive: 0x30c8e0, emissiveIntensity: 0.9, metalness: 0.3, roughness: 0.1, flatShading: true }));
          d.scale.set(0.8, 0.8, 1.8); g.add(d);
          break;
        }
        case 'shard': g.add(new T.Mesh(new T.TetrahedronGeometry(0.18), glowMat(color || 0xd08cff))); break;
        case 'boulder': g.add(new T.Mesh(new T.DodecahedronGeometry(0.55, 0), mat(0x8a7560))); break;
        case 'orb':
          g.add(new T.Mesh(new T.IcosahedronGeometry(0.35, 1), glowMat(color || 0xff3df2)));
          g.add(new T.Mesh(new T.IcosahedronGeometry(0.5, 1), glowMat(color || 0xff3df2, 0.35)));
          break;
      }
      return g;
    }

    /** jagged lightning bolt between two points for `dur` seconds */
    lightning(from, to, color = 0xfff27a, dur = 0.35, width = 0.05) {
      const segs = 9, grp = new T.Group(), m = glowMat(color);
      const bars = [];
      for (let i = 0; i < segs; i++) { const b = new T.Mesh(new T.BoxGeometry(width, width, 1), m); grp.add(b); bars.push(b); }
      this.scene.add(grp);
      let t = 0, k = 0;
      const pts = [];
      const rebuild = () => {
        pts.length = 0;
        for (let i = 0; i <= segs; i++) {
          const p = from.clone().lerp(to, i / segs);
          if (i > 0 && i < segs) p.add(V(rand(-0.3, 0.3), rand(-0.3, 0.3), rand(-0.3, 0.3)));
          pts.push(p);
        }
        for (let i = 0; i < segs; i++) {
          const a = pts[i], b = pts[i + 1];
          bars[i].position.copy(a).lerp(b, 0.5); bars[i].scale.z = a.distanceTo(b); bars[i].lookAt(b);
        }
      };
      rebuild();
      this.addFx(dt => {
        t += dt; k += dt;
        if (k > 0.05) { k = 0; rebuild(); }
        m.opacity = 1 - t / dur; m.transparent = true;
        if (t >= dur) { this.remove(grp); return false; }
        return true;
      });
    }

    /** flat expanding ring on the ground (earthquake) */
    groundRing(center, color, maxR = 14, dur = 0.8) {
      const r = new T.Mesh(new T.RingGeometry(0.8, 1, 48), glowMat(color, 0.8));
      r.rotation.x = -Math.PI / 2; r.position.copy(center); r.position.y = 0.05; this.scene.add(r);
      let t = 0;
      this.addFx(dt => {
        t += dt; const k = t / dur;
        r.scale.setScalar(1 + k * maxR); r.material.opacity = 0.8 * (1 - k);
        if (k >= 1) { this.remove(r); return false; }
        return true;
      });
    }
    /** a wide arc of wind sweeping forward from `origin` in direction `yaw` */
    windFan(color, origin, yaw) {
      const holder = new T.Group(); holder.position.copy(origin); holder.position.y = 1; holder.rotation.y = yaw;
      const arc = new T.Mesh(new T.TorusGeometry(2, 0.12, 6, 30, Math.PI * 0.75), glowMat(color, 0.7));
      arc.rotation.x = -Math.PI / 2; arc.rotation.z = -Math.PI / 2 - Math.PI * 0.375;
      holder.add(arc); this.scene.add(holder);
      let t = 0;
      this.addFx(dt => {
        t += dt; const k = t / 0.7;
        arc.scale.setScalar(1 + k * 6); arc.material.opacity = 0.7 * (1 - k);
        if (k >= 1) { this.remove(holder); return false; }
        return true;
      });
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      for (let i = 0; i < 40; i++) {
        const sp = rand(8, 14), side = rand(-0.6, 0.6);
        this.particle(V(origin.x + rand(-1, 1), rand(0.4, 2), origin.z + rand(-1, 1)), V((fx + fz * side) * sp, rand(-0.2, 0.4), (fz - fx * side) * sp), color, 0.3, 0.9);
      }
    }
    lavaColumn(pos) {
      const c = new T.Mesh(new T.CylinderGeometry(0.45, 0.7, 1, 8, 1, true), glowMat(0xff5a1a, 0.85));
      c.position.copy(pos); c.position.y = 0; this.scene.add(c);
      let t = 0;
      this.addFx(dt => {
        t += dt; const k = t / 0.9;
        const h = Math.sin(Math.min(1, k) * Math.PI) * 4;
        c.scale.y = Math.max(0.01, h); c.position.y = h / 2;
        if (Math.random() < 0.8) this.particle(V(pos.x + rand(-0.4, 0.4), h, pos.z + rand(-0.4, 0.4)), V(rand(-1.5, 1.5), rand(2, 5), rand(-1.5, 1.5)), Math.random() < 0.5 ? 0xff5a1a : 0xffd24d, 0.35, 0.8, -6);
        if (k >= 1) { this.remove(c); return false; }
        return true;
      });
    }
    /** rectangle door that swallows a monster */
    door(pos, color, onSwallow) {
      const grp = new T.Group();
      const frameM = glowMat(color);
      const w = 1.8, h = 2.8;
      for (const [x, y, sx, sy] of [[-w / 2, h / 2, 0.12, h], [w / 2, h / 2, 0.12, h], [0, h, w + 0.12, 0.12], [0, 0, w + 0.12, 0.12]]) {
        const b = new T.Mesh(new T.BoxGeometry(sx, sy, 0.12), frameM); b.position.set(x, y, 0); grp.add(b);
      }
      const portal = new T.Mesh(new T.PlaneGeometry(w, h), glowMat(0x1a0630, 0.9)); portal.position.y = h / 2; grp.add(portal);
      grp.position.set(pos.x, 0, pos.z); if (this.player) grp.lookAt(this.player.position.x, 0, this.player.position.z); grp.translateZ(-0.9); grp.scale.set(1, 0.01, 1);
      this.scene.add(grp);
      let t = 0, swallowed = false;
      this.addFx(dt => {
        t += dt;
        grp.scale.y = Math.min(1, t * 3);
        if (t > 0.35 && !swallowed) { swallowed = true; onSwallow && onSwallow(grp.position); }
        if (Math.random() < 0.6) this.particle(V(grp.position.x + rand(-1, 1), rand(0, 2.8), grp.position.z + rand(-0.2, 0.2)), V(0, rand(0.2, 1), 0), color, 0.25, 0.6);
        if (t > 1.6) { grp.scale.y = Math.max(0.01, 1 - (t - 1.6) * 3); }
        if (t > 2) { this.remove(grp); return false; }
        return true;
      });
    }
    /** shrink an object into a point, then remove it */
    suck(obj, to, dur = 0.6, done) {
      const from = obj.position.clone(), s0 = obj.scale.x; let t = 0;
      this.addFx(dt => {
        t += dt; const k = Math.min(1, t / dur);
        obj.position.lerpVectors(from, to, k); obj.scale.setScalar(s0 * (1 - k * 0.95)); obj.rotation.y += dt * 12;
        if (k >= 1) { this.remove(obj); done && done(); return false; }
        return true;
      });
    }
    /** fade an object out and remove it (monster death) */
    fadeOut(obj, dur = 0.5) {
      let t = 0; const s0 = obj.scale.x;
      this.addFx(dt => {
        t += dt; const k = t / dur;
        obj.scale.setScalar(s0 * Math.max(0.01, 1 - k)); obj.position.y += dt * 1.5; obj.rotation.y += dt * 8;
        if (k >= 1) { this.remove(obj); return false; }
        return true;
      });
    }


    // ---------------- shields around the player ----------------
    showShield(kind, color, parent) {
      this.hideShield();
      const grp = new T.Group();
      const m = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false });
      const edge = glowMat(color, 0.9);
      if (kind === 'corner') {
        // two walls meeting at a right angle, in front of the wizard
        const a = new T.Mesh(new T.PlaneGeometry(3.0, 2.4), m); a.position.set(0, 1.2, 1.6); grp.add(a);
        const b = new T.Mesh(new T.PlaneGeometry(1.8, 2.4), m); b.rotation.y = Math.PI / 2; b.position.set(-1.5, 1.2, 0.7); grp.add(b);
        for (const [x, z] of [[-1.5, 1.6], [1.5, 1.6], [-1.5, -0.2]]) { const p = new T.Mesh(new T.BoxGeometry(0.08, 2.4, 0.08), edge); p.position.set(x, 1.2, z); grp.add(p); }
        const top = new T.Mesh(new T.BoxGeometry(3.0, 0.06, 0.06), edge); top.position.set(0, 2.4, 1.6); grp.add(top);
      } else {
        const sh = new T.Shape(); sh.moveTo(-1.4, 0); sh.lineTo(1.0, 0); sh.lineTo(1.6, 2.3); sh.lineTo(-0.8, 2.3); sh.closePath();
        const p = new T.Mesh(new T.ShapeGeometry(sh), m); p.position.set(0, 0.1, 1.6); grp.add(p);
        const pts = [V(-1.4, 0.1, 1.6), V(1.0, 0.1, 1.6), V(1.6, 2.4, 1.6), V(-0.8, 2.4, 1.6)];
        for (let i = 0; i < 4; i++) {
          const a = pts[i], b = pts[(i + 1) % 4], bar = new T.Mesh(new T.BoxGeometry(0.06, 0.06, a.distanceTo(b)), edge);
          bar.position.copy(a).lerp(b, 0.5); bar.lookAt(b); grp.add(bar);
        }
      }
      (parent || this.scene).add(grp);
      grp.scale.set(1, 0.01, 1);
      this.shield = grp; this.shieldT = 0; this.shieldMat = m;
    }
    hideShield() { if (this.shield) { this.remove(this.shield); this.shield = null; } }
    pulseShield() { if (this.shield) this.shieldPulse = 1; }

    iceBlock(enemyObj, h) {
      const ice = new T.Mesh(new T.BoxGeometry(1.4, h + 0.3, 1.4), new T.MeshStandardMaterial({ color: 0xbff4ff, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.2, emissive: 0x3a8ab0, emissiveIntensity: 0.4 }));
      ice.position.y = (h + 0.3) / 2;
      enemyObj.add(ice);
      return ice;
    }
    healFx(pos) {
      for (let i = 0; i < 40; i++) this.particle(V(pos.x + rand(-1, 1), rand(0.2, 1.8), pos.z + rand(-1, 1)), V(0, rand(0.8, 2), 0), 0x7dff9a, rand(0.15, 0.3), rand(0.8, 1.3));
    }

    // ---------------- objective beacon ----------------
    _buildBeacon() {
      const m = new T.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
      this.beacon = new T.Mesh(new T.CylinderGeometry(0.7, 0.7, 60, 12, 1, true), m);
      this.beacon.visible = false;
      this.scene.add(this.beacon);
    }
    setBeacon(x, z, color) {
      if (x === null) { this.beacon.visible = false; return; }
      this.beacon.visible = true;
      this.beacon.position.set(x, 30, z);
      if (color) this.beacon.material.color.set(color);
    }

    // ---------------- per-frame ----------------
    update(dt) {
      this.time += dt;
      const t = this.time;
      for (const a of this.animated) a(t);
      for (let i = this.fx.length - 1; i >= 0; i--) if (!this.fx[i](dt)) this.fx.splice(i, 1);
      for (const p of this.parts) {
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) { p.sp.visible = false; continue; }
        p.vel.y += p.grav * dt;
        p.sp.position.addScaledVector(p.vel, dt);
        const k = p.life / p.max;
        p.sp.scale.setScalar(p.size * (0.4 + 0.6 * k));
        p.sp.material.opacity = Math.min(1, k * 1.5);
      }
      this.beacon.material.opacity = 0.16 + Math.sin(t * 3) * 0.06;
      const cam = this.camera, pl = this.player;
      const smooth = 1 - Math.exp(-dt * 7);
      this.staff.visible = false;
      if (this.mode === 'menu' && this.map) {
        const s = this.map.start, a = t * 0.08;
        cam.position.set(s.x + Math.sin(a) * 9, 4.5, s.z + Math.cos(a) * 9 - 6);
        cam.lookAt(s.x, 1.5, s.z - 8);
      } else if (this.mode === 'preview' && this.previewObj) {
        // the camera stands in front of the wizard, out in the open valley
        const p = this.previewObj.position, portrait = this.width < this.height, y = this.map ? this.map.start.yaw : 0;
        const fx = Math.sin(y), fz = Math.cos(y), d = portrait ? 6 : 4.4, side = portrait ? 0 : (document.documentElement.dir === 'rtl' ? -0.9 : 0.9);
        cam.position.set(p.x + fx * d, 1.45, p.z + fz * d);
        cam.lookAt(p.x + fz * side, portrait ? -0.4 : 1.05, p.z - fx * side);
      } else if (pl) {
        const fx = Math.sin(pl.rotation.y), fz = Math.cos(pl.rotation.y);
        if (this.camMode === 'first') {
          cam.position.set(pl.position.x + fx * 0.2, 1.65 + Math.sin(t * 1.6) * 0.02, pl.position.z + fz * 0.2);
          cam.lookAt(pl.position.x + fx * 10, 1.1, pl.position.z + fz * 10);
          this.staff.visible = true;
          this.camPos.copy(cam.position);
        } else {
          const want = V(pl.position.x - fx * 5.2, 3.1, pl.position.z - fz * 5.2);
          // don't let the camera hide behind the valley walls: pull it closer if it is outside
          if (this.map && this.map.edge(want.x, want.z) > 1.5) {
            for (let d = 5.2; d > 2; d -= 0.4) { want.set(pl.position.x - fx * d, 3.1 + (5.2 - d) * 0.25, pl.position.z - fz * d); if (this.map.edge(want.x, want.z) < 1.5) break; }
          }
          this.camPos.lerp(want, smooth);
          cam.position.copy(this.camPos);
          this.camLook.lerp(V(pl.position.x + fx * 2.5, 1.5, pl.position.z + fz * 2.5), smooth);
          cam.lookAt(this.camLook);
        }
        if (this.shake > 0) {
          cam.position.x += rand(-1, 1) * this.shake * 0.15;
          cam.position.y += rand(-1, 1) * this.shake * 0.15;
          this.shake = Math.max(0, this.shake - dt * 2.5);
        }
      }
      // first-person staff
      this.staffKick = Math.max(0, this.staffKick - dt * 4);
      this.staff.position.set(this.staffBase.x, this.staffBase.y + Math.sin(t * 2) * 0.012 + this.staffKick * 0.06, this.staffBase.z - this.staffKick * 0.12);
      this.staff.rotation.x = 0.15 - this.staffKick * 0.4;
      this.gem.rotation.y = t * 2;
      this.gemMat.emissiveIntensity = 1.1 + Math.sin(t * 5) * 0.3 + (this.drawing ? 0.8 : 0);
      if (this.drawing && Math.random() < 0.3) this.particle(this.tip ? this.tip() : this.staffTip(), V(rand(-0.2, 0.2), rand(0.1, 0.4), rand(-0.2, 0.2)), this.gemMat.color.getHex(), 0.08, 0.5);
      // target ring
      if (this.targetObj && this.targetObj.parent) {
        this.ring.visible = true;
        this.ring.position.set(this.targetObj.position.x, 0.06, this.targetObj.position.z);
        this.ring.scale.setScalar(this.targetScale * (1 + Math.sin(t * 6) * 0.08));
      } else this.ring.visible = false;
      if (this.shield) {
        this.shieldT += dt;
        this.shield.scale.set(1, Math.min(1, this.shieldT * 4), 1);
        this.shieldPulse = Math.max(0, (this.shieldPulse || 0) - dt * 3);
        this.shieldMat.opacity = 0.22 + this.shieldPulse * 0.4 + Math.sin(t * 4) * 0.04;
      }
      this.renderer.render(this.scene, this.camera);
    }

    /** floating symbol over a shielded monster: which family of spells can hurt it */
    wardMark(fam) {
      const F = GW.FAMILIES[fam], g = new T.Group();
      const disc = new T.Mesh(new T.CircleGeometry(0.62, 24), new T.MeshBasicMaterial({ color: 0x140c2a, transparent: true, opacity: 0.75, depthWrite: false }));
      disc.position.z = -0.03; g.add(disc);
      const ring = new T.Mesh(new T.RingGeometry(0.58, 0.68, 28), glowMat(F.color)); g.add(ring);
      const em = this.emblem(F.tag, F.color, 0.8); em.scale.z = 0.3; g.add(em);
      g.renderOrder = 5;
      this.scene.add(g);
      return g;
    }

    /** world position -> screen pixels */
    project(v) {
      const p = v.clone().project(this.camera);
      return { x: (p.x + 1) / 2 * this.width, y: (1 - p.y) / 2 * this.height, visible: p.z < 1 && p.z > -1 };
    }
  }

  GW.World = World;
})(window);
