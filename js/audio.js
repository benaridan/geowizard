/* GeoWizard – tiny synthesized sound effects (no audio files needed). */
(function (root) {
  'use strict';
  const GW = root.GW = root.GW || {};
  let ctx = null, master = null;
  const A = {
    on: true,
    unlock() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
    },
    tone(freq, dur = 0.15, type = 'sine', vol = 0.5, slide = null, delay = 0) {
      if (!ctx || !A.on) return;
      const t = ctx.currentTime + delay;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
    },
    noise(dur = 0.3, vol = 0.4, freq = 800, delay = 0) {
      if (!ctx || !A.on) return;
      const t = ctx.currentTime + delay;
      const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource(); s.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(master); s.start(t);
    },
    cast(id) {
      switch (id) {
        case 'dagger': [0, 0.08, 0.16].forEach(d => A.tone(1400, 0.12, 'triangle', 0.25, 600, d)); break;
        case 'corner': case 'mirror': A.tone(520, 0.4, 'sine', 0.4, 880); A.tone(780, 0.4, 'sine', 0.25, 1300, 0.05); break;
        case 'wind': A.noise(0.6, 0.5, 1800); break;
        case 'wave': A.noise(0.9, 0.6, 700); A.tone(220, 0.7, 'sine', 0.25, 110); break;
        case 'thorns': [0, 0.1, 0.2].forEach(d => A.tone(1100, 0.1, 'square', 0.18, 500, d)); break;
        case 'crossfire': A.tone(700, 0.3, 'sawtooth', 0.2, 1400); A.tone(1400, 0.3, 'sawtooth', 0.2, 700, 0.05); break;
        case 'kite': A.noise(0.5, 0.7, 2500); A.tone(120, 0.5, 'square', 0.3, 50, 0.1); break;
        case 'quake': case 'volcano': case 'rockslide': A.noise(0.8, 0.7, 300); A.tone(80, 0.6, 'sawtooth', 0.3, 40); break;
        case 'rails': A.noise(0.25, 0.6, 4000); A.tone(200, 0.3, 'square', 0.2, 60); break;
        case 'heal': [523, 659, 784, 1047].forEach((f, i) => A.tone(f, 0.25, 'sine', 0.3, null, i * 0.07)); break;
        case 'fireball': A.noise(0.5, 0.5, 900); A.tone(300, 0.4, 'sawtooth', 0.2, 90); break;
        case 'spear': case 'diamond': A.tone(900, 0.3, 'triangle', 0.35, 1800); break;
        case 'shards': for (let i = 0; i < 6; i++) A.tone(1200 + Math.random() * 900, 0.08, 'square', 0.12, null, i * 0.06); break;
        case 'icecube': A.tone(1800, 0.5, 'sine', 0.3, 2600); A.tone(2400, 0.4, 'triangle', 0.15, null, 0.1); break;
        case 'door': A.tone(160, 0.8, 'sine', 0.4, 700); break;
        default: A.tone(700, 0.2, 'triangle', 0.3, 1200);
      }
    },
    hit() { A.noise(0.12, 0.35, 1500); },
    hurt() { A.tone(180, 0.25, 'square', 0.25, 90); },
    fail() { A.tone(300, 0.18, 'triangle', 0.25, 200); A.tone(220, 0.25, 'triangle', 0.25, 150, 0.12); },
    learn() { [523, 659, 784, 1047, 1319].forEach((f, i) => A.tone(f, 0.3, 'triangle', 0.25, null, i * 0.09)); },
    win() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => A.tone(f, 0.3, 'triangle', 0.3, null, i * 0.13)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => A.tone(f, 0.4, 'triangle', 0.3, null, i * 0.18)); },
    boss() { A.tone(110, 1.2, 'sawtooth', 0.25, 70); A.noise(1, 0.3, 200); },
  };
  GW.audio = A;
})(window);
