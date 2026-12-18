/* GeoWizard – low-poly monsters and bosses built from simple shapes.
 * Every model faces +Z (towards the player) and stores in userData:
 *   height  – where to put the health bar
 *   anim(t) – idle / walk animation
 */
(function (root) {
  'use strict';
  const GW = root.GW = root.GW || {};
  const T = root.THREE;

  const mat = (color, extra) => new T.MeshStandardMaterial(Object.assign({ color, flatShading: true, roughness: 0.85, metalness: 0.05 }, extra));
  const glow = color => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2, flatShading: true });
  const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); return o; };

  function cartoonEyes(parent, y, z, spacing, r, pupil = 0x111111) {
    for (const s of [-1, 1]) {
      const e = mesh(new T.SphereGeometry(r, 10, 8), mat(0xffffff, { roughness: 0.4 }), s * spacing, y, z);
      e.add(mesh(new T.SphereGeometry(r * 0.5, 8, 6), mat(pupil, { roughness: 0.3 }), 0, 0, r * 0.65));
      parent.add(e);
    }
  }
  function glowEyes(parent, y, z, spacing, r, color) {
    for (const s of [-1, 1]) parent.add(mesh(new T.SphereGeometry(r, 8, 6), glow(color), s * spacing, y, z));
  }

  const builders = {
    blob(c) {
      const g = new T.Group();
      const body = mesh(new T.SphereGeometry(0.55, 12, 9), mat(c.body), 0, 0.5, 0);
      g.add(body);
      cartoonEyes(body, 0.12, 0.42, 0.18, 0.13);
      body.add(mesh(new T.ConeGeometry(0.12, 0.3, 6), mat(c.accent), 0, 0.58, 0));
      g.userData.anim = t => {
        const s = Math.sin(t * 6);
        body.scale.set(1 + 0.08 * s, 0.85 - 0.08 * s, 1 + 0.08 * s);
        body.position.y = 0.48 + Math.max(0, s) * 0.18;
      };
      g.userData.height = 1.35;
      return g;
    },
    imp(c) {
      const g = new T.Group();
      const body = new T.Group(); g.add(body);
      body.add(mesh(new T.CapsuleGeometry(0.3, 0.45, 3, 8), mat(c.body), 0, 0.85, 0));
      const head = mesh(new T.SphereGeometry(0.32, 10, 8), mat(c.body), 0, 1.5, 0.02); body.add(head);
      for (const s of [-1, 1]) {
        const horn = mesh(new T.ConeGeometry(0.07, 0.3, 6), mat(c.accent), s * 0.17, 0.3, 0);
        horn.rotation.z = -s * 0.4; head.add(horn);
      }
      glowEyes(head, 0.05, 0.27, 0.12, 0.06, c.eye);
      head.add(mesh(new T.BoxGeometry(0.2, 0.04, 0.04), mat(0x220000), 0, -0.13, 0.29));
      const legs = [], arms = [];
      for (const s of [-1, 1]) {
        const leg = new T.Group(); leg.position.set(s * 0.15, 0.55, 0);
        leg.add(mesh(new T.CylinderGeometry(0.08, 0.07, 0.55, 6), mat(c.dark), 0, -0.27, 0)); body.add(leg); legs.push(leg);
        const arm = new T.Group(); arm.position.set(s * 0.38, 1.1, 0);
        arm.add(mesh(new T.CylinderGeometry(0.06, 0.05, 0.5, 6), mat(c.body), 0, -0.25, 0)); body.add(arm); arms.push(arm);
        arm.rotation.z = s * 0.25;
      }
      const tail = mesh(new T.ConeGeometry(0.05, 0.6, 5), mat(c.dark), 0, 0.6, -0.35); tail.rotation.x = -1.1; body.add(tail);
      g.userData.anim = t => {
        const s = Math.sin(t * 8);
        legs[0].rotation.x = s * 0.5; legs[1].rotation.x = -s * 0.5;
        arms[0].rotation.x = -s * 0.6; arms[1].rotation.x = s * 0.6;
        body.position.y = Math.abs(s) * 0.06;
      };
      g.userData.height = 2.05;
      return g;
    },
    bat(c) {
      const g = new T.Group();
      const body = mesh(new T.SphereGeometry(0.28, 10, 8), mat(c.body), 0, 0, 0); g.add(body);
      for (const s of [-1, 1]) {
        const ear = mesh(new T.ConeGeometry(0.08, 0.22, 5), mat(c.body), s * 0.14, 0.27, 0); ear.rotation.z = -s * 0.3; body.add(ear);
      }
      glowEyes(body, 0.06, 0.24, 0.1, 0.05, c.eye);
      const wingGeo = new T.BufferGeometry();
      wingGeo.setAttribute('position', new T.Float32BufferAttribute([0, 0.1, 0, 0.9, 0.25, 0, 0.75, -0.15, 0, 0, 0.1, 0, 0.75, -0.15, 0, 0.45, -0.25, 0, 0, 0.1, 0, 0.45, -0.25, 0, 0, -0.15, 0], 3));
      wingGeo.computeVertexNormals();
      const wings = [];
      for (const s of [-1, 1]) {
        const w = new T.Group(); w.position.set(s * 0.2, 0.02, 0);
        const m = new T.Mesh(wingGeo, mat(c.accent, { side: T.DoubleSide })); m.scale.x = s; w.add(m);
        g.add(w); wings.push(w);
      }
      g.userData.anim = t => {
        const s = Math.sin(t * 16);
        wings[0].rotation.y = s * 0.7; wings[1].rotation.y = -s * 0.7;
        body.position.y = Math.sin(t * 3) * 0.15;
      };
      g.userData.height = 0.7;
      return g;
    },
    knight(c) {
      const g = new T.Group();
      const body = new T.Group(); g.add(body);
      const armor = mat(c.body, { metalness: 0.6, roughness: 0.35 });
      body.add(mesh(new T.BoxGeometry(0.7, 0.8, 0.45), armor, 0, 1.05, 0));
      const head = mesh(new T.CylinderGeometry(0.24, 0.26, 0.45, 8), armor, 0, 1.7, 0); body.add(head);
      head.add(mesh(new T.BoxGeometry(0.34, 0.06, 0.05), glow(c.eye), 0, 0.03, 0.24));
      head.add(mesh(new T.ConeGeometry(0.08, 0.4, 6), mat(c.accent), 0, 0.38, -0.05));
      const legs = [];
      for (const s of [-1, 1]) {
        const leg = new T.Group(); leg.position.set(s * 0.18, 0.65, 0);
        leg.add(mesh(new T.BoxGeometry(0.2, 0.65, 0.24), mat(c.dark, { metalness: 0.5, roughness: 0.4 }), 0, -0.32, 0)); body.add(leg); legs.push(leg);
      }
      const sword = mesh(new T.BoxGeometry(0.07, 1.0, 0.03), mat(0xdddddd, { metalness: 0.8, roughness: 0.2 }), 0.48, 1.1, 0.25);
      sword.rotation.x = 0.5; body.add(sword);
      const shield = mesh(new T.BoxGeometry(0.06, 0.65, 0.5), mat(c.accent), -0.42, 1.05, 0.12); body.add(shield);
      g.userData.anim = t => {
        const s = Math.sin(t * 6);
        legs[0].rotation.x = s * 0.4; legs[1].rotation.x = -s * 0.4;
        body.position.y = Math.abs(s) * 0.04;
      };
      g.userData.height = 2.25;
      return g;
    },

    // a crab with crystal spikes on its back
    crab(c) {
      const g = new T.Group();
      const body = new T.Group(); g.add(body);
      const shell = mesh(new T.DodecahedronGeometry(0.55, 0), mat(c.body), 0, 0.6, 0); shell.scale.set(1.2, 0.6, 0.9); body.add(shell);
      for (const [x, z, h] of [[0, -0.1, 0.55], [-0.28, 0.05, 0.4], [0.28, 0.05, 0.4], [0, 0.25, 0.35]]) {
        const sp = mesh(new T.OctahedronGeometry(0.12, 0), glow(c.accent), x, 0.95 + h * 0.3, z); sp.scale.y = h * 5; body.add(sp);
      }
      for (const s of [-1, 1]) {
        const stalk = mesh(new T.CylinderGeometry(0.03, 0.03, 0.25, 5), mat(c.dark), s * 0.15, 0.95, 0.4); body.add(stalk);
        const eye = mesh(new T.SphereGeometry(0.08, 8, 6), mat(0xffffff, { roughness: 0.4 }), s * 0.15, 1.1, 0.42);
        eye.add(mesh(new T.SphereGeometry(0.04, 6, 5), mat(0x111111), 0, 0, 0.05)); body.add(eye);
      }
      const legs = [], claws = [];
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const leg = mesh(new T.CylinderGeometry(0.04, 0.03, 0.6, 5), mat(c.dark), s * 0.62, 0.35, -0.25 + i * 0.25);
          leg.rotation.z = s * 0.9; body.add(leg); legs.push(leg);
        }
        const claw = new T.Group(); claw.position.set(s * 0.5, 0.6, 0.55);
        claw.add(mesh(new T.BoxGeometry(0.22, 0.16, 0.32), mat(c.body), 0, 0, 0.1));
        claw.add(mesh(new T.ConeGeometry(0.06, 0.2, 4), glow(c.accent), 0, 0.06, 0.3));
        body.add(claw); claws.push(claw);
      }
      g.userData.anim = t => {
        legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 10 + i) * 0.3; });
        claws.forEach((cl, i) => { cl.rotation.x = Math.sin(t * 4 + i * 2) * 0.35; });
        body.position.y = Math.abs(Math.sin(t * 10)) * 0.04;
      };
      g.userData.height = 1.45;
      return g;
    },
    // a floating ghostly flame
    wisp(c) {
      const g = new T.Group();
      const ghost = mat(c.body, { emissive: c.body, emissiveIntensity: 0.45, transparent: true, opacity: 0.8 });
      const body = new T.Group(); g.add(body);
      const tail = mesh(new T.ConeGeometry(0.42, 1.1, 9), ghost, 0, -0.2, 0); tail.rotation.x = Math.PI; body.add(tail);
      const head = mesh(new T.SphereGeometry(0.45, 12, 9), ghost, 0, 0.45, 0); body.add(head);
      glowEyes(head, 0.05, 0.38, 0.15, 0.08, c.eye);
      head.add(mesh(new T.SphereGeometry(0.07, 6, 5), mat(0x111122), 0, -0.15, 0.4));
      const sparks = [];
      for (let i = 0; i < 3; i++) { const sp = mesh(new T.OctahedronGeometry(0.07, 0), glow(c.accent)); body.add(sp); sparks.push(sp); }
      g.userData.anim = t => {
        body.position.y = Math.sin(t * 3) * 0.15;
        tail.rotation.z = Math.sin(t * 5) * 0.2;
        sparks.forEach((sp, i) => { const a = t * 3 + i * 2.1; sp.position.set(Math.cos(a) * 0.7, 0.3 + Math.sin(t * 4 + i) * 0.2, Math.sin(a) * 0.7); });
      };
      g.userData.height = 1.0;
      return g;
    },

    // ---------------- bosses ----------------
    crystalqueen() {
      const g = new T.Group();
      const crystal = mat(0xb07dff, { emissive: 0x6a2fd0, emissiveIntensity: 0.5, transparent: true, opacity: 0.9, roughness: 0.2, metalness: 0.3 });
      const body = mesh(new T.OctahedronGeometry(1.1, 0), crystal, 0, 1.9, 0); body.scale.set(0.9, 1.8, 0.9); g.add(body);
      const head = mesh(new T.IcosahedronGeometry(0.5, 0), mat(0xe8d8ff, { roughness: 0.3 }), 0, 4.0, 0); g.add(head);
      glowEyes(head, 0.05, 0.42, 0.17, 0.08, 0x7ff6ff);
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.35, sp = mesh(new T.ConeGeometry(0.1, 0.6 - Math.abs(i - 2) * 0.12, 4), glow(0xff7ac8), Math.sin(a) * 0.4, 4.55 - Math.abs(i - 2) * 0.06, Math.cos(a) * 0.1);
        sp.rotation.z = -a * 0.8; g.add(sp);
      }
      const ring = new T.Group(); ring.position.y = 2.2; g.add(ring);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2, sh = mesh(new T.OctahedronGeometry(0.28, 0), glow([0x7ff6ff, 0xff7ac8, 0xb07dff][i % 3]), Math.cos(a) * 1.9, 0, Math.sin(a) * 1.9);
        sh.scale.y = 1.8; ring.add(sh);
      }
      g.userData.anim = t => { ring.rotation.y = t * 0.9; body.rotation.y = t * 0.3; head.rotation.y = Math.sin(t * 0.8) * 0.3; };
      g.userData.height = 4.9;
      return g;
    },
    stormking() {
      const g = new T.Group();
      const cloud = mat(0x5a6478, { roughness: 1 }), dark = mat(0x3a4152, { roughness: 1 });
      const body = new T.Group(); g.add(body);
      for (const [x, y, z, r] of [[0, 0.3, 0, 1.2], [-0.9, 0.1, 0.1, 0.85], [0.9, 0.15, -0.1, 0.9], [0, -0.5, 0.2, 0.9], [0, 1.1, -0.1, 0.9]])
        body.add(mesh(new T.IcosahedronGeometry(r, 1), r > 1 ? cloud : dark, x, y, z));
      glowEyes(body, 0.55, 1.05, 0.32, 0.14, 0xfff27a);
      body.add(mesh(new T.BoxGeometry(0.6, 0.1, 0.1), glow(0xfff27a), 0, 0.05, 1.12));
      const bolt = (x, z, rot) => {
        const b = new T.Group(); b.position.set(x, 1.8, z); b.rotation.z = rot;
        const m = glow(0xffe14d);
        b.add(mesh(new T.BoxGeometry(0.12, 0.45, 0.08), m, 0, 0.2, 0));
        const k = mesh(new T.BoxGeometry(0.12, 0.45, 0.08), m, 0.12, 0.5, 0); k.rotation.z = 0.7; b.add(k);
        b.add(mesh(new T.ConeGeometry(0.1, 0.3, 4), m, 0.22, 0.8, 0));
        body.add(b);
      };
      bolt(-0.5, 0.2, 0.4); bolt(0, 0.3, 0); bolt(0.5, 0.2, -0.4);
      const orbs = [];
      for (const s of [-1, 1]) { const o = mesh(new T.IcosahedronGeometry(0.35, 0), glow(0x9fe8ff), s * 1.9, -0.2, 0.4); g.add(o); orbs.push(o); }
      g.userData.anim = t => {
        body.rotation.y = Math.sin(t * 0.7) * 0.2;
        orbs.forEach((o, i) => { o.position.y = -0.2 + Math.sin(t * 3 + i * 3) * 0.4; o.rotation.y = t * 3; });
      };
      g.userData.height = 2.6;
      return g;
    },
    treant() {
      const g = new T.Group();
      const bark = mat(0x6b4a2b), leaf = mat(0x2f7d32);
      const trunk = mesh(new T.CylinderGeometry(0.55, 0.85, 3.2, 8), bark, 0, 1.6, 0); g.add(trunk);
      for (const [x, y, z, r] of [[0, 3.6, 0, 1.3], [-0.9, 3.2, 0.1, 0.9], [0.9, 3.3, -0.1, 0.95], [0, 4.4, -0.2, 0.8]])
        g.add(mesh(new T.IcosahedronGeometry(r, 0), leaf, x, y, z));
      glowEyes(trunk, 0.8, 0.58, 0.22, 0.12, 0xffb300);
      trunk.add(mesh(new T.BoxGeometry(0.5, 0.12, 0.1), mat(0x1a0f05), 0, 0.3, 0.62));
      const arms = [];
      for (const s of [-1, 1]) {
        const arm = new T.Group(); arm.position.set(s * 0.6, 2.3, 0);
        const limb = mesh(new T.CylinderGeometry(0.14, 0.22, 1.7, 6), bark, s * 0.6, -0.4, 0.2); limb.rotation.z = s * 1.0; arm.add(limb);
        for (let i = 0; i < 3; i++) { const th = mesh(new T.ConeGeometry(0.07, 0.3, 5), mat(0x3d2817), s * (0.4 + i * 0.35), -0.15 - i * 0.25, 0.3); th.rotation.x = 1.2; arm.add(th); }
        g.add(arm); arms.push(arm);
      }
      g.userData.anim = t => { arms[0].rotation.z = Math.sin(t * 1.5) * 0.25; arms[1].rotation.z = -Math.sin(t * 1.5) * 0.25; g.rotation.z = Math.sin(t) * 0.03; };
      g.userData.height = 5.4;
      return g;
    },
    golem() {
      const g = new T.Group();
      const rock = mat(0x8a8580), dark = mat(0x5d5955);
      const body = new T.Group(); g.add(body);
      body.add(mesh(new T.BoxGeometry(1.9, 1.6, 1.1), rock, 0, 2.3, 0));
      body.add(mesh(new T.OctahedronGeometry(0.28, 0), glow(0xff7a1a), 0, 2.4, 0.58));
      const head = mesh(new T.BoxGeometry(0.8, 0.7, 0.75), rock, 0, 3.45, 0.05); body.add(head);
      head.add(mesh(new T.BoxGeometry(0.5, 0.1, 0.05), glow(0xff7a1a), 0, 0.08, 0.39));
      const arms = [];
      for (const s of [-1, 1]) {
        const arm = new T.Group(); arm.position.set(s * 1.2, 2.9, 0);
        arm.add(mesh(new T.BoxGeometry(0.6, 1.5, 0.6), dark, 0, -0.7, 0));
        arm.add(mesh(new T.DodecahedronGeometry(0.45, 0), rock, 0, -1.6, 0.1));
        body.add(arm); arms.push(arm);
        body.add(mesh(new T.BoxGeometry(0.65, 1.5, 0.7), dark, s * 0.5, 0.75, 0));
      }
      g.userData.anim = t => { arms[0].rotation.x = Math.sin(t * 2) * 0.3; arms[1].rotation.x = -Math.sin(t * 2) * 0.3; body.position.y = Math.abs(Math.sin(t * 2)) * 0.08; };
      g.userData.height = 4.3;
      return g;
    },
    wyvern() {
      const g = new T.Group();
      const skin = mat(0x6fb6e0), belly = mat(0xd6f2ff);
      const body = mesh(new T.SphereGeometry(0.9, 12, 9), skin, 0, 0, 0); body.scale.set(1, 0.8, 1.5); g.add(body);
      const neck = mesh(new T.CylinderGeometry(0.25, 0.4, 1.1, 8), skin, 0, 0.6, 1.1); neck.rotation.x = 0.8; g.add(neck);
      const head = mesh(new T.ConeGeometry(0.4, 1.0, 6), belly, 0, 1.1, 1.75); head.rotation.x = Math.PI / 2; g.add(head);
      glowEyes(g, 1.25, 1.55, 0.2, 0.08, 0x00e5ff);
      for (const s of [-1, 1]) { const h = mesh(new T.ConeGeometry(0.06, 0.4, 5), belly, s * 0.18, 1.45, 1.4); h.rotation.x = -0.6; g.add(h); }
      const tail = mesh(new T.ConeGeometry(0.35, 2.2, 6), skin, 0, -0.1, -2.0); tail.rotation.x = -Math.PI / 2 - 0.1; g.add(tail);
      const wingGeo = new T.BufferGeometry();
      wingGeo.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.6, 3.0, 0.6, 0, 2.4, 0, -0.9, 0, 0, 0.6, 2.4, 0, -0.9, 0, 0, -0.8], 3));
      wingGeo.computeVertexNormals();
      const wings = [];
      for (const s of [-1, 1]) {
        const w = new T.Group(); w.position.set(s * 0.6, 0.3, 0);
        const m = new T.Mesh(wingGeo, mat(0x3f86b3, { side: T.DoubleSide })); m.scale.x = s; w.add(m); g.add(w); wings.push(w);
      }
      g.userData.anim = t => { const s = Math.sin(t * 4); wings[0].rotation.z = s * 0.6; wings[1].rotation.z = -s * 0.6; g.position.y += 0; body.rotation.z = s * 0.05; };
      g.userData.height = 2.2;
      return g;
    },
    sorcerer() {
      const g = new T.Group();
      const robe = mat(0x3b1f5c), trim = mat(0xb48cff);
      g.add(mesh(new T.ConeGeometry(1.0, 2.8, 10), robe, 0, 1.4, 0));
      const hem = mesh(new T.TorusGeometry(0.98, 0.06, 6, 20), trim, 0, 0.05, 0);
      hem.rotation.x = Math.PI / 2; g.add(hem);
      const head = mesh(new T.SphereGeometry(0.4, 10, 8), mat(0x0a0612), 0, 3.0, 0); g.add(head);
      glowEyes(head, 0.02, 0.34, 0.13, 0.07, 0x5ff6ff);
      const hood = mesh(new T.ConeGeometry(0.55, 1.2, 10), robe, 0, 3.4, -0.05); g.add(hood);
      const staff = mesh(new T.CylinderGeometry(0.05, 0.05, 3.2, 6), mat(0x2a1a0e), 0.9, 1.7, 0.3); g.add(staff);
      g.add(mesh(new T.OctahedronGeometry(0.25, 0), glow(0xb000ff), 0.9, 3.4, 0.3));
      const orbs = new T.Group(); orbs.position.y = 1.8; g.add(orbs);
      for (let i = 0; i < 4; i++) {
        const a = i / 4 * Math.PI * 2;
        orbs.add(mesh(new T.IcosahedronGeometry(0.16, 0), glow([0xff3df2, 0x5ff6ff, 0xffe14d, 0x7dff9a][i]), Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5));
      }
      g.userData.anim = t => { orbs.rotation.y = t * 1.5; g.children[0].rotation.y = t * 0.3; };
      g.userData.height = 4.1;
      return g;
    },
  };

  const EXTRA = {
    crab: { body: 0x6a4fa0, accent: 0x7ff6ff, dark: 0x3a2a5a },
    wisp: { body: 0x9fd8ff, accent: 0xffffff, eye: 0x2a5aff },
  };
  const PALETTES = {
    forest: { blob: { body: 0x7bd96b, accent: 0x3d9a3a }, imp: { body: 0xb5533c, accent: 0xf2e1c4, dark: 0x5c2318, eye: 0xffe14d },
              bat: { body: 0x4a3b5c, accent: 0x6d5a85, eye: 0xff4040 }, knight: { body: 0x9aa3ad, accent: 0x8b1e1e, dark: 0x5a636d, eye: 0xff4040 } },
    canyon: { blob: { body: 0xe39a4a, accent: 0xa8541f }, imp: { body: 0xd2452b, accent: 0x2b1810, dark: 0x5a1a0d, eye: 0xffe14d },
              bat: { body: 0x5a3020, accent: 0x8a4a30, eye: 0xffe14d }, knight: { body: 0xa58c6f, accent: 0x7a2a1a, dark: 0x6b5a45, eye: 0xff9a00 } },
    peaks:  { blob: { body: 0x9fe3ff, accent: 0x4fa3d9 }, imp: { body: 0x5a7fb5, accent: 0xe8f4ff, dark: 0x2a3f66, eye: 0x7fffff },
              bat: { body: 0x2e4a6e, accent: 0x5f88b8, eye: 0x7fffff }, knight: { body: 0xc4d6e8, accent: 0x2a5fa8, dark: 0x7d8fa3, eye: 0x7fffff } },
    castle: { blob: { body: 0x9b6bd9, accent: 0x5a2f99 }, imp: { body: 0x6b2f8a, accent: 0xffd24d, dark: 0x2e1240, eye: 0x5ff6ff },
              bat: { body: 0x241433, accent: 0x4a2a66, eye: 0xff3df2 }, knight: { body: 0x3d3f52, accent: 0x9b1fd9, dark: 0x22232e, eye: 0xff3df2 } },
    cave:   { blob: { body: 0xc48aff, accent: 0x7a3fd0 }, imp: { body: 0x4a3a7a, accent: 0x7ff6ff, dark: 0x241a44, eye: 0xff7ac8 },
              bat: { body: 0x2a1f44, accent: 0x5a3f8a, eye: 0x7ff6ff }, knight: { body: 0x8a7ab8, accent: 0xff7ac8, dark: 0x4a3f6a, eye: 0x7ff6ff },
              crab: { body: 0x6a4fa0, accent: 0x7ff6ff, dark: 0x3a2a5a }, wisp: { body: 0xd0a8ff, accent: 0xffffff, eye: 0x7a2fd0 } },
    storm:  { blob: { body: 0x8ad0e0, accent: 0x3a7a8a }, imp: { body: 0x4a5a6e, accent: 0xffe14d, dark: 0x252d38, eye: 0xffe14d },
              bat: { body: 0x2a3038, accent: 0x5a6878, eye: 0xffe14d }, knight: { body: 0x7a8494, accent: 0xffd24d, dark: 0x3a4250, eye: 0xffe14d },
              crab: { body: 0x4f5a6a, accent: 0xffe14d, dark: 0x2a3038 }, wisp: { body: 0x9fe8ff, accent: 0xfff27a, eye: 0x1a3a8a } },
  };

  GW.buildModel = function (kind, theme) {
    const pal = (PALETTES[theme] || PALETTES.forest)[kind] || EXTRA[kind];
    const g = builders[kind](pal || {});
    // every monster gets its own materials so hit-flashes only affect it
    const mats = [];
    g.traverse(o => {
      if (o.isMesh) {
        o.material = o.material.clone();
        o.material.userData.baseEmissive = o.material.emissive.getHex();
        o.material.userData.baseIntensity = o.material.emissiveIntensity;
        mats.push(o.material);
      }
    });
    g.userData.mats = mats;
    return g;
  };
})(window);
