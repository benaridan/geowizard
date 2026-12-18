/* GeoWizard – movement input: WASD / arrow keys, plus an on-screen joystick for touch screens.
 * W/S (or up/down) walk forward and back, A/D (or left/right) turn. */
(function (root) {
  'use strict';
  const GW = root.GW = root.GW || {};
  const keys = {};
  const joy = { x: 0, y: 0, id: null };

  const Input = {
    touch: false,
    get forward() {
      let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
      return Math.max(-1, Math.min(1, f));
    },
    get turn() {
      let r = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x;
      return Math.max(-1, Math.min(1, r));
    },
    reset() { for (const k in keys) keys[k] = false; joy.x = joy.y = 0; joy.id = null; Input._knob(0, 0); },
    init(onKey) {
      const isTyping = e => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
      root.addEventListener('keydown', e => {
        if (isTyping(e)) return;
        keys[e.code] = true;
        if (e.code.startsWith('Arrow')) e.preventDefault();
        onKey && onKey(e);
      });
      root.addEventListener('keyup', e => { keys[e.code] = false; });
      root.addEventListener('blur', () => Input.reset());

      Input.touch = ('ontouchstart' in root) || (root.matchMedia && root.matchMedia('(pointer: coarse)').matches);
      const base = document.getElementById('joy'), knob = document.getElementById('joyKnob');
      if (!base) return;
      document.body.classList.toggle('touch', Input.touch);
      Input._knob = (x, y) => { knob.style.transform = `translate(${x * 38}px, ${y * 38}px)`; };
      const upd = e => {
        const r = base.getBoundingClientRect();
        let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        const l = Math.hypot(x, y);
        if (l > 1) { x /= l; y /= l; }
        // a little dead zone so small wobbles don't turn the wizard
        joy.x = Math.abs(x) < 0.15 ? 0 : x; joy.y = Math.abs(y) < 0.15 ? 0 : y;
        Input._knob(x, y);
      };
      base.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); joy.id = e.pointerId; base.setPointerCapture(e.pointerId); upd(e); });
      base.addEventListener('pointermove', e => { if (e.pointerId === joy.id) upd(e); });
      const end = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; Input._knob(0, 0); } };
      base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);
      base.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    },
    _knob() {},
  };
  GW.Input = Input;
})(window);
