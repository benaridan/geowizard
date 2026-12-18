/* GeoWizard – the drawing pad (mouse + touch). Collects strokes, waits for a
 * short pause, then hands them to `onDone`. Can also show the "cleaned up"
 * shape it recognized, with angle measures and equal-side marks. */
(function (root) {
  'use strict';
  const GW = root.GW = root.GW || {};

  class DrawPad {
    constructor(canvas, opts = {}) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.strokes = [];
      this.cur = null;
      this.enabled = true;
      this.pauseMs = opts.pauseMs || 900;
      this.onDone = opts.onDone || (() => {});
      this.onStart = opts.onStart || (() => {});
      // quick(strokes) -> true when the drawing is clearly finished, so it can be cast right away
      this.quick = opts.quick || null;
      this.quickMs = 180;
      this.ink = opts.ink || '#ffe27a';
      this.lineWidth = opts.lineWidth || 6;
      this.result = null;
      this.timer = null;
      this.resize();
      root.addEventListener('resize', () => this.resize());
      canvas.addEventListener('pointerdown', e => this._down(e));
      canvas.addEventListener('pointermove', e => this._move(e));
      canvas.addEventListener('pointerup', e => this._up(e));
      canvas.addEventListener('pointercancel', e => this._up(e));
      canvas.addEventListener('contextmenu', e => e.preventDefault());
      // stop iOS from scrolling / zooming while drawing
      canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
      canvas.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
      this._loop = this._loop.bind(this);
      requestAnimationFrame(this._loop);
    }
    resize() {
      const r = this.c.getBoundingClientRect();
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      this.w = r.width; this.h = r.height;
      this.c.width = Math.max(1, Math.round(r.width * dpr));
      this.c.height = Math.max(1, Math.round(r.height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    _pt(e) {
      const r = this.c.getBoundingClientRect();
      if (Math.abs(r.width - this.w) > 1 || Math.abs(r.height - this.h) > 1) this.resize();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    get busy() { return !!this.cur || this.strokes.length > 0; }
    _down(e) {
      if (!this.enabled) return;
      e.preventDefault();
      try { this.c.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      clearTimeout(this.timer);
      if (!this.strokes.length) this.onStart();
      this.result = null;
      this.cur = [this._pt(e)];
      this.pointerId = e.pointerId;
    }
    _move(e) {
      if (!this.cur || e.pointerId !== this.pointerId) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (evs.length ? evs : [e])) {
        const p = this._pt(ev), q = this.cur[this.cur.length - 1];
        if (Math.hypot(p.x - q.x, p.y - q.y) >= 2) this.cur.push(p);
      }
    }
    _up(e) {
      if (!this.cur || e.pointerId !== this.pointerId) return;
      if (this.cur.length > 1) this.strokes.push(this.cur);
      this.cur = null;
      clearTimeout(this.timer);
      if (!this.strokes.length) { this.onDone(null); return; }
      let wait = this.pauseMs;
      try { if (this.quick && this.quick(this.strokes)) wait = Math.min(wait, this.quickMs); } catch (_) { /* keep the normal wait */ }
      this.timer = setTimeout(() => this.finish(), wait);
    }
    finish() {
      clearTimeout(this.timer);
      const s = this.strokes;
      this.strokes = []; this.cur = null;
      if (s.length) this.onDone(s);
    }
    cancel() { clearTimeout(this.timer); this.strokes = []; this.cur = null; }
    clearResult() { this.result = null; }

    /** show the recognised shape. color: css color */
    showResult(res, strokes, color, hold = 1.4) {
      this.result = { res, strokes, color, t0: performance.now(), hold };
    }

    _loop() {
      requestAnimationFrame(this._loop);
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      if (this.result) {
        const age = (performance.now() - this.result.t0) / 1000;
        const a = age < this.result.hold ? 1 : Math.max(0, 1 - (age - this.result.hold) / 0.5);
        if (a <= 0) this.result = null;
        else { ctx.globalAlpha = a; this._drawResult(this.result); ctx.globalAlpha = 1; }
      }
      const all = this.cur ? this.strokes.concat([this.cur]) : this.strokes;
      if (all.length) {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.shadowColor = this.ink; ctx.shadowBlur = 14;
        ctx.strokeStyle = this.ink; ctx.lineWidth = this.lineWidth;
        for (const s of all) this._path(s);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fffbe8'; ctx.lineWidth = this.lineWidth * 0.35;
        for (const s of all) this._path(s);
      }
    }
    _path(s) {
      const ctx = this.ctx;
      ctx.beginPath(); ctx.moveTo(s[0].x, s[0].y);
      for (let i = 1; i < s.length; i++) ctx.lineTo(s[i].x, s[i].y);
      ctx.stroke();
    }

    _drawResult({ res, strokes, color }) {
      const ctx = this.ctx, sh = res && res.shape;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (!sh || sh.kind === 'raw') {
        ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.setLineDash([8, 8]);
        for (const s of strokes || []) this._path(s);
        ctx.setLineDash([]);
        return;
      }
      ctx.shadowColor = color; ctx.shadowBlur = 16;
      ctx.strokeStyle = color; ctx.lineWidth = 5;
      const mk = () => { ctx.shadowBlur = 0; ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; };
      if (sh.kind === 'poly') {
        const p = sh.pts, n = p.length;
        ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);
        for (let i = 1; i < n; i++) ctx.lineTo(p[i].x, p[i].y);
        ctx.closePath(); ctx.stroke();
        mk();
        const cx = p.reduce((s, q) => s + q.x, 0) / n, cy = p.reduce((s, q) => s + q.y, 0) / n;
        for (let i = 0; i < n; i++) {
          const a = p[i], b = p[(i + 1) % n], prev = p[(i - 1 + n) % n];
          if (sh.ticks && sh.ticks[i]) this._ticks(a, b, sh.ticks[i]);
          if (sh.arrows && sh.arrows[i]) this._arrows(i < 2 ? a : b, i < 2 ? b : a, sh.arrows[i]);
          if (sh.rightAt && sh.rightAt[i]) this._rightMark(a, prev, b);
          if (sh.angles) this._label(a, cx, cy, sh.angles[i] + '°');
        }
      } else if (sh.kind === 'polyline') {
        const p = sh.pts;
        ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);
        for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y);
        ctx.stroke();
        mk();
        if (p.length === 3 && sh.vertexAngle) {
          const v = p[1];
          if (sh.right) this._rightMark(v, p[0], p[2], 18);
          else this._arc(v, p[0], p[2], 26);
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(v.x, v.y, 5, 0, Math.PI * 2); ctx.fill();
          // put the label on the inside of the angle
          const u1 = this._unit(v, p[0]), u2 = this._unit(v, p[2]);
          let bx = u1.x + u2.x, by = u1.y + u2.y; const bl = Math.hypot(bx, by);
          if (bl < 0.1) { bx = u1.y; by = -u1.x; } else { bx /= bl; by /= bl; }
          if (sh.straight) { bx = 0; by = -1; }
          this._text(sh.vertexAngle + '°', v.x + bx * 48, v.y + by * 48);
        }
      } else if (sh.kind === 'segments') {
        for (const [a, b] of sh.segs) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        mk();
        if (sh.arrows) {
          // orient both arrows the same way
          const [a0, a1] = sh.segs[0];
          for (const [a, b] of sh.segs) {
            const same = (a1.x - a0.x) * (b.x - a.x) + (a1.y - a0.y) * (b.y - a.y) >= 0;
            this._arrows(same ? a : b, same ? b : a, 1);
          }
        }
        if (sh.cross && sh.right) {
          const [a] = sh.segs[0], [c] = sh.segs[1];
          const A = Math.hypot(a.x - sh.cross.x, a.y - sh.cross.y) > 5 ? a : sh.segs[0][1];
          const C = Math.hypot(c.x - sh.cross.x, c.y - sh.cross.y) > 5 ? c : sh.segs[1][1];
          this._rightMark(sh.cross, A, C, 18);
        }
      }
      ctx.shadowBlur = 0;
    }
    _unit(a, b) { const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (b.x - a.x) / l, y: (b.y - a.y) / l }; }
    _ticks(a, b, count) {
      const ctx = this.ctx, u = this._unit(a, b), n = { x: -u.y * 9, y: u.x * 9 };
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      for (let i = 0; i < count; i++) {
        const o = (i - (count - 1) / 2) * 7, cx = mx + u.x * o, cy = my + u.y * o;
        ctx.beginPath(); ctx.moveTo(cx - n.x, cy - n.y); ctx.lineTo(cx + n.x, cy + n.y); ctx.stroke();
      }
    }
    _arrows(a, b, count) {
      const ctx = this.ctx, u = this._unit(a, b), n = { x: -u.y * 8, y: u.x * 8 };
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      for (let i = 0; i < count; i++) {
        const o = i * 8 - (count - 1) * 4, cx = mx + u.x * o, cy = my + u.y * o;
        ctx.beginPath();
        ctx.moveTo(cx - u.x * 9 + n.x, cy - u.y * 9 + n.y); ctx.lineTo(cx, cy); ctx.lineTo(cx - u.x * 9 - n.x, cy - u.y * 9 - n.y);
        ctx.stroke();
      }
    }
    _rightMark(v, a, b, size = 16) {
      const ctx = this.ctx, ua = this._unit(v, a), ub = this._unit(v, b);
      ctx.beginPath();
      ctx.moveTo(v.x + ua.x * size, v.y + ua.y * size);
      ctx.lineTo(v.x + (ua.x + ub.x) * size, v.y + (ua.y + ub.y) * size);
      ctx.lineTo(v.x + ub.x * size, v.y + ub.y * size);
      ctx.stroke();
    }
    _arc(v, a, b, r) {
      const ctx = this.ctx;
      const a1 = Math.atan2(a.y - v.y, a.x - v.x); let d = Math.atan2(b.y - v.y, b.x - v.x) - a1;
      while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      ctx.beginPath(); ctx.arc(v.x, v.y, r, a1, a1 + d, d < 0); ctx.stroke();
    }
    _label(v, cx, cy, text) {
      const dx = cx - v.x, dy = cy - v.y, l = Math.hypot(dx, dy) || 1;
      const off = Math.min(40, l * 0.45);
      this._text(text, v.x + dx / l * off, v.y + dy / l * off);
    }
    _text(text, x, y) {
      const ctx = this.ctx;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,10,40,0.85)';
      ctx.strokeText(text, x, y);
      ctx.fillStyle = '#ffffff'; ctx.fillText(text, x, y);
      ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff';
    }
  }

  GW.DrawPad = DrawPad;
})(window);
