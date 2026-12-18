/* GeoWizard – the player's wizard, built from simple shapes and fully customizable. */
(function (root) {
  'use strict';
  const GW = root.GW = root.GW || {};
  const T = root.THREE;

  // options; `cost` = total gems needed to unlock
  GW.LOOKS = {
    body: [{ id: 'male' }, { id: 'female' }, { id: 'skeleton' }],
    // outfits (skins) come with their own colors and decorations
    outfit: [
      { id: 'classic' },
      { id: 'starry', robe: 0x1c2470, hat: 0x1c2470 },
      { id: 'fire', robe: 0xb8321a, hat: 0x7a1a0a },
      { id: 'ice', robe: 0xa8dcf5, hat: 0x6fb8e0, trim: 0xffffff },
      { id: 'druid', robe: 0x3f6b2a, hat: 0x5a4020, trim: 0x8a5a2a, cost: 20 },
      { id: 'royal', robe: 0x5a1a8a, hat: 0x5a1a8a, cape: 0xa01020, cost: 40 },
      { id: 'shadow', robe: 0x17131f, hat: 0x17131f, trim: 0xb07dff, cost: 60 },
    ],
    robe: [
      { c: 0x3b4fb0 }, { c: 0x8a1f3a }, { c: 0x2f7d4a }, { c: 0x6b2fa0 }, { c: 0x1f7a8a }, { c: 0x3a3a48 },
      { c: 0xd9731f, cost: 15 }, { c: 0xe8c23a, cost: 30 }, { c: 0xf2f2f2, cost: 45 },
    ],
    hat: [{ id: 'pointy' }, { id: 'wide' }, { id: 'hood' }, { id: 'none' }, { id: 'crown', cost: 40 }],
    hatColor: [{ c: 0x3b4fb0 }, { c: 0x8a1f3a }, { c: 0x2f7d4a }, { c: 0x6b2fa0 }, { c: 0x222230 }, { c: 0xd9a21f }, { c: 0xff7ac8, cost: 20 }],
    skin: [{ c: 0xf6d5b8 }, { c: 0xe8b48a }, { c: 0xc68a5e }, { c: 0x8d5a3b }, { c: 0x5a3a26 }, { c: 0x9fe07a, cost: 25 }],
    hair: [{ c: 0xeeeeee }, { c: 0x9a9a9a }, { c: 0x2a2a2a }, { c: 0x5a3418 }, { c: 0xd9b25a }, { c: 0xc0392b }, { c: 0x5ab0ff, cost: 10 }],
    beard: [{ id: 'long' }, { id: 'short' }, { id: 'none' }],
    gem: [{ id: 'octa' }, { id: 'cube' }, { id: 'tetra' }, { id: 'sphere' }, { id: 'star', cost: 35 }],
    gemColor: [{ c: 0xffe27a }, { c: 0x7ff6ff }, { c: 0xff5a8a }, { c: 0x7dff9a }, { c: 0xb07dff }, { c: 0xff8a3d }],
    cape: [{ id: 'yes' }, { id: 'no' }],
  };
  GW.DEFAULT_LOOK = { name: '', body: 0, outfit: 0, robe: 0, hat: 0, hatColor: 0, skin: 0, hair: 0, beard: 0, gem: 0, gemColor: 0, cape: 0 };

  const mat = (color, extra) => new T.MeshStandardMaterial(Object.assign({ color, flatShading: true, roughness: 0.8 }, extra));
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const darker = (c, k = 0.6) => new T.Color(c).multiplyScalar(k);

  function gemGeo(id) {
    switch (id) {
      case 'cube': return new T.BoxGeometry(0.13, 0.13, 0.13);
      case 'tetra': return new T.TetrahedronGeometry(0.11);
      case 'sphere': return new T.IcosahedronGeometry(0.08, 1);
      case 'star': return new T.OctahedronGeometry(0.12, 0);
      default: return new T.OctahedronGeometry(0.085, 0);
    }
  }

  // a point on the robe's surface at height y, turned a radians around the body
  function onRobe(y, a, out = 0.01) {
    const r = y < 1.02 ? 0.46 - 0.19 * Math.max(0, (y - 0.075) / 0.95) : 0.27 - 0.05 * ((y - 1.01) / 0.42);
    return [Math.sin(a) * (r + out), y, Math.cos(a) * (r + out)];
  }
  /** outfit decorations */
  function decorate(id, body, head, staff, robeC, trim, hatId) {
    const add = (parent, mesh, p, rotY) => { mesh.position.set(p[0], p[1], p[2]); if (rotY !== undefined) mesh.rotation.y = rotY; parent.add(mesh); return mesh; };
    if (id === 'starry') {
      const star = mat(0xffe27a, { emissive: 0xffe27a, emissiveIntensity: 0.7 });
      const spots = [[0.3, -0.5], [0.55, 0.4], [0.8, -0.15], [0.45, 1.1], [0.25, 0.9], [0.7, 0.8], [1.15, 0.3], [0.35, -1.1], [0.65, -0.8], [0.9, 0.55]];
      for (const [y, a] of spots) { const m = add(body, new T.Mesh(new T.OctahedronGeometry(0.045, 0), star), onRobe(y, a), a); m.scale.z = 0.35; }
      if (hatId === 'pointy' || hatId === 'wide') { const moon = add(head, new T.Mesh(new T.TorusGeometry(0.06, 0.018, 5, 10, Math.PI * 1.3), star), [0.02, 0.38, 0.17]); moon.rotation.z = 0.6; }
    } else if (id === 'fire') {
      const flame = mat(0xff8a1a, { emissive: 0xff5a00, emissiveIntensity: 0.9 });
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; add(body, new T.Mesh(new T.ConeGeometry(0.06, 0.2 + (i % 2) * 0.1, 5), flame), onRobe(0.2, a, 0.01)); }
    } else if (id === 'ice') {
      const ice = mat(0xd8f6ff, { emissive: 0x5ab8e0, emissiveIntensity: 0.5, transparent: true, opacity: 0.85, roughness: 0.2 });
      for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) {
        const c = add(body, new T.Mesh(new T.OctahedronGeometry(0.07 - k * 0.02, 0), ice), [sx * (0.26 + k * 0.07), 1.47 + k * 0.03, -0.02 - k * 0.05]);
        c.scale.y = 2.2; c.rotation.z = -sx * 0.4;
      }
    } else if (id === 'druid') {
      const leaf = mat(0x5fbf3a);
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2, l = add(body, new T.Mesh(new T.ConeGeometry(0.06, 0.18, 4), leaf), [Math.sin(a) * 0.24, 1.41, Math.cos(a) * 0.24], a);
        l.rotation.x = 1.2; l.scale.z = 0.4;
      }
      for (let i = 0; i < 3; i++) { const l = add(staff, new T.Mesh(new T.ConeGeometry(0.04, 0.14, 4), leaf), [0.05 * (i - 1), 0.95, 0.03]); l.rotation.z = (i - 1) * 0.8; l.scale.z = 0.4; }
    } else if (id === 'royal') {
      const fur = mat(0xf5f0e6, { roughness: 1 });
      const collar = add(body, new T.Mesh(new T.TorusGeometry(0.23, 0.07, 6, 14), fur), [0, 1.42, 0]); collar.rotation.x = Math.PI / 2;
      for (const y of [0.35, 0.6, 0.85]) add(body, new T.Mesh(new T.SphereGeometry(0.035, 6, 5), trim), onRobe(y, 0, 0.01));
    } else if (id === 'shadow') {
      for (const y of [0.3, 0.5, 0.7, 0.9, 1.15]) { const r = add(body, new T.Mesh(new T.BoxGeometry(0.07, 0.07, 0.02), trim), onRobe(y, 0, 0.01), 0); r.rotation.z = Math.PI / 4; }
    }
  }

  /** Build the wizard. look: indices into GW.LOOKS */
  GW.buildWizard = function (look) {
    const lk = Object.assign({}, GW.DEFAULT_LOOK, look);
    const get = (k) => GW.LOOKS[k][lk[k]] || GW.LOOKS[k][0];
    const kind = get('body').id, outfit = get('outfit');
    const robeC = outfit.robe !== undefined ? outfit.robe : get('robe').c;
    const hatC = outfit.hat !== undefined ? outfit.hat : get('hatColor').c;
    const skinC = kind === 'skeleton' ? 0xe8e0c8 : get('skin').c, hairC = get('hair').c;
    const g = new T.Group();
    const body = new T.Group(); g.add(body);
    const trimC = outfit.trim !== undefined ? outfit.trim : 0xe8c23a;
    const robe = mat(robeC), skin = mat(skinC), hair = mat(hairC),
      trim = mat(trimC, outfit.id === 'shadow' ? { emissive: trimC, emissiveIntensity: 0.8 } : { metalness: 0.5, roughness: 0.4 });
    const gemC = get('gemColor').c;

    // feet
    const feet = [];
    for (const s of [-1, 1]) {
      const f = at(new T.Mesh(new T.BoxGeometry(0.14, 0.09, 0.26), mat(0x3a2414)), s * 0.12, 0.05, 0.04);
      body.add(f); feet.push(f);
    }
    body.add(at(new T.Mesh(new T.CylinderGeometry(0.27, 0.46, 0.95, 10), robe), 0, 0.55, 0));
    body.add(at(new T.Mesh(new T.CylinderGeometry(0.22, 0.27, 0.42, 10), robe), 0, 1.22, 0));
    const belt = at(new T.Mesh(new T.TorusGeometry(0.27, 0.035, 5, 16), trim), 0, 1.02, 0);
    belt.rotation.x = Math.PI / 2; body.add(belt);
    // trim on the robe hem
    const hem = at(new T.Mesh(new T.TorusGeometry(0.455, 0.03, 5, 18), trim), 0, 0.09, 0);
    hem.rotation.x = Math.PI / 2; body.add(hem);

    const head = at(new T.Group(), 0, 1.62, 0); body.add(head);
    if (kind === 'skeleton') {
      // a friendly skull: dark eye holes with glowing dots, a nose hole and a row of teeth
      const skull = new T.Mesh(new T.SphereGeometry(0.2, 12, 10), skin); skull.scale.set(1, 1.05, 1); head.add(skull);
      head.add(at(new T.Mesh(new T.BoxGeometry(0.2, 0.08, 0.15), skin), 0, -0.15, 0.05));
      const dark = mat(0x15101a), glow = mat(gemC, { emissive: gemC, emissiveIntensity: 1.5 });
      for (const sx of [-1, 1]) {
        const hole = at(new T.Mesh(new T.SphereGeometry(0.055, 8, 6), dark), sx * 0.075, 0.03, 0.155); hole.scale.z = 0.6; head.add(hole);
        head.add(at(new T.Mesh(new T.SphereGeometry(0.018, 6, 5), glow), sx * 0.075, 0.03, 0.19));
      }
      const nose = at(new T.Mesh(new T.ConeGeometry(0.025, 0.05, 3), dark), 0, -0.05, 0.19); nose.rotation.x = Math.PI; head.add(nose);
      for (let i = -2; i <= 2; i++) head.add(at(new T.Mesh(new T.BoxGeometry(0.028, 0.04, 0.02), mat(0xffffff)), i * 0.034, -0.12, 0.165));
    } else {
      head.add(new T.Mesh(new T.SphereGeometry(0.2, 12, 10), skin));
      for (const sx of [-1, 1]) {
        head.add(at(new T.Mesh(new T.SphereGeometry(0.035, 8, 6), mat(0xffffff, { roughness: 0.3 })), sx * 0.075, 0.03, 0.17));
        head.add(at(new T.Mesh(new T.SphereGeometry(0.02, 6, 5), mat(outfit.id === 'shadow' ? 0xb07dff : 0x1a1a2a)), sx * 0.075, 0.03, 0.2));
        if (kind === 'female') { const lash = at(new T.Mesh(new T.BoxGeometry(0.06, 0.012, 0.01), mat(0x1a1a2a)), sx * 0.078, 0.072, 0.185); lash.rotation.z = -sx * 0.25; head.add(lash); }
      }
      head.add(at(new T.Mesh(new T.SphereGeometry(kind === 'female' ? 0.03 : 0.04, 6, 5), skin), 0, -0.02, 0.2));
      if (kind === 'female') head.add(at(new T.Mesh(new T.BoxGeometry(0.07, 0.022, 0.02), mat(0xd0506a)), 0, -0.095, 0.185));
      const hairM = at(new T.Mesh(new T.SphereGeometry(0.215, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), hair), 0, 0.01, -0.025);
      hairM.rotation.x = -0.35; head.add(hairM);
      if (kind === 'female') {
        // long hair down the back and two locks at the sides
        head.add(at(new T.Mesh(new T.CylinderGeometry(0.19, 0.25, 0.55, 10), hair), 0, -0.2, -0.08));
        for (const sx of [-1, 1]) head.add(at(new T.Mesh(new T.BoxGeometry(0.07, 0.36, 0.1), hair), sx * 0.18, -0.12, 0.05));
      } else {
        const beard = GW.LOOKS.beard[lk.beard].id;
        if (beard === 'long') { const b = at(new T.Mesh(new T.ConeGeometry(0.15, 0.42, 8), hair), 0, -0.26, 0.1); b.rotation.x = Math.PI + 0.25; head.add(b); }
        if (beard === 'short') head.add(at(new T.Mesh(new T.SphereGeometry(0.14, 8, 6, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), hair), 0, -0.04, 0.06));
      }
    }

    const hat = GW.LOOKS.hat[lk.hat].id, hatM = mat(hatC);
    if (hat === 'pointy') {
      head.add(at(new T.Mesh(new T.CylinderGeometry(0.33, 0.33, 0.03, 16), hatM), 0, 0.14, 0));
      const c = at(new T.Mesh(new T.ConeGeometry(0.22, 0.6, 12), hatM), 0, 0.44, -0.02); c.rotation.x = -0.15; head.add(c);
      head.add(at(new T.Mesh(new T.TorusGeometry(0.21, 0.025, 5, 14), trim), 0, 0.17, 0));
    } else if (hat === 'wide') {
      head.add(at(new T.Mesh(new T.CylinderGeometry(0.46, 0.46, 0.03, 18), hatM), 0, 0.13, 0));
      head.add(at(new T.Mesh(new T.CylinderGeometry(0.16, 0.22, 0.26, 12), hatM), 0, 0.27, 0));
      head.add(at(new T.Mesh(new T.CylinderGeometry(0.225, 0.225, 0.05, 12), trim), 0, 0.17, 0));
    } else if (hat === 'hood') {
      const h = at(new T.Mesh(new T.SphereGeometry(0.26, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hatM), 0, 0.02, -0.05);
      h.rotation.x = -0.5; head.add(h);
      const tip = at(new T.Mesh(new T.ConeGeometry(0.12, 0.3, 8), hatM), 0, 0.12, -0.3); tip.rotation.x = -1.9; head.add(tip);
    } else if (hat === 'crown') {
      head.add(at(new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.1, 14, 1, true), trim), 0, 0.2, 0));
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2;
        head.add(at(new T.Mesh(new T.ConeGeometry(0.035, 0.1, 4), trim), Math.sin(a) * 0.19, 0.29, Math.cos(a) * 0.19));
      }
      head.add(at(new T.Mesh(new T.OctahedronGeometry(0.035, 0), mat(0xff3d6d, { emissive: 0xff3d6d, emissiveIntensity: 0.6 })), 0, 0.21, 0.2));
    }
    // fix any rotation-x helper above that targeted the last child
    head.children.forEach(ch => { if (ch.geometry && ch.geometry.type === 'TorusGeometry') ch.rotation.x = Math.PI / 2; });

    // arms (pivot at the shoulder)
    const arms = [];
    for (const s of [-1, 1]) {
      const arm = at(new T.Group(), s * 0.27, 1.38, 0);
      const sleeve = at(new T.Mesh(new T.CylinderGeometry(0.07, 0.11, 0.48, 8), robe), 0, -0.22, 0);
      arm.add(sleeve);
      arm.add(at(new T.Mesh(new T.SphereGeometry(0.065, 8, 6), skin), 0, -0.48, 0));
      arm.rotation.z = s * 0.18;
      body.add(arm); arms.push(arm);
    }
    // the staff in the right hand
    const staff = at(new T.Group(), 0, -0.48, 0.02);
    staff.add(at(new T.Mesh(new T.CylinderGeometry(0.025, 0.032, 1.55, 6), mat(0x5a3a1e)), 0, 0.3, 0));
    staff.add(at(new T.Mesh(new T.TorusGeometry(0.075, 0.014, 5, 10), trim), 0, 1.1, 0));
    const gemMat = new T.MeshStandardMaterial({ color: gemC, emissive: gemC, emissiveIntensity: 1.2, flatShading: true });
    const gem = at(new T.Mesh(gemGeo(GW.LOOKS.gem[lk.gem].id), gemMat), 0, 1.1, 0);
    staff.add(gem);
    arms[0].add(staff); // the arm on the character's right side
    staff.rotation.z = 0.18;

    let cape = null;
    if (GW.LOOKS.cape[lk.cape].id === 'yes') {
      const geo = new T.PlaneGeometry(0.62, 1.15, 1, 4);
      geo.translate(0, -0.575, 0);
      cape = at(new T.Mesh(geo, mat(outfit.cape !== undefined ? outfit.cape : darker(robeC, 0.65), { side: T.DoubleSide })), 0, 1.42, -0.24);
      cape.rotation.x = 0.12;
      body.add(cape);
    }

    decorate(outfit.id, body, head, staff, robeC, trim, GW.LOOKS.hat[lk.hat].id);

    g.userData = {
      gem, gemMat, gemBase: gemC, arms, feet, body, cape, head, castT: 0,
      height: 2.1,
      // state: walking speed 0..1, t time
      anim(t, walk) {
        const u = g.userData;
        const s = Math.sin(t * 9) * walk;
        feet[0].position.z = 0.04 + s * 0.16; feet[1].position.z = 0.04 - s * 0.16;
        arms[1].rotation.x = -s * 0.5;
        body.position.y = Math.abs(Math.sin(t * 9)) * 0.05 * walk + Math.sin(t * 2) * 0.01;
        if (cape) cape.rotation.x = 0.12 + walk * 0.35 + Math.sin(t * 5) * 0.05;
        u.castT = Math.max(0, u.castT - 1 / 60 * 2.2);
        const c = Math.sin(Math.min(1, u.castT) * Math.PI);
        arms[0].rotation.x = s * 0.4 - c * 1.5;
        gem.rotation.y = t * 2;
        gemMat.emissiveIntensity = 1.1 + Math.sin(t * 5) * 0.3 + (u.glow || 0);
        head.rotation.y = Math.sin(t * 0.7) * 0.08;
      },
      cast(color) { g.userData.castT = 1; gemMat.color.set(color); gemMat.emissive.set(color); },
    };
    return g;
  };
})(window);
