/* GeoWizard – menus, HUD, minimap, character creator, puzzle screen and the main loop. */
(function () {
  'use strict';
  const GW = window.GW;
  const { t, L, setLang, shapeName } = GW.i18n;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------------- saved settings ----------------
  const KEY = 'geowizard-v1';
  const save = Object.assign({ lang: 'en', diff: 'easy', unlocked: 1, sound: true, cam: 'third', gems: 0, look: null }, (() => {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; }
  })());
  if (!save.langChosen && (navigator.language || '').startsWith('he')) save.lang = 'he';
  save.look = Object.assign({}, GW.DEFAULT_LOOK, save.look || {});
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) { /* private mode */ } };
  GW.audio.on = save.sound;

  // ---------------- 3D world ----------------
  let world;
  try { world = new GW.World($('#three')); }
  catch (err) { $('#loadError').classList.remove('hidden'); console.error(err); return; }
  const menuScene = () => { world.buildLevel(GW.buildMap(0), 'forest'); world.mode = 'menu'; world.setBeacon(null); };
  menuScene();

  // ---------------- UI ----------------
  let chips = {};
  let feedbackTimer = null, bannerTimer = null, factTimer = null;
  const screens = ['menu', 'how', 'book', 'card', 'pause', 'result', 'wizard', 'puzzleScr', 'down', 'scores'];
  function show(id) { for (const s of screens) $('#' + s).classList.toggle('hidden', s !== id); }

  const ui = {
    enterLevel(game) {
      show(null);
      $('#hud').classList.remove('hidden');
      document.body.classList.add('playing');
      $('#levelName').textContent = t('level', { n: game.li + 1 }) + ' · ' + L(game.level.name);
      pad.pauseMs = game.diff.pauseMs;
      pad.cancel(); pad.clearResult();
      $('#feedback').classList.remove('show');
      $('#factToast').classList.remove('show');
      ui.bossBar(null);
      ui.renderSpells(game);
      ui.addGems(0);
      ui.setScore(0);
    },
    setScore(n) { $('#scoreCount b').textContent = n; },
    banner(big, small, dur) {
      const b = $('#banner');
      b.querySelector('.big').textContent = big;
      b.querySelector('.small').textContent = small || '';
      b.classList.add('show');
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => b.classList.remove('show'), dur * 1000);
    },
    renderSpells(game) {
      const box = $('#spells');
      box.innerHTML = '';
      chips = {};
      const order = GW.SPELL_ORDER.filter(id => game.known.includes(id));
      box.classList.toggle('many', order.length > 8);
      box.classList.toggle('lots', order.length > 15);
      for (const id of order) {
        const s = GW.SPELLS[id];
        const b = document.createElement('button');
        b.className = 'spell' + (game.selected === id ? ' sel' : '') + (game.diff.showIcons ? '' : ' noicon');
        b.style.setProperty('--c', s.color);
        b.innerHTML = (game.diff.showIcons ? GW.shapeIcon(s.tag) : '') +
          `<span class="nm">${s.emoji} ${L(s.name)}</span><span class="tm">${shapeName(s.tag)}</span><span class="cd"></span>`;
        b.addEventListener('click', e => { e.stopPropagation(); GW.audio.unlock(); game.select(id); });
        box.appendChild(b);
        chips[id] = b;
      }
      $('#spellHint').textContent = !order.length ? t('noSpellsYet') : game.selected
        ? t('selected', { spell: L(GW.SPELLS[game.selected].name) }) + ' · ' + shapeName(GW.SPELLS[game.selected].tag) : t('autoPick');
    },
    updateHud(game) {
      const p = game.player;
      $('#player .hp .fill').style.width = (p.hp / p.max * 100) + '%';
      $('#player .hp').classList.toggle('low', p.hp < 30);
      $('#hpText').textContent = Math.ceil(p.hp);
      const sh = $('#player .shield');
      if (p.mirrorT > 0) { sh.className = 'bar shield on mirror'; sh.firstElementChild.style.width = (p.mirrorT / 8 * 100) + '%'; }
      else if (p.shield > 0) { sh.className = 'bar shield on'; sh.firstElementChild.style.width = (p.shield / (p.shieldMax || 40) * 100) + '%'; }
      else sh.className = 'bar shield';
      for (const id in chips) {
        const cd = game.cooldowns[id] || 0, s = GW.SPELLS[id];
        chips[id].querySelector('.cd').style.height = (cd / s.cd * 100) + '%';
        chips[id].classList.toggle('cooling', cd > 0);
      }
      if (game.boss && game.boss.alive) $('#bossbar .fill').style.width = (game.boss.hp / game.boss.max * 100) + '%';
      // objective + compass
      const o = game.objective, pp = p.obj.position;
      if (o) {
        $('#objText').textContent = t(o.kind === 'shrine' ? 'objShrine' : o.kind === 'gate' ? 'objGate' : 'objBoss');
        const dx = o.x - pp.x, dz = o.z - pp.z;
        let rel = Math.atan2(dx, dz) - p.obj.rotation.y;
        rel = Math.atan2(Math.sin(rel), Math.cos(rel));
        $('#compass').style.transform = `rotate(${-90 - rel * 180 / Math.PI}deg)`;
        $('#objDist').textContent = Math.round(Math.hypot(dx, dz)) + 'm';
      }
      drawMinimap(game);
    },
    bossBar(e, name) {
      const bb = $('#bossbar');
      if (!e) { bb.classList.add('hidden'); return; }
      bb.classList.remove('hidden');
      if (name) $('#bossName').textContent = name;
      const id = e.weakList[e.weakIdx];
      if (!id) { $('#weak').innerHTML = ''; return; }
      const s = GW.SPELLS[id], icons = game.diff.showIcons;
      $('#weak').innerHTML = `<span>${t('weakTo')}</span>${icons ? GW.shapeIcon(s.tag) : ''}<b>${s.emoji} ${L(s.name)}</b><i>${shapeName(s.tag)}</i>`;
      $('#weak').classList.remove('pop'); void $('#weak').offsetWidth; $('#weak').classList.add('pop');
    },
    feedback(lines, kind) {
      const f = $('#feedback');
      f.innerHTML = lines.map(l => `<div>${escapeHtml(l)}</div>`).join('');
      f.className = 'show ' + kind;
      clearTimeout(feedbackTimer);
      feedbackTimer = setTimeout(() => f.classList.remove('show'), 2800);
    },
    fact(text) {
      const f = $('#factToast');
      f.innerHTML = `<b>📜 ${escapeHtml(t('treasure'))}</b><div>${escapeHtml(text)}</div>`;
      f.classList.add('show');
      clearTimeout(factTimer);
      factTimer = setTimeout(() => f.classList.remove('show'), 6000);
    },
    addGems(n) {
      save.gems = (save.gems || 0) + n;
      if (n) store();
      $('#gemCount b').textContent = save.gems;
    },
    floatText(pos, text, cls) {
      if (!pos || !pos.visible) return;
      const d = document.createElement('div');
      d.className = 'float ' + cls;
      d.textContent = text;
      d.style.left = pos.x + 'px'; d.style.top = pos.y + 'px';
      $('#bars').appendChild(d);
      setTimeout(() => d.remove(), 1200);
    },
    addBar(e) {
      const d = document.createElement('div');
      d.className = 'ebar' + (e.ward ? ' warded ' + e.ward : '');
      d.innerHTML = '<div class="fill"></div>';
      d.style.display = 'none';
      $('#bars').appendChild(d);
      e.bar = d;
    },
    removeBar(e) { if (e.bar) { e.bar.remove(); e.bar = null; } },
    updateBars(game) {
      const pp = game.player && game.player.obj.position;
      for (const e of game.enemies) {
        if (!e.bar) continue;
        const far = !pp || Math.hypot(e.obj.position.x - pp.x, e.obj.position.z - pp.z) > 40;
        const p = e.obj.position.clone(); p.y += e.height + 0.25;
        const s = world.project(p);
        e.bar.style.display = s.visible && !far ? '' : 'none';
        if (far) continue;
        e.bar.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, -50%)`;
        e.bar.firstElementChild.style.width = (Math.max(0, e.hp) / e.max * 100) + '%';
      }
    },
    hurt() { ui.flash('hurt'); },
    flash(kind) { const f = $('#flash'); f.className = ''; void f.offsetWidth; f.className = kind; },
    spellCard(id, isNew, onClose) {
      const s = GW.SPELLS[id];
      cardSpell = id;
      $('#cardTag').textContent = isNew ? t('newSpell') : t('spellbook');
      $('#cardTag').classList.toggle('new', isNew);
      $('#cardName').textContent = s.emoji + ' ' + L(s.name);
      $('#cardIcon').innerHTML = GW.shapeIcon(s.tag, 'big');
      $('#cardShape').textContent = shapeName(s.tag);
      $('#cardDef').textContent = L(s.def);
      $('#cardWhy').textContent = L(s.why);
      $('#cardEffect').textContent = L(s.effect);
      // a new spell must be drawn correctly once before you can go on
      mustDraw = isNew; practiceFails = 0;
      $('#cardBtn').textContent = isNew ? t('drawFirst') : t('back');
      $('#cardBtn').disabled = isNew;
      $('#practiceGhost').innerHTML = GW.shapeIcon(s.tag, 'big');
      $('#practiceGhost').classList.remove('show');
      const li = game.player ? game.li : GW.spellLevel(id), P = GW.spellPower(id, li), bonus = Math.round((P / s.power - 1) * 100);
      $('#cardPower').innerHTML = `<b>${escapeHtml(t('power'))}:</b> <span class="stars">${'★'.repeat(GW.powerStars(id))}<i>${'★'.repeat(5 - GW.powerStars(id))}</i></span>` +
        (bonus > 0 ? ` <span class="xp">${escapeHtml(t('powerXp', { n: bonus }))}</span>` : '') + `<small>${escapeHtml(t('powerHint'))}</small>`;
      $('#card').style.setProperty('--c', s.color);
      $('#practiceMsg').textContent = '';
      $('#practiceMsg').className = '';
      cardClose = onClose;
      show('card');
      practice.cancel(); practice.clearResult();
      requestAnimationFrame(() => practice.resize());
    },
    levelWon(game) {
      $('#hud').classList.add('hidden');
      document.body.classList.remove('playing');
      save.unlocked = Math.max(save.unlocked, Math.min(GW.LEVELS.length, game.li + 2));
      if (game.li === GW.LEVELS.length - 1) save.finished = true;
      store();
      GW.audio.win();
      const last = game.li === GW.LEVELS.length - 1;
      $('#resultIcon').textContent = last ? '🏆' : '⭐';
      $('#resultTitle').textContent = last ? t('gameWon') : t('victory');
      // save the run on the scoreboard (best 10 on this device)
      const entry = { name: save.look.name || '', level: game.li, diff: game.diffName, score: game.score, date: Date.now() };
      if (!game.skipped) save.scores = (save.scores || []).concat([entry]).sort((a, b) => b.score - a.score).slice(0, 10);
      const isHigh = !game.skipped && save.scores[0] === entry && game.score > 0;
      store();
      $('#resultText').textContent = (last ? t('gameWonText') : t('levelComplete', { boss: L(game.level.boss.name) })) +
        '  ★ ' + t('yourScore', { n: game.score }) + '  💎 +' + game.gems + (isHigh ? '  ' + t('newHigh') : '');
      $('#resultMain').textContent = last ? t('mainMenu') : t('nextLevel');
      resultAction = last ? toMenu : () => startLevel(game.li + 1);
      $('#resultMenu').classList.toggle('hidden', last);
      show('result');
    },
    playerDown() { show('down'); },
    puzzle(qs, done, title) { runPuzzle(qs, done, title); },
  };

  // ---------------- minimap ----------------
  const mm = $('#minimap'), mctx = mm.getContext('2d');
  function drawMinimap(game) {
    const W = mm.width, H = mm.height, sc = 0.95, map = game.map, p = game.player.obj, pp = p.position;
    mctx.save();
    mctx.clearRect(0, 0, W, H);
    mctx.beginPath(); mctx.arc(W / 2, H / 2, W / 2 - 2, 0, Math.PI * 2); mctx.clip();
    mctx.fillStyle = 'rgba(15,10,40,0.72)'; mctx.fillRect(0, 0, W, H);
    mctx.translate(W / 2, H / 2);
    mctx.rotate(p.rotation.y + Math.PI);
    mctx.scale(sc, sc);
    mctx.translate(-pp.x, -pp.z);
    mctx.fillStyle = 'rgba(255,240,200,0.32)'; mctx.strokeStyle = 'rgba(255,240,200,0.32)'; mctx.lineCap = 'round';
    for (const s of map.shapes) {
      if (s.t === 'c') { mctx.beginPath(); mctx.arc(s.x, s.z, s.r, 0, Math.PI * 2); mctx.fill(); }
      else { mctx.lineWidth = s.w; mctx.beginPath(); mctx.moveTo(s.ax, s.az); mctx.lineTo(s.bx, s.bz); mctx.stroke(); }
    }
    const dot = (x, z, r, col) => { mctx.fillStyle = col; mctx.beginPath(); mctx.arc(x, z, r, 0, Math.PI * 2); mctx.fill(); };
    mctx.lineWidth = 1.6;
    for (const g of map.gates) if (!g.open) { mctx.strokeStyle = '#b07dff'; mctx.beginPath(); mctx.moveTo(g.ax, g.az); mctx.lineTo(g.bx, g.bz); mctx.stroke(); }
    for (const c of map.chests) if (!c.opened) dot(c.x, c.z, 1.6, '#ffd24d');
    for (const po of map.potions) if (!po.taken) dot(po.x, po.z, 1.1, '#ff6b8a');
    for (const o of map.objectives) if (o.kind === 'shrine' && !o.done) dot(o.x, o.z, 2, GW.SPELLS[o.spell].color);
    for (const e of game.enemies) if (e.alive) dot(e.obj.position.x, e.obj.position.z, e.isBoss ? 2.4 : 1, '#ff4d4d');
    const ob = game.objective;
    if (ob) { mctx.strokeStyle = '#ffffff'; mctx.lineWidth = 1; mctx.beginPath(); mctx.arc(ob.x, ob.z, 3.2 + Math.sin(performance.now() / 200) * 0.6, 0, Math.PI * 2); mctx.stroke(); }
    mctx.restore();
    // the wizard: an arrow pointing up (forward)
    mctx.fillStyle = '#ffe27a'; mctx.strokeStyle = '#1b1440'; mctx.lineWidth = 1.5;
    mctx.beginPath(); mctx.moveTo(W / 2, H / 2 - 7); mctx.lineTo(W / 2 + 5, H / 2 + 5); mctx.lineTo(W / 2, H / 2 + 2); mctx.lineTo(W / 2 - 5, H / 2 + 5); mctx.closePath();
    mctx.fill(); mctx.stroke();
  }

  const game = new GW.Game(world, ui);
  GW.game = game;

  // ---------------- drawing ----------------
  // a drawing is "finished" if nothing more could be added to it: a closed triangle or
  // quadrilateral, or two lines that are parallel or cross. Those are cast right away.
  const finished = strokes => {
    const r = GW.Geometry.recognize(strokes, game.diffName || save.diff);
    if (!r.ok || !r.shape) return false;
    if (r.shape.kind === 'poly' && r.shape.closed) return true;
    return strokes.length === 2 && (r.primary === 'lines_parallel' || r.primary === 'lines_perpendicular');
  };
  const pad = new GW.DrawPad($('#draw'), {
    pauseMs: 600, quick: finished,
    onStart: () => { world.drawing = true; GW.audio.unlock(); },
    onDone: strokes => { world.drawing = false; if (strokes) game.onDrawing(strokes, pad); },
  });
  GW.pad = pad;

  let cardSpell = null, cardClose = null, resultAction = null, bookBack = 'menu', mustDraw = false, practiceFails = 0;
  const practice = new GW.DrawPad($('#practicePad'), {
    pauseMs: 600, lineWidth: 5, quick: finished,
    onDone: strokes => {
      if (!strokes || !cardSpell) return;
      const s = GW.SPELLS[cardSpell];
      const res = GW.Geometry.recognize(strokes, game.diffName || save.diff);
      const msg = $('#practiceMsg');
      if (res.tags && res.tags.has(s.tag)) {
        msg.textContent = '✔ ' + t('youDrew', { shape: game.describe(res) }) + (res.lookTags && !res.lookTags.has(s.tag) ? ' · ' + t('closeEnough', { shape: t(s.tag) }) : '');
        msg.className = 'good';
        practice.showResult(res, strokes, s.color, 2);
        GW.audio.cast(cardSpell);
        if (mustDraw) {
          mustDraw = false;
          msg.textContent = t('learned') + ' ' + msg.textContent;
          $('#cardBtn').disabled = false;
          $('#cardBtn').textContent = t('letsGo');
          $('#cardBtn').classList.remove('pop'); void $('#cardBtn').offsetWidth; $('#cardBtn').classList.add('pop');
          $('#practiceGhost').classList.remove('show');
        }
      } else {
        const what = (res.primary === 'tooSmall' || res.primary === 'notRecognized') ? t(res.primary) : t('youDrew', { shape: game.describe(res) });
        msg.textContent = what + ' · ' + t('needsShape', { spell: L(s.name), shape: t(s.tag) });
        msg.className = 'bad';
        practice.showResult(res, strokes, '#ff8a8a', 2);
        GW.audio.fail();
        // after two misses, show a faint shape to trace over
        if (mustDraw && ++practiceFails >= 2) { $('#practiceGhost').classList.add('show'); msg.textContent += ' ' + t('traceHint'); }
      }
    },
  });

  // ---------------- puzzle screen ----------------
  let pz = null;
  const pzPad = new GW.DrawPad($('#pzPad'), {
    pauseMs: 600, lineWidth: 5, quick: finished,
    onDone: strokes => {
      if (!strokes || !pz || pz.answered) return;
      const q = pz.qs[pz.i];
      const res = GW.Geometry.recognize(strokes, game.diffName);
      const ok = !!(res.tags && res.tags.has(q.tag));
      pzPad.showResult(res, strokes, ok ? '#7dff9a' : '#ff8a8a', 99);
      let drew = (res.primary === 'tooSmall' || res.primary === 'notRecognized') ? t(res.primary) : t('youDrew', { shape: game.describe(res) });
      if (ok && res.lookTags && !res.lookTags.has(q.tag)) drew += ' · ' + t('closeEnough', { shape: t(q.tag) });
      answer(ok, drew);
    },
  });
  GW._pz = () => pz; GW.pzPad = pzPad; GW.practicePad = practice; // used by the automated test
  function runPuzzle(qs, done, title) {
    pz = { qs, i: 0, solved: 0, done, answered: false };
    $('#puzzleScr .pzHead .cardTag').textContent = title || t('puzzleTitle');
    $('#puzzleScr').classList.toggle('chest', !!title);
    show('puzzleScr');
    showQuestion();
  }
  function dots() { $('#pzDots').innerHTML = pz.qs.map((_, k) => `<span class="${k < pz.solved ? 'on' : ''}"></span>`).join(''); }
  function showQuestion() {
    const q = pz.qs[pz.i];
    pz.answered = false; pz.picked = new Set();
    $('#pzProgress').textContent = t('pzProgress', { n: pz.solved + 1, total: pz.qs.length });
    dots();
    $('#pzText').textContent = q.text;
    $('#pzFig').innerHTML = q.fig || '';
    $('#pzFeedback').innerHTML = ''; $('#pzFeedback').className = '';
    const opts = $('#pzOptions');
    opts.innerHTML = '';
    opts.className = q.options && q.options[0] && q.options[0].text ? 'textopts' : 'figopts';
    $('#pzDrawWrap').classList.toggle('hidden', q.type !== 'draw');
    $('#pzCheck').classList.toggle('hidden', q.type !== 'multi');
    $('#pzNext').classList.add('hidden');
    if (q.type === 'draw') {
      pzPad.cancel(); pzPad.clearResult();
      requestAnimationFrame(() => pzPad.resize());
    } else {
      q.options.forEach((o, k) => {
        const b = document.createElement('button');
        b.className = 'pzOpt';
        b.innerHTML = o.html;
        b.addEventListener('click', () => {
          if (pz.answered) return;
          GW.audio.unlock();
          if (q.type === 'multi') { b.classList.toggle('picked'); if (pz.picked.has(k)) pz.picked.delete(k); else pz.picked.add(k); return; }
          b.classList.add(o.ok ? 'right' : 'wrongPick');
          if (!o.ok) markCorrect();
          answer(o.ok);
        });
        opts.appendChild(b);
      });
    }
  }
  function markCorrect() {
    const q = pz.qs[pz.i];
    $$('#pzOptions .pzOpt').forEach((b, k) => { if (q.options[k].ok) b.classList.add('right'); });
  }
  $('#pzCheck').addEventListener('click', () => {
    if (!pz || pz.answered) return;
    const q = pz.qs[pz.i];
    const ok = q.options.every((o, k) => o.ok === pz.picked.has(k));
    $$('#pzOptions .pzOpt').forEach((b, k) => { if (pz.picked.has(k) && !q.options[k].ok) b.classList.add('wrongPick'); });
    markCorrect();
    answer(ok);
  });
  function answer(ok, extra) {
    const q = pz.qs[pz.i];
    pz.answered = true;
    $('#pzCheck').classList.add('hidden');
    const fb = $('#pzFeedback');
    if (ok) {
      pz.solved++;
      GW.audio.learn();
      fb.className = 'good';
      fb.innerHTML = `<b>✔ ${escapeHtml(t('correct'))}</b> ${escapeHtml(extra || '')}`;
      dots();
      if (pz.solved >= pz.qs.length) $('#pzNext').textContent = t('gateOpen');
      else { pz.i++; $('#pzNext').textContent = t('next'); }
    } else {
      GW.audio.fail();
      fb.className = 'bad';
      fb.innerHTML = `<b>✘ ${escapeHtml(t('wrong'))}</b> ${escapeHtml(extra ? extra + ' · ' : '')}${escapeHtml(q.explain)}`;
      // swap in a fresh question about the same shape
      const focus = q.focusTag || q.tag;
      const fresh = GW.makePuzzles([focus], game.diffName, 1)[0];
      fresh.focusTag = focus;
      pz.qs[pz.i] = fresh;
      $('#pzNext').textContent = t('tryAnother');
    }
    $('#pzNext').classList.remove('hidden');
  }
  $('#pzNext').addEventListener('click', () => {
    if (!pz) return;
    if (pz.solved >= pz.qs.length) { const d = pz.done; pz = null; show(null); d(true); return; }
    showQuestion();
  });
  $('#pzLeave').addEventListener('click', () => { if (!pz) return; const d = pz.done; pz = null; show(null); d(false); });
  $('#pzClear').addEventListener('click', () => { pzPad.cancel(); pzPad.clearResult(); });

  // ---------------- character creator ----------------
  const LOOK_ROWS = [['body', 'lookBody'], ['outfit', 'lookOutfit'], ['robe', 'lookRobe'], ['hat', 'lookHat'], ['hatColor', 'lookHatColor'], ['skin', 'lookSkin'], ['hair', 'lookHair'],
    ['beard', 'lookBeard'], ['gem', 'lookGem'], ['gemColor', 'lookGemColor'], ['cape', 'lookCape']];
  let preview = null;
  function rebuildPreview() {
    if (preview) world.remove(preview);
    preview = GW.buildWizard(save.look);
    const s = world.map.start;
    preview.position.set(s.x, 0, s.z);
    world.scene.add(preview);
    world.previewObj = preview;
  }
  function renderWizard() {
    $('#wizName').value = save.look.name || '';
    $('#wizGems').textContent = t('gemsTotal', { n: save.gems || 0 });
    const box = $('#wizOptions');
    box.innerHTML = '';
    const kind = GW.LOOKS.body[save.look.body || 0].id, outfit = GW.LOOKS.outfit[save.look.outfit || 0].id;
    // rows that do not apply are hidden: an outfit brings its own colors, a skeleton has no skin or hair
    const hidden = new Set([
      ...(outfit !== 'classic' ? ['robe', 'hatColor'] : []),
      ...(kind === 'skeleton' ? ['skin', 'hair', 'beard'] : []),
      ...(kind === 'female' ? ['beard'] : []),
    ]);
    for (const [key, label] of LOOK_ROWS) {
      if (hidden.has(key)) continue;
      const row = document.createElement('div');
      row.className = 'lookRow';
      row.innerHTML = `<div class="lookLbl">${escapeHtml(t(key === 'hair' && kind === 'female' ? 'lookHairOnly' : label))}</div>`;
      const opts = document.createElement('div');
      opts.className = 'lookOpts';
      GW.LOOKS[key].forEach((o, i) => {
        const b = document.createElement('button');
        const locked = o.cost && (save.gems || 0) < o.cost;
        b.className = (o.c !== undefined ? 'swatch-btn' : 'pill small') + (save.look[key] === i ? ' on' : '') + (locked ? ' locked' : '');
        if (o.c !== undefined) b.style.background = '#' + o.c.toString(16).padStart(6, '0');
        else b.textContent = t(key + '_' + o.id);
        if (locked) { b.title = t('needGems', { n: o.cost }); b.innerHTML += `<small>🔒${o.cost}</small>`; }
        b.addEventListener('click', () => {
          if (locked) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); GW.audio.fail(); return; }
          save.look[key] = i; store(); renderWizard(); rebuildPreview(); GW.audio.tone(700 + i * 60, 0.08);
        });
        opts.appendChild(b);
      });
      row.appendChild(opts);
      box.appendChild(row);
    }
  }
  $('#wizName').addEventListener('input', e => { save.look.name = e.target.value.slice(0, 14); store(); });
  $('#wizBtn').addEventListener('click', () => { GW.audio.unlock(); renderWizard(); rebuildPreview(); world.mode = 'preview'; show('wizard'); });
  $('#wizDone').addEventListener('click', () => { if (preview) world.remove(preview); preview = null; world.previewObj = null; world.mode = 'menu'; renderMenu(); show('menu'); });

  // ---------------- menus ----------------
  function renderMenu() {
    $$('[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === save.lang));
    $$('[data-diff]').forEach(b => b.classList.toggle('on', b.dataset.diff === save.diff));
    $$('[data-cam]').forEach(b => b.classList.toggle('on', b.dataset.cam === save.cam));
    $('#diffDesc').textContent = t('diff_' + save.diff);
    $('#soundBtn').textContent = (save.sound ? '🔊 ' : '🔇 ') + t('sound');
    $('#menuGems').textContent = '💎 ' + (save.gems || 0) + (save.look.name ? ' · 🧙 ' + save.look.name : '');
    const list = $('#levelList');
    list.innerHTML = '';
    const icons = ['angle_acute', 'lines_parallel', 'tri_equilateral', 'quad_square', 'tri_obtuse', 'quad_kite'];
    GW.LEVELS.forEach((lv, i) => {
      const locked = i >= save.unlocked && !debug;
      const b = document.createElement('button');
      b.className = 'level ' + lv.theme + (locked ? ' locked' : '');
      b.disabled = locked;
      b.innerHTML = `${GW.shapeIcon(icons[i])}<span class="ln">${t('level', { n: i + 1 })}</span><b>${L(lv.name)}</b><small>${locked ? '🔒 ' + t('locked') : t(lv.sub)}</small>`;
      b.addEventListener('click', () => startLevel(i));
      list.appendChild(b);
    });
  }
  function renderBook() {
    const g = $('#bookGrid');
    g.innerHTML = '';
    const reached = save.finished ? GW.LEVELS.length : save.unlocked;
    for (const id of GW.SPELL_ORDER) {
      const s = GW.SPELLS[id], lv = GW.spellLevel(id);
      const open = lv < reached;
      const b = document.createElement('button');
      b.className = 'bookItem' + (open ? '' : ' locked');
      b.style.setProperty('--c', s.color);
      b.innerHTML = open
        ? `${GW.shapeIcon(s.tag)}<b>${s.emoji} ${L(s.name)}</b><small>${shapeName(s.tag)}</small>`
        : `<div class="q">?</div><b>???</b><small>${t('learnedAt', { n: lv + 1 })}</small>`;
      if (open) b.addEventListener('click', () => ui.spellCard(id, false, () => show('book')));
      g.appendChild(b);
    }
  }
  function startLevel(i) {
    GW.audio.unlock();
    for (const b of $$('#bars > *')) b.remove();
    game.start(i, save.diff, save.look, save.cam);
  }
  function toMenu() {
    game.quit();
    $('#hud').classList.add('hidden');
    document.body.classList.remove('playing');
    for (const b of $$('#bars > *')) b.remove();
    menuScene();
    renderMenu();
    show('menu');
  }
  // ---------- debug mode: open with ?debug in the URL, or tap the logo 5 times ----------
  let debug = !!save.debug || /[?&#]debug(=1|=true)?(&|#|$)/i.test(location.search + location.hash);
  function setDebug(on, say) {
    debug = on; save.debug = on; store();
    document.body.classList.toggle('debug', on);
    renderMenu();
    if (say) { const m = $('#debugBadge'); m.textContent = t(on ? 'dbgOn' : 'dbgOff'); m.classList.add('flash');
      setTimeout(() => { m.textContent = '🐞 DEBUG'; m.classList.remove('flash'); }, 2500); }
  }
  function skipLevel() {
    if (!debug || !game.player || !['play', 'paused'].includes(game.state)) return;
    show(null);
    game.skipped = true;
    game.state = 'won';
    game.ui.levelWon(game);
  }
  let logoTaps = [];
  $('#menu .logo').addEventListener('click', () => {
    const now = Date.now();
    logoTaps = logoTaps.filter(x => now - x < 2000).concat(now);
    if (logoTaps.length >= 5) { logoTaps = []; setDebug(!debug, true); }
  });
  $('#skipBtn').addEventListener('click', skipLevel);

  function pauseGame() {
    if (game.state !== 'play') return;
    game.state = 'paused';
    pad.cancel(); world.drawing = false; GW.Input.reset();
    show('pause');
  }
  function toggleCam() {
    save.cam = save.cam === 'first' ? 'third' : 'first'; store();
    if (game.player) game.setCamMode(save.cam);
    renderMenu();
  }

  $$('[data-lang]').forEach(b => b.addEventListener('click', () => {
    save.lang = b.dataset.lang; save.langChosen = true; store(); setLang(save.lang); renderMenu();
  }));
  $$('[data-diff]').forEach(b => b.addEventListener('click', () => { save.diff = b.dataset.diff; store(); renderMenu(); }));
  $$('[data-cam]').forEach(b => b.addEventListener('click', () => { save.cam = b.dataset.cam; store(); renderMenu(); }));
  $('#soundBtn').addEventListener('click', () => { save.sound = !save.sound; GW.audio.on = save.sound; store(); renderMenu(); GW.audio.unlock(); GW.audio.tone(880, 0.12); });
  $('#howBtn').addEventListener('click', () => show('how'));
  function renderScores() {
    const list = save.scores || [], tb = $('#scoreTable');
    if (!list.length) { tb.innerHTML = `<tr><td class="empty">${escapeHtml(t('noScores'))}</td></tr>`; return; }
    tb.innerHTML = `<tr><th>#</th><th>${escapeHtml(t('colPlayer'))}</th><th>${escapeHtml(t('colLevel'))}</th><th>${escapeHtml(t('colDiff'))}</th><th>${escapeHtml(t('colScore'))}</th></tr>` +
      list.map((e, i) => `<tr${i === 0 ? ' class="top"' : ''}><td>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td><td>${escapeHtml(e.name || t('anonWizard'))}</td>` +
        `<td>${e.level + 1} · ${escapeHtml(L(GW.LEVELS[e.level].name))}</td><td>${escapeHtml(t(e.diff))}</td><td><b>${e.score}</b></td></tr>`).join('');
  }
  $('#scoresBtn').addEventListener('click', () => { renderScores(); show('scores'); });
  $('#bookBtn').addEventListener('click', () => { bookBack = 'menu'; renderBook(); show('book'); });
  $$('[data-back]').forEach(b => b.addEventListener('click', () => show(b.closest('#book') ? bookBack : 'menu')));
  $('#cardBtn').addEventListener('click', () => { if ($('#cardBtn').disabled) return; const f = cardClose; cardClose = null; cardSpell = null; show(null); f && f(); });
  $('#pauseBtn').addEventListener('click', e => { e.stopPropagation(); pauseGame(); });
  $('#camBtn').addEventListener('click', e => { e.stopPropagation(); toggleCam(); });
  $('#resumeBtn').addEventListener('click', () => { show(null); game.state = 'play'; });
  $('#pauseBook').addEventListener('click', () => { bookBack = 'pause'; renderBook(); show('book'); });
  $('#restartBtn').addEventListener('click', () => startLevel(game.li));
  $('#menuBtn').addEventListener('click', toMenu);
  $('#resultMain').addEventListener('click', () => resultAction && resultAction());
  $('#resultMenu').addEventListener('click', toMenu);
  $('#downBtn').addEventListener('click', () => { show(null); game.respawn(); });
  GW.Input.init(e => {
    if (e.key === 'Escape') {
      if (game.state === 'play') pauseGame();
      else if (game.state === 'paused' && !$('#pause').classList.contains('hidden')) { show(null); game.state = 'play'; }
    }
    if (e.code === 'KeyV' && game.state === 'play') toggleCam();
    if (e.code === 'KeyN' && debug) skipLevel();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });

  setLang(save.lang);
  setDebug(debug);
  renderMenu();
  show('menu');

  // ---------------- main loop ----------------
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const playing = game.state === 'play';
    pad.enabled = playing;
    if (!playing && (pad.busy || world.drawing)) { pad.cancel(); world.drawing = false; }
    game.update(dt);
    if (preview) { preview.rotation.y = world.map.start.yaw + Math.sin(now / 1600) * 0.7; preview.userData.anim(now / 1000, 0); }
    const frozen = ['paused', 'card', 'puzzle'].includes(game.state);
    world.update(frozen ? 0 : dt);
    if (game.player && game.state !== 'menu') ui.updateBars(game);
  }
  requestAnimationFrame(loop);
})();
