// Infinite Library — Reading Room ambience: every sound is synthesised live with the Web Audio API (no audio files).
(function () {
  'use strict';
  const CHANNELS = [
    ['rain', 'Rain on glass'], ['wind', 'Gentle wind'], ['waves', 'Ocean waves'], ['fire', 'Fireplace'],
    ['storm', 'Snowstorm wind'], ['forest', 'Forest ambience'], ['insects', 'Night insects'], ['thunder', 'Thunder']
  ];
  const A = { ctx: null, master: null, ch: {}, auto: {}, mix: {}, vol: .7, muted: true, timers: [], started: false };

  function noiseBuffer(ctx, kind) {
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'pink') { b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * .1848) * .2; }
      else if (kind === 'brown') { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; }
      else d[i] = w * .5;
    }
    return buf;
  }
  function loop(buf) { const s = A.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = Math.random(); s.start(0, Math.random() * 3); return s; }
  function filt(type, f, q) { const b = A.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; }
  function lfo(rate, depth, target, offset) { const o = A.ctx.createOscillator(), g = A.ctx.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(target); if (offset != null) target.value = offset; o.start(); return o; }
  function chain(...nodes) { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; }
  function every(msMin, msMax, fn) { let alive = true; const tick = () => { if (!alive) return; try { fn(); } catch (_) {} void(setTimeout(tick, msMin + Math.random() * (msMax - msMin))); }; tick(); return () => alive = false; }

  function burst(dest, { dur = .05, f = 3000, type = 'highpass', gain = .3, buf = 'white', q = 1 }) {
    const c = A.ctx, s = c.createBufferSource(); s.buffer = A.buf[buf];
    const fl = filt(type, f, q), g = c.createGain(), t = c.currentTime;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    chain(s, fl, g, dest); s.start(t, Math.random() * 3, dur + .05);
  }
  function chirp(dest, f0, f1, dur, gain) {
    const c = A.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + dur * .2); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .02);
  }

  function build() {
    const c = A.ctx; A.buf = { white: noiseBuffer(c, 'white'), pink: noiseBuffer(c, 'pink'), brown: noiseBuffer(c, 'brown') };
    A.master = c.createGain(); A.master.gain.value = 0; A.master.connect(c.destination);
    const mk = name => { const g = c.createGain(); g.gain.value = 0; g.connect(A.master); A.ch[name] = g; return g; };
    // rain on glass: hiss + random droplet ticks
    const rain = mk('rain'); chain(loop(A.buf.pink), filt('highpass', 500), filt('lowpass', 7000), (() => { const g = c.createGain(); g.gain.value = .55; return g; })(), rain);
    every(18, 70, () => { if (rain.gain.value > .01) burst(rain, { dur: .03 + Math.random() * .05, f: 2500 + Math.random() * 4000, type: 'bandpass', q: 2, gain: .15 + Math.random() * .35 }); });
    // gentle wind
    const wind = mk('wind'); const wf = filt('bandpass', 380, .6), wg = c.createGain(); chain(loop(A.buf.pink), wf, wg, wind); lfo(.07, 160, wf.frequency, 380); lfo(.11, .35, wg.gain, .55);
    // ocean waves: brown noise swelling every ~8 s
    const waves = mk('waves'); const vf = filt('lowpass', 700), vg = c.createGain(); chain(loop(A.buf.brown), vf, vg, waves); lfo(.125, .5, vg.gain, .5); lfo(.125, 400, vf.frequency, 800);
    const foam = c.createGain(); chain(loop(A.buf.white), filt('highpass', 2500), foam, waves); lfo(.125, .06, foam.gain, .05);
    // fireplace: low roar + crackles
    const fire = mk('fire'); chain(loop(A.buf.brown), filt('lowpass', 300), (() => { const g = c.createGain(); g.gain.value = .6; return g; })(), fire);
    every(40, 420, () => { if (fire.gain.value > .01) burst(fire, { dur: .01 + Math.random() * .04, f: 1500 + Math.random() * 3000, type: 'highpass', gain: .2 + Math.random() * .6 }); });
    // snowstorm wind: strong gusts and a whistle
    const storm = mk('storm'); const sf = filt('bandpass', 650, .8), sg = c.createGain(); chain(loop(A.buf.pink), sf, sg, storm); lfo(.19, 300, sf.frequency, 650); lfo(.23, .45, sg.gain, .6);
    const wh = filt('bandpass', 1300, 12), whg = c.createGain(); whg.gain.value = .25; chain(loop(A.buf.white), wh, whg, storm); lfo(.05, 300, wh.frequency, 1300);
    // forest: soft air + birdsong
    const forest = mk('forest'); chain(loop(A.buf.pink), filt('bandpass', 900, .4), (() => { const g = c.createGain(); g.gain.value = .12; return g; })(), forest);
    every(500, 2600, () => { if (forest.gain.value < .01) return; const base = 2200 + Math.random() * 2200, n = 1 + Math.floor(Math.random() * 4); for (let k = 0; k < n; k++) void(setTimeout(() => chirp(forest, base * (1 + Math.random() * .2), base * (.7 + Math.random() * .6), .08 + Math.random() * .12, .12), k * 130)); });
    // night insects: cricket trains
    const insects = mk('insects');
    every(260, 900, () => { if (insects.gain.value < .01) return; const f = 4300 + Math.random() * 600; for (let k = 0; k < 3 + Math.floor(Math.random() * 3); k++) void(setTimeout(() => chirp(insects, f, f * .98, .035, .06), k * 55)); });
    // thunder, triggered by lightning
    mk('thunder');
  }

  function apply(fade) {
    if (!A.ctx) return; const t = A.ctx.currentTime, tc = fade ? 1.2 : .05;
    A.master.gain.setTargetAtTime(A.muted ? 0 : A.vol, t, .2);
    for (const [k] of CHANNELS) { if (!A.ch[k]) continue; const v = (A.auto[k] || 0) * (A.mix[k] ?? 1); A.ch[k].gain.setTargetAtTime(k === 'thunder' ? (A.mix.thunder ?? 1) : v, t, tc); }
  }

  window.RoomAudio = {
    CHANNELS,
    // must be called from a click: browsers only start audio after a user gesture
    async start() {
      if (!A.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; A.ctx = new AC(); build(); }
      if (A.ctx.state === 'suspended') await A.ctx.resume();
      A.started = true; apply(); return true;
    },
    setAuto(levels) { A.auto = levels || {}; apply(true); },
    setMix(mix) { A.mix = { ...A.mix, ...(mix || {}) }; apply(); },
    setVolume(v) { A.vol = v; apply(); },
    setMuted(m) { A.muted = m; apply(); },
    thunder(distance) {
      if (!A.ctx || A.muted || A.ctx.state !== 'running') return;
      const delay = Math.min(4, .4 + distance * 2.5);
      void(setTimeout(() => { const g = A.ch.thunder; burst(g, { dur: 3 + Math.random() * 2, f: 140, type: 'lowpass', buf: 'brown', gain: .9 }); burst(g, { dur: .6, f: 600, type: 'lowpass', buf: 'brown', gain: .5 }); }, delay * 1000));
    },
    get running() { return !!A.ctx && A.ctx.state === 'running'; },
    stop() { if (A.ctx) A.master.gain.setTargetAtTime(0, A.ctx.currentTime, .15); }
  };
})();
