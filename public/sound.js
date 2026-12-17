// Infinite Library — one place for every sound: background music, room ambience and small effects.
// window.Sound: open() shows the panel; sfx(name) plays an effect; state holds the saved settings.
// Music: Chopin, recorded by Musopen (CC0 / public domain), files in /assets/music.
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TRACKS = [
    ['nocturne-op9-2', 'Nocturne in E-flat major, Op. 9 No. 2'],
    ['raindrop-op28-15', 'Prelude “Raindrop”, Op. 28 No. 15'],
    ['nocturne-op55-2', 'Nocturne in E-flat major, Op. 55 No. 2'],
    ['nocturne-c-sharp-minor', 'Nocturne in C-sharp minor (posth.)'],
    ['waltz-op69-1', 'Waltz in A-flat major, Op. 69 No. 1'],
    ['prelude-op28-13', 'Prelude in F-sharp major, Op. 28 No. 13'],
    ['nocturne-op32-1', 'Nocturne in B major, Op. 32 No. 1']
  ].map(([id, title]) => ({ id, title, artist: 'Frédéric Chopin', src: `/assets/music/${id}.mp3` }));
  const KEY = 'il_sound';
  const D = { master: .8, muted: false, music: { on: false, vol: .45, track: 0, shuffle: false }, amb: { on: false, vol: .7 }, fx: { on: true, vol: .6 } };
  let S; try { const j = JSON.parse(ILPrivacy.device.getItem(KEY) || '{}'); S = { ...D, ...j, music: { ...D.music, ...(j.music || {}) }, amb: { ...D.amb, ...(j.amb || {}) }, fx: { ...D.fx, ...(j.fx || {}) } }; } catch (_) { S = JSON.parse(JSON.stringify(D)); }
  const save = () => { try { ILPrivacy.device.setItem(KEY, JSON.stringify(S)); } catch (_) {} };
  const listeners = []; const changed = () => { save(); listeners.forEach(f => { try { f(S); } catch (_) {} }); };

  // ---- audio graph: music and effects share one context; RoomAudio keeps its own but follows our levels ----
  let ctx = null, musicGain = null, fxGain = null, el = null, playing = false;
  const level = v => S.muted ? 0 : S.master * v;
  function ensureCtx() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC();
    musicGain = ctx.createGain(); musicGain.gain.value = 0; musicGain.connect(ctx.destination);
    fxGain = ctx.createGain(); fxGain.gain.value = level(S.fx.vol); fxGain.connect(ctx.destination);
    return ctx;
  }
  function ramp(g, v, t = .6) { if (!g || !ctx) return; const n = ctx.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(v, n + t); }
  function applyLevels() {
    if (musicGain) ramp(musicGain, playing ? level(S.music.vol) : 0, .4);
    if (fxGain) ramp(fxGain, S.fx.on ? level(S.fx.vol) : 0, .2);
    if (window.RoomAudio && RoomAudio._setVolume) RoomAudio._setVolume(RoomAudio._wantVol ?? .7);
  }
  // Every ambience volume request goes through master, mute and the ambience slider.
  function hookRoomAudio() {
    const RA = window.RoomAudio; if (!RA || RA._setVolume) return;
    RA._setVolume = v => { RA._wantVol = v; RA._rawSetVolume(v * level(S.amb.vol)); };
    RA._rawSetVolume = RA.setVolume.bind(RA); RA.setVolume = RA._setVolume;
    RA._setVolume(RA._wantVol ?? .7);
  }

  // ---- music ----
  function load(i) {
    S.music.track = (i + TRACKS.length) % TRACKS.length; const t = TRACKS[S.music.track];
    if (!el) {
      el = new Audio(); el.preload = 'none'; el.crossOrigin = 'anonymous';
      el.addEventListener('ended', () => next());
      el.addEventListener('error', () => { if (playing) setTimeout(next, 800); });
      el.addEventListener('timeupdate', progress);
      if (ensureCtx()) { try { ctx.createMediaElementSource(el).connect(musicGain); } catch (_) {} }
    }
    el.src = t.src; meta(); render(); changed();
  }
  async function play() {
    if (!ensureCtx()) return; hookRoomAudio();
    if (!el || !el.src) load(S.music.track);
    try { await el.play(); playing = true; S.music.on = true; applyLevels(); meta(); } catch (e) { playing = false; }
    render(); changed();
  }
  function pause(remember = true) {
    playing = false; if (remember) S.music.on = false; ramp(musicGain, 0, .35);
    setTimeout(() => { if (!playing && el) el.pause(); }, 380); render(); changed();
  }
  function next() { const i = S.music.shuffle ? (S.music.track + 1 + Math.floor(Math.random() * (TRACKS.length - 1))) : S.music.track + 1; const was = playing; load(i); if (was) play(); }
  function prev() { if (el && el.currentTime > 4) { el.currentTime = 0; return; } const was = playing; load(S.music.track - 1); if (was) play(); }
  function meta() {
    if (!('mediaSession' in navigator)) return; const t = TRACKS[S.music.track];
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: 'Infinite Library · Musopen (CC0)' });
      navigator.mediaSession.setActionHandler('play', play); navigator.mediaSession.setActionHandler('pause', () => pause());
      navigator.mediaSession.setActionHandler('nexttrack', next); navigator.mediaSession.setActionHandler('previoustrack', prev);
    } catch (_) {}
  }
  function progress() { const p = $('#sndProg'); if (p && el && el.duration) p.style.width = (el.currentTime / el.duration * 100).toFixed(1) + '%'; }

  // ---- small effects, synthesised (no files) ----
  function noise(dur) { const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; return s; }
  function sfx(name) {
    if (!S.fx.on || S.muted || !ensureCtx()) return; const t = ctx.currentTime;
    if (name === 'page') { // paper swish: band-passed noise sweeping down
      const s = noise(.42), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = .9;
      f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(1300, t + .38);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .4);
      s.connect(f); f.connect(g); g.connect(fxGain); s.start(t);
    } else if (name === 'open' || name === 'close') { // soft thump of a cover plus a little paper
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(name === 'open' ? 150 : 120, t); o.frequency.exponentialRampToValueAtTime(55, t + .22);
      g.gain.setValueAtTime(.0001, t + (name === 'open' ? .5 : .75)); g.gain.exponentialRampToValueAtTime(.7, t + (name === 'open' ? .52 : .77)); g.gain.exponentialRampToValueAtTime(.001, t + (name === 'open' ? .8 : 1.05));
      o.connect(g); g.connect(fxGain); o.start(t); o.stop(t + 1.2);
      const s = noise(.6), f = ctx.createBiquadFilter(), g2 = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 2500;
      g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(.12, t + .25); g2.gain.exponentialRampToValueAtTime(.001, t + .6); s.connect(f); f.connect(g2); g2.connect(fxGain); s.start(t);
    } else if (name === 'chime' || name === 'whisper') { // a small bell for keys and achievements; 'whisper' is its faint cousin near a hidden page
      const v = name === 'chime' ? .09 : .025; [[1318.5, 1], [1975.5, .45], [2637, .25]].forEach(([f, a], i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; const t0 = t + i * .06;
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v * a, t0 + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + (name === 'chime' ? 1.6 : 1.1)); o.connect(g); g.connect(fxGain); o.start(t0); o.stop(t0 + 1.7); });
    } else if (name === 'tick') {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 1800; g.gain.setValueAtTime(.15, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g); g.connect(fxGain); o.start(t); o.stop(t + .06);
    }
  }

  // ---- the panel ----
  let panel = null;
  const pct = v => Math.round(v * 100) + '%';
  function build() {
    panel = document.createElement('div'); panel.id = 'snd'; panel.className = 'glass hidden'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Music and sounds');
    document.body.appendChild(panel);
    panel.addEventListener('click', e => {
      const b = e.target.closest('[data-s]'); if (!b) return; const a = b.dataset.s;
      if (a === 'x') return close();
      if (a === 'play') return playing ? pause() : play();
      if (a === 'next') return next(); if (a === 'prev') return prev();
      if (a === 'mute') { S.muted = !S.muted; applyLevels(); render(); return changed(); }
      if (a === 'shuffle') { S.music.shuffle = !S.music.shuffle; render(); return changed(); }
      if (a === 'track') { load(+b.dataset.i); return play(); }
      if (a === 'room') { close(); Sound.onRoomSettings && Sound.onRoomSettings(); }
    });
    panel.addEventListener('input', e => {
      const k = e.target.dataset.v; if (!k) return; const v = +e.target.value;
      if (k === 'master') S.master = v; else S[k].vol = v;
      e.target.parentElement.querySelector('span').textContent = pct(v); applyLevels(); changed();
    });
    panel.addEventListener('change', e => {
      const k = e.target.dataset.t; if (!k) return;
      if (k === 'room') { Sound.room && Sound.room.set(e.target.checked); hookRoomAudio(); return; }
      S[k].on = e.target.checked; applyLevels(); changed();
      if (k === 'fx' && S.fx.on) sfx('page');
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && panel && !panel.classList.contains('hidden')) { e.stopImmediatePropagation(); close(); } }, true);
    addEventListener('pointerdown', e => { if (panel && !panel.classList.contains('hidden') && !e.target.closest('#snd,[data-sound-open]')) close(); }, true);
  }
  function render() {
    if (!panel || panel.classList.contains('hidden')) return;
    const t = TRACKS[S.music.track];
    panel.innerHTML = `<div class="snd-h"><h3>Music &amp; sounds</h3><div><button data-s="mute" class="${S.muted ? 'on' : ''}" aria-label="${S.muted ? 'Unmute all' : 'Mute all'}" title="Mute everything">${S.muted ? '🔇' : '🔊'}</button><button data-s="x" aria-label="Close">✕</button></div></div>
      <label class="snd-sl">All sounds <span>${pct(S.master)}</span><input type="range" min="0" max="1" step=".05" value="${S.master}" data-v="master"></label>
      <section><h4>Background music</h4>
        <div class="snd-now"><div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div></div>
        <div class="snd-bar"><i id="sndProg"></i></div>
        <div class="snd-ctl"><button data-s="prev" aria-label="Previous piece">⏮</button><button data-s="play" class="big" aria-label="${playing ? 'Pause' : 'Play'}">${playing ? '❚❚' : '▶'}</button><button data-s="next" aria-label="Next piece">⏭</button><button data-s="shuffle" class="${S.music.shuffle ? 'on' : ''}" aria-pressed="${S.music.shuffle}" title="Shuffle">⤮</button></div>
        <label class="snd-sl">Music volume <span>${pct(S.music.vol)}</span><input type="range" min="0" max="1" step=".05" value="${S.music.vol}" data-v="music"></label>
        <details><summary>All pieces · ${TRACKS.length}</summary>${TRACKS.map((x, i) => `<button class="snd-tr ${i === S.music.track ? 'cur' : ''}" data-s="track" data-i="${i}">${i === S.music.track && playing ? '♪ ' : ''}${esc(x.title)}</button>`).join('')}</details>
      </section>
      <section><h4>Room sounds</h4>
        ${Sound.room ? `<div class="snd-row"><span>${esc(Sound.room.label)}</span><input type="checkbox" class="sw" data-t="room" ${Sound.room.on ? 'checked' : ''}></div>`
          : `<div class="snd-row"><span>Quiet hall sounds in the library</span><input type="checkbox" class="sw" data-t="amb" ${S.amb.on ? 'checked' : ''}></div>`}
        <label class="snd-sl">Rain, fire and wind volume <span>${pct(S.amb.vol)}</span><input type="range" min="0" max="1" step=".05" value="${S.amb.vol}" data-v="amb"></label>
        ${Sound.onRoomSettings ? `<button class="snd-link" data-s="room">Fine-tune each sound in the reading room ›</button>` : ''}
      </section>
      <section><h4>Effects</h4>
        <div class="snd-row"><span>Page turns and book sounds</span><input type="checkbox" class="sw" data-t="fx" ${S.fx.on ? 'checked' : ''}></div>
        <label class="snd-sl">Effects volume <span>${pct(S.fx.vol)}</span><input type="range" min="0" max="1" step=".05" value="${S.fx.vol}" data-v="fx"></label>
      </section>
      <small class="snd-cr">Music: Chopin, performed for Musopen, public domain (CC0).</small>`;
    progress();
  }
  function open() { if (!panel) build(); panel.classList.remove('hidden'); ensureCtx(); hookRoomAudio(); render(); }
  function close() { if (panel) panel.classList.add('hidden'); }

  // Resume music after the first tap if it was playing last time (browsers need a gesture first).
  if (S.music.on) { const go = () => { removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); play(); }; addEventListener('pointerdown', go, true); addEventListener('keydown', go, true); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state === 'suspended' && playing) ctx.resume(); });

  hookRoomAudio();
  window.Sound = {
    open, close, sfx, play, pause, next, prev, TRACKS,
    prepareEffects() { if (S.fx.on && !S.muted && !ctx) ensureCtx(); },
    get state() { return S; }, get playing() { return playing; },
    setAmbience(on) { S.amb.on = !!on; changed(); render(); },
    onChange(f) { listeners.push(f); }, hookRoomAudio, onRoomSettings: null, room: null
  };
})();
