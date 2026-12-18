/* GeoWizard – game logic: walking the valley, shrines, puzzle gates,
 * treasure, monsters that chase you, the boss arena, and casting spells. */
(function (root) {
  'use strict';
  const GW = root.GW = root.GW || {};
  const T = root.THREE;
  const { t, L } = GW.i18n;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const rand = (a, b) => a + Math.random() * (b - a);
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  // "is also" facts we teach when a more specific shape casts a more general spell
  const HIER = {
    quad_square: ['quad_rectangle', 'quad_rhombus', 'quad_parallelogram'],
    quad_rectangle: ['quad_parallelogram'], quad_rhombus: ['quad_parallelogram'],
    tri_equilateral: ['tri_isosceles'],
  };
  const AOE = 20;     // radius of "monsters near you" spells
  const RANGE = 36;   // how far targeted spells reach

  class Game {
    constructor(world, ui) {
      this.world = world; this.ui = ui;
      this.state = 'menu';
      this.enemies = [];
      this.timers = [];
    }

    // ---------------- level flow ----------------
    start(li, diffName, look, camMode) {
      this.skipped = false;
      this.clear();
      this.li = li;
      this.level = GW.LEVELS[li];
      this.diffName = diffName;
      this.diff = GW.DIFFICULTY[diffName];
      this.map = GW.buildMap(li);
      this.world.buildLevel(this.map, this.level.theme);
      this.world.mode = 'play';
      // the wizard
      const holder = new T.Group();
      this.char = GW.buildWizard(look);
      holder.add(this.char);
      holder.position.set(this.map.start.x, 0, this.map.start.z);
      holder.rotation.y = this.map.start.yaw;
      this.world.scene.add(holder);
      this.world.player = holder;
      this.player = { obj: holder, hp: 100, max: 100, shield: 0, shieldT: 0, mirrorT: 0, walk: 0 };
      this.world.tip = () => this.tip();
      this.setCamMode(camMode || 'third');
      this.known = GW.spellsAtStart(li);
      this.cooldowns = {};
      this.selected = null;
      this.boss = null;
      this.gems = 0;
      this.score = 0;
      this.checkpoint = { x: this.map.start.x, z: this.map.start.z, yaw: this.map.start.yaw };
      // monsters marked afterShrine appear only once the first spell has been learned
      this.wardIntroShown = false;
      for (const s of this.map.spawns) if (!s.afterShrine) this.spawn(s.kind, false, s, this.pickWard(s.zone));
      this.waiting = this.map.spawns.filter(s => s.afterShrine);
      this.state = 'play';
      GW.Input.reset();
      this.ui.enterLevel(this);
      this.ui.banner(t('level', { n: li + 1 }) + ': ' + L(this.level.name), t(this.level.sub), 3.5);
      this.updateObjective();
    }
    clear() {
      for (const e of this.enemies) { this.world.remove(e.obj); this.ui.removeBar(e); this.dropMark(e); }
      this.enemies = []; this.timers = [];
      if (this.player) this.world.remove(this.player.obj);
      this.player = null; this.world.player = null;
      this.world.hideShield();
      this.world.setTarget(null);
      this.world.setBeacon(null);
      this.world.fx.length = 0;
    }
    quit() { this.clear(); this.state = 'menu'; this.world.mode = 'menu'; }
    after(sec, fn) { this.timers.push({ t: sec, fn }); }

    setCamMode(m) {
      this.camMode = m;
      this.world.camMode = m;
      if (this.char) this.char.visible = m !== 'first';
    }
    tip() {
      if (this.camMode === 'first') return this.world.staffTip();
      const p = V(); this.char.userData.gem.getWorldPosition(p); return p;
    }

    // the next thing to do: shrine, gate or boss
    updateObjective() {
      const o = this.map.objectives.find(o => !(o.done || o.open));
      this.objective = o || null;
      if (!o) { this.world.setBeacon(null); return; }
      const col = o.kind === 'shrine' ? GW.SPELLS[o.spell].color : o.kind === 'gate' ? '#b07dff' : '#ff4d6d';
      this.world.setBeacon(o.x, o.z, col);
    }

    // ---------------- monsters ----------------
    /** families of attack spells the player has (or will have) when reaching clearing `zone` */
    familiesAt(zone) {
      const ids = zone === undefined ? this.known : GW.spellsAtStart(this.li).concat(this.level.spells.slice(0, zone));
      return [...new Set(ids.filter(id => !GW.SUPPORT_SPELLS.includes(id)).map(GW.familyOf))];
    }
    /** maybe shield a monster: then only one family of spells can hurt it */
    pickWard(zone) {
      const fams = this.familiesAt(zone);
      const chance = this.diff.ward + (this.li >= 4 ? 0.1 : 0);
      // never in the very first clearings of the game: the player needs to learn the basics first
      if (!fams.length || (this.li === 0 && zone < 1) || Math.random() > chance) return null;
      return fams[Math.floor(Math.random() * fams.length)];
    }
    canHurt(e, spellId) { return !e.ward || GW.familyOf(spellId) === e.ward; }

    spawn(kind, isBoss, at, ward) {
      const obj = GW.buildModel(kind, this.level.theme);
      const d = this.diff, lvlMul = 1 + 0.15 * this.li;
      let e;
      if (isBoss) {
        const b = this.level.boss;
        e = { kind, isBoss: true, hp: Math.round(b.hp * d.bossHp), speed: 2.2 * d.speed, dmg: b.dmg * d.dmg, fly: kind === 'wyvern' || kind === 'stormking' };
      } else {
        const m = GW.MONSTERS[kind];
        e = { kind, hp: Math.round(m.hp * d.hp * lvlMul), speed: m.speed * d.speed * rand(0.9, 1.1), dmg: m.dmg * d.dmg, rate: m.rate, fly: m.fly };
      }
      if (ward) { e.ward = ward; e.hp = Math.round(e.hp * 1.25); e.mark = this.world.wardMark(ward); }
      e.max = e.hp; e.obj = obj; e.alive = true; e.atkT = rand(0.5, 1.2); e.freezeT = 0; e.stunT = 0;
      e.t = rand(0, 10); e.flashT = 0; e.lunge = 0; e.state = 'idle'; e.wT = 0;
      e.height = obj.userData.height;
      e.baseY = e.fly ? (isBoss ? 3.2 : 1.9) : 0;
      e.home = { x: at.x, z: at.z };
      obj.position.set(at.x, e.baseY, at.z);
      obj.rotation.y = rand(0, Math.PI * 2);
      this.world.scene.add(obj);
      this.enemies.push(e);
      if (!isBoss) this.ui.addBar(e);
      return e;
    }
    alive() { return this.enemies.filter(e => e.alive); }
    near(r) { const p = this.player.obj.position; return this.alive().filter(e => flat(e.obj.position, p) < r); }
    target(spellId) {
      const p = this.player.obj.position, yaw = this.player.obj.rotation.y;
      let best = null, bs = Infinity;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const d = flat(e.obj.position, p);
        if (d > RANGE) continue;
        const a = Math.atan2(e.obj.position.x - p.x, e.obj.position.z - p.z);
        let off = Math.abs(a - yaw) % (Math.PI * 2); if (off > Math.PI) off = Math.PI * 2 - off;
        const s = d + (off > 1.2 ? 12 : 0) + (e.state === 'chase' ? -3 : 0) + (spellId && !this.canHurt(e, spellId) ? 30 : 0);
        if (s < bs) { bs = s; best = e; }
      }
      return best;
    }
    center(e) { const p = e.obj.position.clone(); p.y += e.height * (e.fly ? 0.1 : 0.5); return p; }

    damage(e, amount, spellId, quiet) {
      if (!e || !e.alive) return false;
      if (!this.canHurt(e, spellId)) { this.immune(e); return false; }
      let mult = 1;
      if (e.isBoss && e.weakList && e.weakList[e.weakIdx] === spellId) mult = 2.5;
      const amt = Math.round(amount * mult);
      e.hp -= amt; e.flashT = 0.15;
      if (e.state === 'idle') e.state = 'chase'; // hitting a monster wakes it up
      this.ui.floatText(this.world.project(this.center(e).add(V(0, e.height * 0.6, 0))), '-' + amt, mult > 1 ? 'crit' : 'dmg');
      if (mult > 1) this.ui.floatText(this.world.project(this.center(e).add(V(0, e.height * 0.9, 0))), t('weakHit'), 'crit');
      if (!quiet) GW.audio.hit();
      if (e.hp <= 0) this.kill(e);
      return true;
    }
    immune(e) {
      this.ui.floatText(this.world.project(this.center(e).add(V(0, e.height * 0.6, 0))), t('immune'), 'info');
      e.flashT = 0.1;
      const now = performance.now();
      if (!(this.immuneMsgT > now)) {
        this.immuneMsgT = now + 2500;
        this.ui.feedback([t('wardHint', { fam: t('fam_' + e.ward) })], 'meh');
      }
    }
    dropMark(e) { if (e.mark) { this.world.remove(e.mark); e.mark = null; } }
    kill(e, banished) {
      if (!e.alive) return;
      e.alive = false; e.hp = 0;
      this.ui.removeBar(e);
      this.dropMark(e);
      if (!banished) {
        this.world.burst(this.center(e), 0xffffff, 18, 3, 0.35, 0.6);
        this.world.fadeOut(e.obj, 0.45);
      }
      this.enemies = this.enemies.filter(x => x !== e);
      if (!e.isBoss && !e.minion) this.addGems(1, e.obj.position);
      this.addScore(e.isBoss ? 'boss' : e.minion ? 'minion' : e.kind, e.obj.position, e.ward ? 1.5 : 1);
      if (e.isBoss) {
        for (const m of this.alive()) if (m.minion) this.kill(m);
        this.ui.bossBar(null);
        this.world.shake = 1;
        this.world.burst(this.center(e), 0xffe27a, 60, 6, 0.6, 1.2);
        this.map.objectives.find(o => o.kind === 'boss').done = true;
        this.updateObjective();
        this.state = 'won';
        this.addGems(10, e.obj.position);
        setTimeout(() => this.ui.levelWon(this), 1800);
      }
    }
    addScore(what, pos, mult = 1) {
      const n = Math.round((GW.POINTS[what] || 10) * GW.POINT_MULT[this.diffName] * mult);
      this.score += n;
      this.ui.setScore(this.score);
      if (pos) this.ui.floatText(this.world.project(V(pos.x, 2.9, pos.z)), '+' + n + ' ★', 'score');
    }
    addGems(n, pos) {
      this.gems += n;
      this.ui.addGems(n);
      if (pos) this.ui.floatText(this.world.project(V(pos.x, 2.2, pos.z)), '+' + n + ' 💎', 'gem');
    }

    hurtPlayer(amount, src) {
      if (this.state !== 'play') return;
      const p = this.player, pp = p.obj.position;
      if (p.mirrorT > 0 && src && src.alive) {
        this.ui.floatText(this.world.project(V(pp.x, 2.4, pp.z)), t('reflected'), 'info');
        this.world.pulseShield();
        this.world.projectile({ mesh: this.world.make('orb', 0xe8f0ff), from: V(pp.x, 1.4, pp.z), target: () => this.center(src), speed: 20,
          onHit: () => this.damage(src, Math.round(Math.max(15, amount * 3) * (p.mirrorP || 1)), 'mirror') });
        return;
      }
      if (p.shield > 0) {
        const a = Math.min(p.shield, amount);
        p.shield -= a; amount -= a;
        this.world.pulseShield();
        if (amount <= 0) this.ui.floatText(this.world.project(V(pp.x, 2.4, pp.z)), t('shielded'), 'info');
        if (p.shield <= 0) { p.shieldT = 0; this.refreshShield(); }
      }
      if (amount <= 0) return;
      p.hp -= amount;
      this.world.shake = Math.max(this.world.shake, 0.35);
      this.ui.hurt();
      GW.audio.hurt();
      if (p.hp <= 0) {
        p.hp = 0;
        this.state = 'dead';
        GW.audio.lose();
        setTimeout(() => this.ui.playerDown(this), 700);
      }
    }
    respawn() {
      const p = this.player, c = this.checkpoint;
      p.hp = p.max; p.shield = 0; p.mirrorT = 0; this.refreshShield();
      p.obj.position.set(c.x, 0, c.z); p.obj.rotation.y = c.yaw;
      for (const e of this.alive()) {
        if (e.minion) { this.kill(e, true); this.world.remove(e.obj); continue; }
        if (e.isBoss) continue;
        e.state = 'idle'; e.obj.position.set(e.home.x, e.baseY, e.home.z);
      }
      if (this.boss && this.boss.alive) { this.boss.active = false; this.ui.bossBar(null); }
      this.world.camPos.set(c.x, 3, c.z);
      this.state = 'play';
    }
    refreshShield() {
      const p = this.player;
      if (p.mirrorT > 0) this.world.showShield('mirror', 0xe8f0ff, p.obj);
      else if (p.shield > 0) this.world.showShield('corner', 0x7fc8ff, p.obj);
      else this.world.hideShield();
    }

    // ---------------- per-frame ----------------
    update(dt) {
      if (this.state !== 'play' && this.state !== 'won') return;
      for (let i = this.timers.length - 1; i >= 0; i--) {
        const tm = this.timers[i]; tm.t -= dt;
        if (tm.t <= 0) { this.timers.splice(i, 1); tm.fn(); }
      }
      if (this.state !== 'play') return;
      const ts = this.world.drawing ? this.diff.drawSlow : 1; // monsters slow down while you draw
      for (const id in this.cooldowns) this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
      const p = this.player;
      if (p.shieldT > 0) { p.shieldT -= dt; if (p.shieldT <= 0) { p.shield = 0; this.refreshShield(); } }
      if (p.mirrorT > 0) { p.mirrorT -= dt; if (p.mirrorT <= 0) this.refreshShield(); }

      // walking
      const I = GW.Input, o = p.obj;
      o.rotation.y -= I.turn * 2.5 * dt;
      const f = I.forward, speed = f >= 0 ? 7.5 : 4;
      if (f) this.map.move(o.position, Math.sin(o.rotation.y) * f * speed * dt, Math.cos(o.rotation.y) * f * speed * dt, 0.45);
      p.walk += ((Math.abs(f) > 0.05 ? Math.min(1, Math.abs(f)) : 0) - p.walk) * Math.min(1, dt * 10);
      this.char.userData.glow = this.world.drawing ? 0.8 : 0;
      this.char.userData.anim(this.world.time, p.walk);

      this.checkPlaces();

      for (const e of this.enemies.slice()) {
        if (!e.alive) continue;
        const d = flat(e.obj.position, o.position);
        if (d > 110 && !e.isBoss) continue;
        e.flashT = Math.max(0, e.flashT - dt);
        this.paint(e);
        if (e.freezeT > 0) { e.freezeT -= dt; if (e.freezeT <= 0 && e.ice) { this.world.remove(e.ice); e.ice = null; } continue; }
        const edt = e.stunT > 0 ? 0 : dt * ts;
        if (e.stunT > 0) e.stunT -= dt;
        e.t += edt;
        e.obj.userData.anim(e.t);
        if (e.isBoss) this.updateBoss(e, edt, dt, d);
        else this.updateMonster(e, edt, d);
      }
      for (const e of this.enemies) if (e.mark) {
        const o = e.obj.position;
        e.mark.position.set(o.x, o.y + e.height + 0.85, o.z);
        e.mark.quaternion.copy(this.world.camera.quaternion);
      }
      const tgt = this.target();
      this.world.setTarget(tgt ? tgt.obj : null, tgt && tgt.isBoss ? 2.4 : 1);
      this.ui.updateHud(this);
    }

    // shrines, gates, chests, potions and the boss arena
    checkPlaces() {
      const pp = this.player.obj.position;
      for (const ob of this.map.objectives) {
        const d = flat(ob, pp);
        if (ob.kind === 'shrine' && !ob.done && d < 2.6) { this.learn(ob); return; }
        if (ob.kind === 'gate' && !ob.open) {
          // only from the near side of the gate
          const side = (pp.x - ob.x) * Math.sin(ob.yaw) + (pp.z - ob.z) * Math.cos(ob.yaw);
          if (d > 6) ob.armed = true;
          if (d < 3.6 && side < 0 && ob.armed !== false) { ob.armed = false; this.openPuzzle(ob); return; }
        }
        if (ob.kind === 'boss' && !ob.done && !this.boss && d < ob.r - 3) this.startBoss(ob);
        if (ob.kind === 'boss' && this.boss && this.boss.alive && !this.boss.active && d < ob.r - 3) { this.boss.active = true; this.ui.bossBar(this.boss, L(this.level.boss.name)); }
      }
      for (const c of this.map.chests) {
        if (c.opened) continue;
        const dc = flat(c, pp);
        if (dc > 4) c.armed = true;
        if (dc < 1.8 && c.armed !== false) { c.armed = false; this.chestRiddle(c); return; }
      }
      for (const po of this.map.potions) {
        if (!po.taken && flat(po, pp) < 1.3) {
          po.taken = true; this.world.remove(po.mesh);
          const before = this.player.hp;
          this.player.hp = Math.min(this.player.max, this.player.hp + 30);
          this.world.healFx(pp); this.ui.flash('heal'); GW.audio.cast('heal');
          this.ui.floatText(this.world.project(V(pp.x, 2.3, pp.z)), t('healed', { n: Math.round(this.player.hp - before) }), 'heal');
        }
      }
    }
    /** a treasure chest only opens after a geometry riddle about something already learned */
    chestRiddle(c) {
      const ids = this.known.length ? this.known : this.level.spells.slice(0, 1);
      const tag = GW.SPELLS[ids[Math.floor(Math.random() * ids.length)]].tag;
      const qs = GW.makePuzzles([tag], this.diffName, this.diffName === 'hard' ? 2 : 1);
      for (const q of qs) if (q.type === 'draw') q.text = t('pzDrawChest', { shape: t(q.tag) });
      this.state = 'puzzle';
      GW.Input.reset();
      this.ui.puzzle(qs, solved => {
        this.state = 'play';
        GW.Input.reset();
        if (solved) this.openChest(c);
      }, t('chestTitle'));
    }
    openChest(c) {
      c.opened = true;
      this.world.openChest(c);
      GW.audio.learn();
      this.addGems(c.gems, V(c.x, 0, c.z));
      this.addScore('chest', V(c.x, 0.6, c.z));
      if (c.fact) this.ui.fact(L(c.fact));
    }
    learn(ob) {
      this.world.learnShrine(ob);
      if (!this.known.includes(ob.spell)) this.known.push(ob.spell);
      this.checkpoint = { x: ob.x, z: ob.z + 0, yaw: this.player.obj.rotation.y };
      this.ui.renderSpells(this);
      this.updateObjective();
      this.state = 'card';
      GW.audio.learn();
      this.ui.spellCard(ob.spell, true, () => {
        this.state = 'play'; GW.Input.reset();
        if (this.waiting && this.waiting.length) {
          for (const s of this.waiting) {
            const e = this.spawn(s.kind, false, s, null);
            this.world.burst(this.center(e), 0xb07dff, 20, 3, 0.35, 0.6);
          }
          this.waiting = [];
          this.ui.banner(t('monstersAhead'), t('tryNewSpell'), 3);
        }
      });
    }
    openPuzzle(gate) {
      // review levels quiz everything learned so far
      const pool = this.level.review ? this.known : this.level.spells;
      const tags = gate.focus === 'mixed' ? [...new Set(pool.map(id => GW.SPELLS[id].tag))].sort(() => Math.random() - 0.5) : [GW.SPELLS[gate.focus].tag];
      const qs = GW.makePuzzles(tags, this.diffName, this.diff.puzzles);
      this.state = 'puzzle';
      GW.Input.reset();
      this.ui.puzzle(qs, solved => {
        this.state = 'play';
        GW.Input.reset();
        if (!solved) return;
        this.world.openGate(gate);
        GW.audio.win();
        this.ui.banner(t('gateOpen'), '', 2);
        this.checkpoint = { x: gate.x + Math.sin(gate.yaw) * 3, z: gate.z + Math.cos(gate.yaw) * 3, yaw: gate.yaw };
        this.addGems(3, V(gate.x, 0, gate.z));
        this.updateObjective();
      });
    }
    startBoss(ob) {
      const b = this.level.boss;
      this.ui.banner(t('bossComing'), L(b.name), 2.4);
      GW.audio.boss();
      const e = this.spawn(b.kind, true, { x: ob.x, z: ob.z });
      this.boss = e;
      e.active = true; e.arena = ob;
      e.weakList = b.weak.filter(id => this.known.includes(id));
      e.weakIdx = 0; e.weakT = 12;
      e.attackT = 3; e.summonT = 14;
      this.world.burst(this.center(e), 0xff4d6d, 50, 5, 0.6, 1);
      this.ui.bossBar(e, L(b.name));
    }

    paint(e) {
      const frozen = e.freezeT > 0, f = e.flashT > 0;
      for (const m of e.obj.userData.mats) {
        if (f) { m.emissive.setHex(0xff6060); m.emissiveIntensity = 0.9; }
        else if (frozen) { m.emissive.setHex(0x3a9ad0); m.emissiveIntensity = 0.6; }
        else { m.emissive.setHex(m.userData.baseEmissive); m.emissiveIntensity = m.userData.baseIntensity; }
      }
    }
    stepTo(e, x, z, speed, dt, stopAt = 0) {
      const o = e.obj.position, dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz);
      if (d <= stopAt + 0.05) return d;
      const s = Math.min(d - stopAt, speed * dt);
      this.map.move(o, dx / d * s, dz / d * s, 0.5);
      return d;
    }
    updateMonster(e, dt, d) {
      const o = e.obj, pp = this.player.obj.position;
      e.lunge = Math.max(0, e.lunge - dt * 3);
      if (e.state === 'idle') {
        e.wT -= dt;
        if (e.wT <= 0) { e.wT = rand(2, 4); e.wx = e.home.x + rand(-4, 4); e.wz = e.home.z + rand(-4, 4); }
        this.stepTo(e, e.wx, e.wz, e.speed * 0.35, dt, 0.2);
        o.rotation.y = Math.atan2(e.wx - o.position.x, e.wz - o.position.z);
        if (d < this.diff.aggro) { e.state = 'chase'; if (e.ward && !this.wardIntroShown) { this.wardIntroShown = true; this.ui.banner(t('wardIntro'), t('wardIntroSub'), 4); } }
      } else if (e.state === 'chase') {
        const fromHome = Math.hypot(o.position.x - e.home.x, o.position.z - e.home.z);
        if (!e.minion && (d > this.diff.aggro * 2.4 || fromHome > 54)) e.state = 'return';
        this.stepTo(e, pp.x, pp.z, e.speed, dt, 1.4);
        o.rotation.y = Math.atan2(pp.x - o.position.x, pp.z - o.position.z);
        if (d < 2.1) {
          e.atkT -= dt;
          if (e.atkT <= 0) { e.atkT = e.rate; e.lunge = 1; this.hurtPlayer(e.dmg, e); }
        }
      } else {
        const dh = this.stepTo(e, e.home.x, e.home.z, e.speed, dt, 0.3);
        o.rotation.y = Math.atan2(e.home.x - o.position.x, e.home.z - o.position.z);
        if (dh < 0.6) { e.state = 'idle'; e.hp = e.max; }
        if (d < this.diff.aggro * 0.6) e.state = 'chase';
      }
      // keep monsters from piling into one spot
      for (const other of this.enemies) {
        if (other === e || !other.alive) continue;
        const dx = o.position.x - other.obj.position.x, dz = o.position.z - other.obj.position.z, dd = Math.hypot(dx, dz);
        if (dd > 0 && dd < 1.1) this.map.move(o.position, dx / dd * 0.03, dz / dd * 0.03, 0.5);
      }
      o.position.y = e.baseY + (e.lunge > 0 ? Math.sin(e.lunge * Math.PI) * 0.25 : 0);
    }
    updateBoss(e, dt, realDt, d) {
      const o = e.obj, pp = this.player.obj.position;
      const hover = e.kind === 'sorcerer' || e.kind === 'crystalqueen';
      o.position.y = e.baseY + (e.fly || hover ? Math.sin(e.t * 1.5) * 0.3 + (hover ? 0.4 : 0) : 0);
      o.rotation.y = Math.atan2(pp.x - o.position.x, pp.z - o.position.z);
      if (!e.active) return;
      // keep a middle distance from the wizard
      if (d > 17) this.stepTo(e, pp.x, pp.z, e.speed, dt, 16);
      else if (d < 11) { const ax = o.position.x - pp.x, az = o.position.z - pp.z; this.map.move(o.position, ax / d * e.speed * dt, az / d * e.speed * dt, 1.5); }
      e.weakT -= realDt;
      if (e.weakT <= 0 && e.weakList.length > 1) { e.weakIdx = (e.weakIdx + 1) % e.weakList.length; e.weakT = 12; this.ui.bossBar(e, null); }
      e.attackT -= dt;
      if (e.attackT <= 0) {
        e.attackT = rand(2.6, 3.8);
        const colors = { treant: 0x9bff5a, golem: 0xff7a1a, wyvern: 0x8fe8ff, sorcerer: 0xff3df2, crystalqueen: 0xd08cff, stormking: 0xfff27a };
        const from = this.center(e).add(V(0, e.height * 0.3, 0));
        // aimed where you are now: walk away to dodge it!
        const aim = V(pp.x, 1, pp.z);
        const marker = new T.Mesh(new T.RingGeometry(1.2, 1.5, 24), new T.MeshBasicMaterial({ color: colors[e.kind], transparent: true, opacity: 0.7, depthWrite: false }));
        marker.rotation.x = -Math.PI / 2; marker.position.set(aim.x, 0.07, aim.z); this.world.scene.add(marker);
        this.world.projectile({ mesh: this.world.make('orb', colors[e.kind]), from, target: () => aim, speed: 10, trail: colors[e.kind],
          onHit: () => {
            this.world.remove(marker);
            this.world.burst(aim, colors[e.kind], 24, 4, 0.45, 0.6);
            if (flat(aim, this.player.obj.position) < 1.8) this.hurtPlayer(e.dmg, e);
          } });
      }
      e.summonT -= dt;
      if (e.summonT <= 0) {
        e.summonT = 16;
        if (this.alive().length < 4) for (const k of this.level.boss.minions) {
          const a = rand(0, Math.PI * 2);
          const m = this.spawn(k, false, { x: o.position.x + Math.sin(a) * 2.5, z: o.position.z + Math.cos(a) * 2.5 }, this.pickWard());
          m.minion = true; m.state = 'chase';
        }
      }
    }

    // ---------------- casting ----------------
    select(id) { this.selected = this.selected === id ? null : id; this.ui.renderSpells(this); }

    /** strokes drawn by the player -> recognise -> cast */
    onDrawing(strokes, pad) {
      if (this.state !== 'play') return;
      const res = GW.Geometry.recognize(strokes, this.diffName);
      const msg = [];
      const desc = this.describe(res);
      if (res.primary === 'tooSmall' || res.primary === 'notRecognized') {
        pad.showResult(res, strokes, '#ff8a8a');
        this.ui.feedback([t(res.primary)], 'bad');
        GW.audio.fail();
        return;
      }
      let spell = null;
      if (this.selected) {
        const s = GW.SPELLS[this.selected];
        if (res.tags.has(s.tag)) spell = s;
        else {
          pad.showResult(res, strokes, '#8ad0ff');
          this.ui.feedback([t('youDrew', { shape: desc }), t('needsShape', { spell: L(s.name), shape: t(s.tag) })], 'bad');
          GW.audio.fail();
          return;
        }
      } else {
        // first the spells for what the drawing looks like, then the ones it is close enough to
        const byTags = tags => this.known.map(id => GW.SPELLS[id]).filter(s => tags.has(s.tag))
          .sort((a, b) => GW.Geometry.PRIORITY.indexOf(a.tag) - GW.Geometry.PRIORITY.indexOf(b.tag));
        const look = byTags(res.lookTags || res.tags);
        let cands = look.concat(byTags(res.tags).filter(s => !look.includes(s)));
        const facing = this.target(), here = this.level.spells;
        const rank = s => (facing && facing.ward && !GW.SUPPORT_SPELLS.includes(s.id) && !this.canHurt(facing, s.id) ? 4 : 0) +
          (look.includes(s) ? 0 : 2) + (here.includes(s.id) ? 0 : 1);
        cands = cands.map((s, i) => [s, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]);
        // a shape can fit several spells (a right scalene triangle): use one that is ready
        spell = cands.find(s => !(this.cooldowns[s.id] > 0)) || cands[0] || null;
      }
      msg.push(t('youDrew', { shape: desc }));
      if (!spell) {
        pad.showResult(res, strokes, '#8ad0ff');
        msg.push(res.ok ? (this.known.length ? t('noSpellFor') : t('noSpellsYet')) : t('notGeoShape'));
        this.ui.feedback(msg, 'meh');
        GW.audio.fail();
        return;
      }
      if (this.cooldowns[spell.id] > 0) {
        pad.showResult(res, strokes, '#8ad0ff');
        msg.push(t('recharging', { spell: L(spell.name) }));
        this.ui.feedback(msg, 'meh');
        return;
      }
      if (res.lookTags && !res.lookTags.has(spell.tag)) msg.push(t('closeEnough', { shape: t(spell.tag) }));
      else if (spell.tag !== res.primary && (HIER[res.primary] || []).includes(spell.tag))
        msg.push(t('alsoIs', { a: t(res.primary), b: t(spell.tag) }));
      if (!this.cast(spell)) {
        pad.showResult(res, strokes, '#8ad0ff');
        msg.push(t('noTarget'));
        this.ui.feedback(msg, 'meh');
        return;
      }
      msg.push(spell.emoji + ' ' + t('cast', { spell: L(spell.name) }));
      pad.showResult(res, strokes, spell.color);
      this.ui.feedback(msg, 'good');
      if (this.selected) { this.selected = null; this.ui.renderSpells(this); }
    }
    describe(res) {
      const names = res.names.map(n => t(n, { n: res.n }));
      let s = names.join(', ');
      if (GW.i18n.lang === 'en') s = s.charAt(0).toUpperCase() + s.slice(1);
      if (res.degrees && res.primary.startsWith('angle')) s += ' (' + res.degrees + '°)';
      return s;
    }

    cast(spell) {
      const W = this.world, id = spell.id, col = new T.Color(spell.color).getHex();
      const tgt = this.target(id);
      const pl = this.player.obj, pp = pl.position;
      const needsTarget = !['corner', 'heal', 'mirror', 'wind', 'quake', 'rockslide', 'volcano', 'wave'].includes(id);
      if (needsTarget && !tgt) return false;
      if (['rockslide', 'volcano', 'shards'].includes(id) && !this.near(AOE).length) return false;
      this.cooldowns[spell.id] = spell.cd;
      // turn to face the target
      if (tgt && this.camMode !== 'first') pl.rotation.y = Math.atan2(tgt.obj.position.x - pp.x, tgt.obj.position.z - pp.z);
      if (this.camMode === 'first') W.flashStaff(col);
      else { this.char.userData.cast(col); W.burst(this.tip(), col, 14, 1.5, 0.18, 0.4); }
      GW.audio.cast(id);
      const from = this.tip();
      const all = this.near(AOE);
      const P = GW.spellPower(id, this.li), dm = x => Math.round(x * P); // harder shapes hit harder
      switch (id) {
        case 'dagger':
          for (let i = 0; i < 3; i++) W.projectile({ mesh: W.make('dagger'), from, target: () => this.center(tgt), speed: 24, delay: i * 0.09,
            onHit: () => this.damage(tgt, dm(13), id, i > 0) });
          break;
        case 'corner':
          this.player.shield = this.player.shieldMax = dm(40); this.player.shieldT = 8; this.refreshShield();
          break;
        case 'mirror':
          this.player.mirrorT = 8; this.player.mirrorP = P; this.refreshShield();
          break;
        case 'wind':
          W.windFan(col, pp, pl.rotation.y);
          for (const e of all) this.after(0.25, () => {
            if (this.damage(e, dm(18), id, true) && e.alive && !e.isBoss) {
              const dx = e.obj.position.x - pp.x, dz = e.obj.position.z - pp.z, d = Math.hypot(dx, dz) || 1;
              for (let k = 0; k < 14; k++) this.map.move(e.obj.position, dx / d * 0.35, dz / d * 0.35, 0.5);
            }
          });
          break;
        case 'wave':
          W.windFan(col, pp, pl.rotation.y); W.groundRing(pp, col);
          for (const e of all) this.after(0.3, () => {
            W.burst(e.obj.position.clone().setY(0.4), col, 16, 3, 0.35, 0.6);
            if (this.damage(e, dm(16), id, true) && e.alive && !e.isBoss) {
              const dx = e.obj.position.x - pp.x, dz = e.obj.position.z - pp.z, d = Math.hypot(dx, dz) || 1;
              for (let k = 0; k < 12; k++) this.map.move(e.obj.position, dx / d * 0.35, dz / d * 0.35, 0.5);
            }
          });
          break;
        case 'thorns': {
          // up to 3 monsters this spell can hurt, closest first; one monster gets all 3 thorns
          const list = this.alive().filter(e => flat(e.obj.position, pp) < RANGE && this.canHurt(e, id))
            .sort((a, b) => flat(a.obj.position, pp) - flat(b.obj.position, pp)).slice(0, 3);
          const goals = list.length ? list : [tgt];
          for (let i = 0; i < 3; i++) {
            const e = goals[i % goals.length];
            W.projectile({ mesh: W.make('shard', col), from, target: () => this.center(e), speed: 22, spin: 10, delay: i * 0.1, trail: col,
              onHit: () => this.damage(e, dm(18), id, i > 0) });
          }
          break;
        }
        case 'crossfire': {
          // two beams from either side of the wizard cross on the target: an X
          const side = V(Math.cos(pl.rotation.y), 0, -Math.sin(pl.rotation.y)).multiplyScalar(2.2);
          const to = this.center(tgt);
          const a = from.clone().add(side).setY(from.y + 0.6), b = from.clone().sub(side).setY(from.y + 0.6);
          W.lightning(a, to, col, 0.45); W.lightning(b, to, col, 0.45);
          W.burst(to, col, 26, 4, 0.35, 0.5);
          this.damage(tgt, dm(18), id);
          this.after(0.2, () => { if (tgt.alive) { W.lightning(a, this.center(tgt), col, 0.3); this.damage(tgt, dm(18), id, true); } });
          break;
        }
        case 'kite': {
          const list = this.alive().filter(e => flat(e.obj.position, pp) < RANGE && this.canHurt(e, id))
            .sort((a, b) => flat(a.obj.position, pp) - flat(b.obj.position, pp)).slice(0, 3);
          (list.length ? list : [tgt]).forEach((e, i) => this.after(0.15 + i * 0.18, () => {
            if (!e.alive) return;
            const to = this.center(e), sky = to.clone().add(V(rand(-1, 1), 14, rand(-1, 1)));
            W.lightning(sky, to, 0xfff27a, 0.5); W.burst(to, 0xfff27a, 24, 4, 0.4, 0.5); W.shake = Math.max(W.shake, 0.25);
            this.damage(e, dm(22), id, i > 0);
          }));
          break;
        }
        case 'quake':
          W.shake = 0.9; W.groundRing(pp, col);
          for (const e of all) {
            W.burst(e.obj.position.clone().setY(0.2), 0xa0703a, 14, 2.5, 0.4, 0.7);
            this.damage(e, dm(15), id, true); e.stunT = e.isBoss ? 1 : 2;
          }
          break;
        case 'rails': {
          const two = this.alive().filter(e => flat(e.obj.position, pp) < RANGE).sort((a, b) => flat(a.obj.position, pp) - flat(b.obj.position, pp)).slice(0, 2);
          const side = V(Math.cos(pl.rotation.y), 0, -Math.sin(pl.rotation.y)).multiplyScalar(0.22);
          two.forEach((e, i) => {
            const to = this.center(e);
            W.lightning(from.clone().add(side), to.clone().add(side), col, 0.4);
            W.lightning(from.clone().sub(side), to.clone().sub(side), col, 0.4);
            W.burst(to, col, 16, 3, 0.3, 0.4);
            this.damage(e, dm(two.length === 1 ? 32 : 21), id, i > 0);
          });
          break;
        }
        case 'heal': {
          const before = this.player.hp;
          this.player.hp = Math.min(this.player.max, this.player.hp + dm(23));
          W.healFx(pp); this.ui.flash('heal');
          this.ui.floatText({ x: W.width / 2, y: W.height * 0.45, visible: true }, t('healed', { n: Math.round(this.player.hp - before) }), 'heal');
          break;
        }
        case 'fireball':
          W.projectile({ mesh: W.make('fireball'), from, target: () => this.center(tgt), speed: 15, trail: 0xff7a1a,
            onHit: pos => {
              W.burst(pos, 0xff7a1a, 40, 5, 0.5, 0.7); W.burst(pos, 0xffe14d, 20, 3, 0.4, 0.5); W.shake = 0.3;
              this.damage(tgt, dm(30), id);
              for (const e of this.alive()) if (e !== tgt && e.obj.position.distanceTo(tgt.obj.position) < 3) this.damage(e, dm(11), id, true);
            } });
          break;
        case 'spear':
          W.projectile({ mesh: W.make('spear'), from, target: () => this.center(tgt), speed: 28, trail: 0xffe9a8,
            onHit: pos => { W.burst(pos, 0xffe9a8, 24, 4, 0.35, 0.5); this.damage(tgt, dm(44), id); } });
          break;
        case 'rockslide':
          all.forEach((e, i) => {
            const st = e.obj.position.clone().add(V(-4, 8, -4));
            W.projectile({ mesh: W.make('boulder'), from: st, target: () => this.center(e), speed: 13, spin: 8, delay: i * 0.12,
              onHit: pos => { W.burst(pos, 0x8a7560, 14, 3, 0.4, 0.6); W.shake = 0.3; this.damage(e, dm(20), id, i > 0); } });
          });
          break;
        case 'shards': {
          const pool = all.length ? all : [tgt];
          for (let i = 0; i < 6; i++) {
            const e = pool[Math.floor(Math.random() * pool.length)];
            W.projectile({ mesh: W.make('shard', col), from, target: () => this.center(e), speed: 20, spin: 14, delay: i * 0.07, trail: col,
              onHit: () => this.damage(e, dm(10), id, i > 0) });
          }
          break;
        }
        case 'icecube':
          W.burst(this.center(tgt), 0xbff4ff, 30, 3, 0.35, 0.6);
          if (this.damage(tgt, dm(25), id) && tgt.alive) {
            tgt.freezeT = tgt.isBoss ? 2.5 : 5;
            if (!tgt.ice) tgt.ice = W.iceBlock(tgt.obj, tgt.isBoss ? 2.5 : tgt.obj.userData.height);
            if (tgt.isBoss) tgt.ice.scale.set(2.5, 1.6, 2.5);
            this.ui.floatText(W.project(this.center(tgt)), t('frozen'), 'info');
          }
          break;
        case 'door':
          if (tgt.isBoss) {
            W.door(tgt.obj.position.clone(), col, () => this.damage(tgt, dm(42), id));
          } else if (!this.canHurt(tgt, id)) {
            this.immune(tgt);
          } else {
            tgt.alive = false;
            this.ui.removeBar(tgt);
            this.dropMark(tgt);
            this.enemies = this.enemies.filter(x => x !== tgt);
            if (!tgt.minion) this.addGems(1, tgt.obj.position);
            this.addScore(tgt.minion ? 'minion' : tgt.kind, tgt.obj.position, tgt.ward ? 1.5 : 1);
            W.door(tgt.obj.position.clone(), col, pos => W.suck(tgt.obj, pos.clone().setY(1.2), 0.7));
            this.ui.floatText(W.project(this.center(tgt)), t('banished'), 'info');
          }
          break;
        case 'diamond':
          W.projectile({ mesh: W.make('diamond'), from, target: () => this.center(tgt), speed: 22, trail: 0x7ff6ff,
            onHit: pos => { W.burst(pos, 0x7ff6ff, 36, 5, 0.4, 0.6); this.damage(tgt, dm(43), id); } });
          break;
        case 'volcano':
          W.shake = 0.6;
          all.forEach((e, i) => this.after(i * 0.1, () => { W.lavaColumn(e.obj.position.clone()); this.damage(e, dm(17), id, i > 0); }));
          break;
      }
      this.ui.renderSpells(this);
      return true;
    }
  }

  GW.Game = Game;
})(window);
