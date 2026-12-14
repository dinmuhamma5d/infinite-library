// Audiobook: reads the open book aloud with the device's voice (Web Speech API), sentence by
// sentence, highlighting the sentence and turning pages as it goes. When LibriVox has a recording
// of the book read by a person (public domain), that can be played instead.
// Works with any reader through an adapter: { book, chapters(), host, start(), visible(c), follow(c), clear(), loadPos(), savePos(v), toast(m) }
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const synth = window.speechSynthesis || null;
  const KEY = 'il_audio';
  const P = (() => { try { return { rate: 1, voice: '', src: 'tts', ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (_) { return { rate: 1, voice: '', src: 'tts' }; } })();
  const saveP = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (_) {} };
  const RATES = [.75, .9, 1, 1.15, 1.3, 1.5, 1.75, 2];
  const SLEEPS = [0, 15, 30, 45, 60, 'end'];
  const A = { ad: null, ui: null, mode: P.src === 'rec' ? 'rec' : 'tts', playing: false, ch: 0, chunks: null, ci: 0, run: 0, wd: 0,
    lv: null, lvP: null, el: null, sec: -1, pendingT: 0, saveAt: 0, sleep: 0, sleepAt: 0, more: false, note: '' };

  // ---------- text → sentences ----------
  const ABBR = /^(mr|mrs|ms|dr|st|jr|sr|vs|etc|no|vol|ch|i\.e|e\.g|messrs|capt|col|gen|lt|rev|prof|hon)\.$/i;
  function chunksOf(ch) {
    const c = A.ad.chapters()[ch], out = [];
    if (!c) return out;
    if (c.t) out.push({ ch, pi: -1, from: 0, to: 0, text: c.t.replace(/_/g, '') + '.' });
    c.p.forEach((para, pi) => {
      const ws = para.split(/\s+/).filter(Boolean); let s = 0;
      for (let i = 0; i < ws.length; i++) {
        const w = ws[i], n = i - s + 1, bare = w.replace(/^["'“‘(\[_]+/, '');
        const end = /[.!?…]["'”’»)\]_]*$/.test(w) && !ABBR.test(bare.replace(/_/g, '')) && !/^[A-Z]\.$/.test(bare);
        if ((end && n >= 3) || (n >= 22 && /[,;:—–]["'”’]?$/.test(w)) || n >= 34 || i === ws.length - 1) {
          out.push({ ch, pi, from: s, to: i + 1, text: ws.slice(s, i + 1).join(' ').replace(/_/g, '') }); s = i + 1;
        }
      }
    });
    return out;
  }
  function indexAt(chunks, pos) {
    if (!pos || (pos.pi === 0 && !pos.w)) return 0;
    const i = chunks.findIndex(c => c.pi > pos.pi || (c.pi === pos.pi && c.to > (pos.w || 0)));
    return i < 0 ? 0 : i;
  }

  // ---------- voices ----------
  const lang = () => String((A.ad && A.ad.book.lang) || 'en').split(/[;,\s]/)[0].toLowerCase() || 'en';
  const RANK = [/natural|neural|premium|enhanced|siri/i, /google/i, /microsoft/i];
  function voices() {
    if (!synth) return [];
    const all = synth.getVoices(), mine = all.filter(v => v.lang && v.lang.toLowerCase().startsWith(lang()));
    const list = mine.length ? mine : all;
    const r = v => { const i = RANK.findIndex(re => re.test(v.name)); return (i < 0 ? 9 : i) * 2 + (v.localService ? 0 : 1); };
    return list.slice().sort((a, b) => r(a) - r(b) || (b.default - a.default) || a.name.localeCompare(b.name));
  }
  function voice() { const vs = voices(); return vs.find(v => v.voiceURI === P.voice) || vs[0] || null; }
  if (synth) synth.addEventListener ? synth.addEventListener('voiceschanged', () => A.ui && renderMore()) : (synth.onvoiceschanged = () => A.ui && renderMore());

  // ---------- device voice ----------
  function startTTS(pos) {
    if (!synth) return note('This browser cannot read aloud. Try the recording, or Chrome, Edge or Safari.');
    A.ch = pos.ch; A.chunks = chunksOf(A.ch); A.ci = indexAt(A.chunks, pos);
    A.playing = true; duck(true); speakCur(); render(); media(); autoMini();
  }
  function autoMini() { if (innerWidth < 760 && !A.mini && !A.more && A.ui) setTimeout(() => { if (A.playing && A.mode === 'tts' && !A.more) setMini(true); }, 1400); }
  function speakCur() {
    const run = ++A.run; clearTimeout(A.wd); synth.cancel();
    if (!A.playing) return;
    const c = A.chunks && A.chunks[A.ci]; if (!c) return nextChapter();
    A.ad.follow(c);
    const u = new SpeechSynthesisUtterance(c.text), v = voice();
    u.lang = v ? v.lang : lang(); if (v) try { u.voice = v; } catch (_) {}
    u.rate = P.rate; u.pitch = 1;
    let began = false;
    u.onstart = () => { began = true; };
    u.onend = () => { if (run === A.run && A.playing) advance(); };
    u.onerror = e => {
      if (run !== A.run || e.error === 'interrupted' || e.error === 'canceled') return;
      if (e.error === 'not-allowed') { stop(); return note('Tap ▶ to start reading.'); }
      advance();
    };
    synth.speak(u);
    // Some engines lose the end event; move on if nothing is being spoken any more.
    const est = c.text.length / (13 * P.rate) * 1000 * 2 + 5000;
    const watch = () => { if (run !== A.run || !A.playing) return; if (!synth.speaking && !synth.pending) { if (began || Date.now() - t0 > 8000) advance(); else A.wd = setTimeout(watch, 1500); } else A.wd = setTimeout(watch, 2000); };
    const t0 = Date.now(); A.wd = setTimeout(watch, est);
  }
  function advance() {
    if (sleepDue()) return;
    A.ci++;
    if (A.ci >= A.chunks.length) return nextChapter();
    speakCur(); updateWhat();
  }
  function nextChapter() {
    if (A.sleep === 'end') { stop(); A.sleep = 0; render(); return A.ad.toast('Sleep timer: stopped at the end of the chapter'); }
    if (A.ch + 1 >= A.ad.chapters().length) { stop(); return A.ad.toast('The end of the book'); }
    A.ch++; A.chunks = chunksOf(A.ch); A.ci = 0; speakCur(); updateWhat(); media();
  }
  function stepTTS(d) {
    if (!A.chunks) { const pos = A.ad.start(); A.ch = pos.ch; A.chunks = chunksOf(A.ch); A.ci = indexAt(A.chunks, pos); }
    let i = A.ci + d;
    if (i < 0 && A.ch > 0) { A.ch--; A.chunks = chunksOf(A.ch); i = A.chunks.length - 1; }
    else if (i >= A.chunks.length && A.ch + 1 < A.ad.chapters().length) { A.ch++; A.chunks = chunksOf(A.ch); i = 0; }
    A.ci = Math.max(0, Math.min(A.chunks.length - 1, i));
    if (A.playing) speakCur(); else A.ad.follow(A.chunks[A.ci]);
    updateWhat();
  }

  // ---------- LibriVox recording ----------
  function loadLV() {
    if (A.lv) return Promise.resolve(A.lv);
    if (!A.lvP) {
      const id = A.ad.book.id;
      A.lvP = fetch('/api/audio/' + encodeURIComponent(id)).then(r => r.json()).catch(() => ({ found: false, error: 'Could not reach the recordings server.' }))
        .then(v => { if (A.ad && A.ad.book.id === id) { A.lv = v; render(); } return v; });
    }
    return A.lvP;
  }
  const NUM = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };
  function toNum(s) { if (/^\d+$/.test(s)) return +s; s = s.toLowerCase(); let n = 0; for (let i = 0; i < s.length; i++) { const a = NUM[s[i]], b = NUM[s[i + 1]] || 0; if (!a) return null; n += a < b ? -a : a; } return n; }
  const words = s => String(s).toLowerCase().replace(/[^a-z0-9а-яё ]+/g, ' ').replace(/\b(chapter|chapters|part|book|the|a|an|and|of|[ivxlcdm]+|\d+)\b/g, ' ').replace(/\s+/g, ' ').trim();
  function chapNum(t) { const m = String(t).match(/\b(?:chapter|chap\.?|letter|stave|book|глава)\s+([ivxlcdm]+|\d+)\b/i) || String(t).match(/^\s*([ivxlcdm]+|\d+)\s*[.:)\-—]/i); return m ? toNum(m[1]) : null; }
  function secRange(t) {
    const m = String(t).match(/(?:chapters?|ch\.?)\s+([ivxlcdm]+|\d+)\s*(?:[-–—]|to|and|&)\s*([ivxlcdm]+|\d+)/i) || String(t).match(/^\s*(\d+)\s*[-–—]\s*(\d+)\b/);
    if (m) return [toNum(m[1]), toNum(m[2])];
    const s = String(t).match(/(?:chapter|letter|stave)\s+([ivxlcdm]+|\d+)\b/i) || String(t).match(/^\s*(\d+)\s*[:.\-—]/);
    if (s) { const n = toNum(s[1]); return [n, n]; }
    return null;
  }
  function guessSection(lv) {
    const pos = A.ad.start(), chs = A.ad.chapters(), c = chs[pos.ch] || {}, name = words(c.t || ''), n = chapNum(c.t || '');
    if (name.length >= 5) { const i = lv.sections.findIndex(s => { const w = words(s.title); return w && (w === name || (w.length >= 5 && (w.includes(name) || name.includes(w)))); }); if (i >= 0) return i; }
    if (n != null) { const i = lv.sections.findIndex(s => { const r = secRange(s.title); return r && r[0] != null && r[1] != null && n >= r[0] && n <= r[1]; }); if (i >= 0) return i; }
    return Math.min(lv.sections.length - 1, Math.round(pos.ch / Math.max(1, chs.length) * lv.sections.length));
  }
  function audioEl() {
    if (A.el) return A.el;
    const el = A.el = new Audio(); el.preload = 'metadata';
    el.addEventListener('loadedmetadata', () => { if (A.pendingT) { try { el.currentTime = Math.min(A.pendingT, Math.max(0, el.duration - 2)); } catch (_) {} A.pendingT = 0; } el.playbackRate = P.rate; renderSeek(); });
    el.addEventListener('timeupdate', () => { renderSeek(); if (Date.now() - A.saveAt > 15000) savePos(); sleepDue(); });
    el.addEventListener('ended', () => { if (A.sleep === 'end') { stop(); A.sleep = 0; render(); return A.ad.toast('Sleep timer: stopped at the end of the part'); } if (A.lv && A.sec + 1 < A.lv.sections.length) playSec(A.sec + 1, 0); else { stop(); A.ad.toast('The end of the recording'); } });
    el.addEventListener('error', () => { if (A.mode !== 'rec' || !el.src) return; A.playing = false; duck(false); render(); note('This part of the recording could not be loaded. Try again or choose another part.'); });
    el.addEventListener('playing', () => { A.playing = true; render(); });
    el.addEventListener('pause', () => { if (A.mode === 'rec' && A.playing && !el.ended) { A.playing = false; duck(false); savePos(); render(); } });
    return el;
  }
  function playSec(i, t) {
    const lv = A.lv, s = lv.sections[i]; if (!s) return;
    const el = audioEl(); A.sec = i; A.pendingT = t || 0;
    el.src = s.url; el.playbackRate = P.rate;
    A.playing = true; duck(true); note('');
    const p = el.play(); if (p && p.catch) p.catch(e => { if (e && e.name === 'NotAllowedError') { A.playing = false; duck(false); render(); note('Tap ▶ to start listening.'); } });
    render(); media(); savePos();
  }
  async function startRec() {
    const lv = await loadLV(); if (A.mode !== 'rec') return;
    if (!lv.found) return render();
    const el = audioEl();
    if (A.sec >= 0 && el.src) { A.playing = true; duck(true); el.playbackRate = P.rate; el.play().catch(() => {}); render(); media(); return; }
    const saved = A.ad.loadPos && A.ad.loadPos();
    if (saved && String(saved.lvId) === String(lv.lvId) && lv.sections[saved.sec]) playSec(saved.sec, saved.t || 0);
    else playSec(guessSection(lv), 0);
  }
  function savePos() { if (!A.el || A.sec < 0 || !A.lv || !A.lv.found) return; A.saveAt = Date.now(); A.ad.savePos && A.ad.savePos({ lvId: A.lv.lvId, sec: A.sec, t: Math.floor(A.el.currentTime || 0) }); }
  function seekBy(d) { const el = A.el; if (!el || A.sec < 0) return; const t = el.currentTime + d; if (t < 0 && A.sec > 0 && d < 0 && el.currentTime < 3) return playSec(A.sec - 1, 0); el.currentTime = Math.max(0, Math.min((el.duration || 1e9) - .5, t)); renderSeek(); }

  // ---------- shared ----------
  function duck(on) { window.Sound && Sound.duck && Sound.duck(on); }
  function play() {
    note('');
    if (A.mode === 'rec') return startRec();
    const c = A.chunks && A.chunks[A.ci];
    if (c && synth && A.ad.visible(c)) { A.playing = true; duck(true); speakCur(); render(); media(); autoMini(); return; } // resume the same sentence
    startTTS(A.ad.start());
  }
  function pause() {
    if (A.mode === 'rec') { if (A.el) A.el.pause(); A.playing = false; savePos(); }
    else { A.playing = false; A.run++; clearTimeout(A.wd); synth && synth.cancel(); }
    duck(false); render(); media();
  }
  function stop() {
    A.playing = false; A.run++; clearTimeout(A.wd);
    if (synth) synth.cancel();
    if (A.el) { savePos(); A.el.pause(); }
    duck(false); render(); window.Sound && Sound.refreshMedia && Sound.refreshMedia();
  }
  function toggle() { A.playing ? pause() : play(); }
  function setMode(m) {
    if (m === A.mode) return;
    const was = A.playing; stop(); A.mode = m; P.src = m; saveP();
    if (m === 'rec') { A.ad.clear(); loadLV().then(() => { render(); if (was && A.lv && A.lv.found) startRec(); }); }
    render(); if (was && m === 'tts') play();
  }
  function setRate(r) { P.rate = r; saveP(); if (A.el) A.el.playbackRate = r; if (A.mode === 'tts' && A.playing) speakCur(); render(); }
  function setSleep(v) { A.sleep = v; A.sleepAt = typeof v === 'number' && v ? Date.now() + v * 60e3 : 0; render(); if (v) A.ad.toast(v === 'end' ? 'Will stop at the end of the ' + (A.mode === 'rec' ? 'part' : 'chapter') : 'Will stop in ' + v + ' minutes'); }
  function sleepDue() {
    if (!A.sleepAt || Date.now() < A.sleepAt) return false;
    A.sleepAt = 0; A.sleep = 0;
    if (A.mode === 'rec' && A.el) { const el = A.el, v0 = el.volume; let k = 0; const f = setInterval(() => { k++; el.volume = Math.max(0, v0 * (1 - k / 20)); if (k >= 20) { clearInterval(f); stop(); el.volume = v0; } }, 200); }
    else stop();
    A.ad.toast('Sleep timer: reading stopped'); render(); return true;
  }
  function media() {
    if (!('mediaSession' in navigator) || !A.ad) return;
    try {
      const b = A.ad.book, chs = A.ad.chapters();
      const title = A.mode === 'rec' && A.lv && A.lv.sections && A.lv.sections[A.sec] ? A.lv.sections[A.sec].title : (chs[A.ch] || {}).t || b.title;
      navigator.mediaSession.metadata = new MediaMetadata({ title, artist: b.author || '', album: b.title + ' · Infinite Library' });
      navigator.mediaSession.playbackState = A.playing ? 'playing' : 'paused';
      const h = { play, pause, previoustrack: () => back(), nexttrack: () => fwd(), seekbackward: () => back(), seekforward: () => fwd() };
      for (const k in h) try { navigator.mediaSession.setActionHandler(k, h[k]); } catch (_) {}
    } catch (_) {}
  }
  const back = () => A.mode === 'rec' ? seekBy(-15) : stepTTS(-1);
  const fwd = () => A.mode === 'rec' ? seekBy(30) : stepTTS(1);

  // ---------- UI ----------
  const ICON = { play: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>', pause: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z" fill="currentColor"/></svg>',
    back: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 6l-6 6 6 6M19 6l-6 6 6 6"/></svg>', fwd: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 6l6 6-6 6M5 6l6 6-6 6"/></svg>' };
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x; };
  function build() {
    const d = document.createElement('div'); d.id = 'ab'; d.className = 'hidden'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Audiobook');
    d.innerHTML = `<div class="ab-top"><div class="ab-seg" role="group" aria-label="Who reads"><button data-src="tts">Device voice</button><button data-src="rec">Human reader</button></div><button class="ab-x" data-ab="mini" aria-label="Make the player smaller">⌄</button><button class="ab-x" data-ab="close" aria-label="Close the audiobook player">✕</button></div>
      <div class="ab-mini"><button class="ab-play" data-ab="play" id="abPlayM" aria-label="Play">${ICON.play}</button><button class="ab-mw" data-ab="full" id="abWhatM" aria-label="Show the full player"></button><button class="ab-x" data-ab="full" aria-label="Show the full player">⌃</button><button class="ab-x" data-ab="close" aria-label="Close the audiobook player">✕</button></div>
      <div class="ab-what" id="abWhat"></div>
      <div class="ab-ctl"><button data-ab="back" id="abBack"></button><button class="ab-play" data-ab="play" id="abPlay" aria-label="Play">${ICON.play}</button><button data-ab="fwd" id="abFwd"></button>
        <button class="ab-pill" data-ab="rate" id="abRate" title="Speed"></button><button class="ab-pill" data-ab="sleep" id="abSleep" title="Sleep timer"></button><button class="ab-pill" data-ab="more" id="abMore" aria-expanded="false" title="More">⋯</button></div>
      <div class="ab-seek" id="abSeekRow"><span id="abT">0:00</span><input type="range" id="abSeek" min="0" max="1000" value="0" aria-label="Position in this part"><span id="abD">0:00</span></div>
      <div class="ab-more hidden" id="abMorePane"></div>
      <div class="ab-note" id="abNote" role="status"></div>`;
    A.ad.host.appendChild(d); A.ui = d;
    d.addEventListener('click', e => {
      const s = e.target.closest('[data-src]'); if (s) return setMode(s.dataset.src);
      const b = e.target.closest('[data-ab]'); if (!b) return;
      const k = b.dataset.ab;
      if (k === 'play') toggle(); else if (k === 'back') back(); else if (k === 'fwd') fwd();
      else if (k === 'close') hide();
      else if (k === 'mini') setMini(true); else if (k === 'full') setMini(false);
      else if (k === 'rate') { const i = RATES.indexOf(P.rate); setRate(RATES[(i + 1) % RATES.length]); }
      else if (k === 'sleep') { const i = SLEEPS.indexOf(A.sleep); setSleep(SLEEPS[(i + 1) % SLEEPS.length]); }
      else if (k === 'more') { A.more = !A.more; render(); }
      else if (k === 'retry') { A.lv = null; A.lvP = null; render(); loadLV(); }
    });
    d.addEventListener('change', e => {
      if (e.target.id === 'abVoice') { P.voice = e.target.value; saveP(); if (A.playing && A.mode === 'tts') speakCur(); }
      if (e.target.id === 'abSec') playSec(+e.target.value, 0);
      if (e.target.id === 'abRateSel') setRate(+e.target.value);
    });
    const seek = $('#abSeek', d);
    seek.addEventListener('input', () => { A.seeking = true; const el = A.el; if (el && el.duration) $('#abT', d).textContent = fmt(seek.value / 1000 * el.duration); });
    seek.addEventListener('change', () => { A.seeking = false; const el = A.el; if (el && el.duration) { el.currentTime = seek.value / 1000 * el.duration; savePos(); } });
    // keep taps on the player from reaching the book or the room underneath
    ['pointerdown', 'touchstart', 'wheel', 'dblclick', 'contextmenu'].forEach(ev => d.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
  }
  function setMini(on) { A.mini = on; A.autoMini = false; if (A.ui) A.ui.classList.toggle('mini', on); if (on) { A.more = false; } render(); }
  function note(m) { A.note = m || ''; if (A.ui) $('#abNote', A.ui).textContent = A.note; }
  function updateWhat() {
    if (!A.ui) return; const w = $('#abWhat', A.ui), chs = A.ad.chapters();
    if (A.mode === 'rec') {
      const lv = A.lv;
      if (!lv) w.textContent = 'Looking for a recording on LibriVox…';
      else if (!lv.found) w.innerHTML = esc(lv.error || 'LibriVox has no recording of this book yet.') + ' <button class="ab-link" data-src="tts">Use the device voice</button>' + (lv.error ? ' <button class="ab-link" data-ab="retry">Try again</button>' : '');
      else { const s = lv.sections[A.sec >= 0 ? A.sec : 0]; w.innerHTML = `<b>${esc(s ? s.title : lv.title)}</b><span>${esc(s && s.reader ? 'read by ' + s.reader : 'LibriVox')}</span>`; }
    } else {
      const ch = A.chunks ? A.ch : A.ad.start().ch, c = chs[ch] || {};
      w.innerHTML = `<b>${esc(c.t || A.ad.book.title)}</b><span>${A.chunks && A.playing ? 'sentence ' + (A.ci + 1) + ' of ' + A.chunks.length : synth ? 'reads from the page you are on' : 'not available in this browser'}</span>`;
    }
  }
  function renderSeek() {
    if (!A.ui || A.mode !== 'rec') return; const el = A.el; if (!el) return;
    const d = el.duration || (A.lv && A.lv.sections[A.sec] ? A.lv.sections[A.sec].secs : 0);
    if (!A.seeking) { $('#abSeek', A.ui).value = d ? Math.round(el.currentTime / d * 1000) : 0; $('#abT', A.ui).textContent = fmt(el.currentTime); }
    $('#abD', A.ui).textContent = fmt(d);
  }
  function renderMore() {
    if (!A.ui) return; const m = $('#abMorePane', A.ui); m.classList.toggle('hidden', !A.more); $('#abMore', A.ui).setAttribute('aria-expanded', A.more);
    if (!A.more) return;
    const rateSel = `<label>Speed <select id="abRateSel">${RATES.map(r => `<option value="${r}"${r === P.rate ? ' selected' : ''}>${r}×</option>`).join('')}</select></label>`;
    if (A.mode === 'rec') {
      const lv = A.lv;
      if (!lv || !lv.found) { m.innerHTML = rateSel; return; }
      m.innerHTML = `<label>Part <select id="abSec">${lv.sections.map((s, i) => `<option value="${i}"${i === A.sec ? ' selected' : ''}>${esc(s.title)}${s.secs ? ' · ' + fmt(s.secs) : ''}</option>`).join('')}</select></label>${rateSel}
        <p class="ab-src">“${esc(lv.title)}” · ${fmt(lv.total)} · read by ${esc(lv.readers.join(', '))}${lv.more ? ' and ' + lv.more + ' more' : ''}. A free public-domain recording by <a href="${esc(lv.page || 'https://librivox.org')}" target="_blank" rel="noopener">LibriVox</a> volunteers. Parts can differ from the chapters of this edition.</p>`;
    } else {
      const vs = voices(), cur = voice();
      m.innerHTML = (vs.length ? `<label>Voice <select id="abVoice">${vs.map(v => `<option value="${esc(v.voiceURI)}"${cur && v.voiceURI === cur.voiceURI ? ' selected' : ''}>${esc(v.name)} · ${esc(v.lang)}${v.localService ? '' : ' · online'}</option>`).join('')}</select></label>` : '<p class="ab-src">No voices are installed on this device yet.</p>') + rateSel +
        '<p class="ab-src">The voice is your device’s own. Better voices can be added in the system settings (Speech / Text-to-speech).</p>';
    }
  }
  function render() {
    if (!A.ui || !A.ad) return; const u = A.ui;
    u.querySelectorAll('[data-src]').forEach(b => b.closest('.ab-seg') && b.setAttribute('aria-pressed', b.dataset.src === A.mode));
    const rec = A.mode === 'rec';
    updateWhat();
    const pm = $('#abPlayM', u); pm.innerHTML = A.playing ? ICON.pause : ICON.play; pm.setAttribute('aria-label', A.playing ? 'Pause' : 'Play'); pm.disabled = rec ? !(A.lv && A.lv.found) : !synth;
    const wb = $('#abWhat b', u), ws = $('#abWhat span', u); $('#abWhatM', u).innerHTML = wb ? `<b>${esc(wb.textContent)}</b><span>${esc(ws ? ws.textContent : '')}</span>` : esc($('#abWhat', u).textContent);
    const pb = $('#abPlay', u); pb.innerHTML = A.playing ? ICON.pause : ICON.play; pb.setAttribute('aria-label', A.playing ? 'Pause' : 'Play');
    $('#abBack', u).innerHTML = rec ? '−15' : ICON.back; $('#abBack', u).setAttribute('aria-label', rec ? 'Back 15 seconds' : 'Previous sentence');
    $('#abFwd', u).innerHTML = rec ? '+30' : ICON.fwd; $('#abFwd', u).setAttribute('aria-label', rec ? 'Forward 30 seconds' : 'Next sentence');
    $('#abRate', u).textContent = P.rate + '×';
    $('#abSleep', u).textContent = A.sleep === 'end' ? '☾ end' : A.sleep ? '☾ ' + Math.max(1, Math.ceil((A.sleepAt - Date.now()) / 60e3)) + 'm' : '☾';
    $('#abSleep', u).classList.toggle('on', !!A.sleep);
    $('#abSeekRow', u).classList.toggle('hidden', !rec || !(A.lv && A.lv.found) || A.sec < 0);
    pb.disabled = rec ? !(A.lv && A.lv.found) : !synth;
    u.classList.toggle('playing', A.playing);
    updateWhat(); renderMore(); renderSeek(); note(A.note);
    const lb = document.getElementById('rrListen'); if (lb) lb.classList.toggle('on', A.playing);
    if (A.playing) media();
  }
  setInterval(() => { if (A.ui && A.sleep && typeof A.sleep === 'number') { $('#abSleep', A.ui).textContent = '☾ ' + Math.max(1, Math.ceil((A.sleepAt - Date.now()) / 60e3)) + 'm'; sleepDue(); } }, 20000);
  function show() { if (!A.ad) return; if (!A.ui) build(); A.ui.classList.remove('hidden'); if (A.mode === 'rec') loadLV(); render(); }
  function hide() { stop(); A.ad && A.ad.clear(); if (A.ui) A.ui.classList.add('hidden'); }
  const isOpen = () => !!A.ui && !A.ui.classList.contains('hidden');

  window.Audiobook = {
    attach(ad) {
      if (A.ad) this.detach();
      A.ad = ad; A.mini = false; if (A.ui) A.ui.classList.remove('mini'); A.chunks = null; A.ci = 0; A.lv = null; A.lvP = null; A.sec = -1; A.sleep = 0; A.sleepAt = 0; A.note = '';
      if (A.el) { A.el.removeAttribute('src'); A.el.load(); }
      if (A.ui && A.ui.parentNode !== ad.host) { A.ui.remove(); A.ui = null; }
      if (A.ui) { A.ui.classList.add('hidden'); render(); }
    },
    detach() { if (!A.ad) return; stop(); if (A.ui) A.ui.classList.add('hidden'); A.ad = null; },
    // the reader moved by itself (page turn, contents): read from the new page
    moved() { if (!A.ad || A.mode !== 'tts' || !A.playing) return; const c = A.chunks && A.chunks[A.ci]; if (c && A.ad.visible(c)) return; startTTS(A.ad.start()); },
    toggleUI() { isOpen() ? hide() : show(); },
    open: show, close: hide, toggle() { if (!isOpen()) show(); toggle(); }, play, pause, stop,
    get state() { return { mode: A.mode, playing: A.playing, ch: A.ch, ci: A.ci, n: A.chunks ? A.chunks.length : 0, chunk: A.chunks && A.chunks[A.ci], sec: A.sec, lv: A.lv, rate: P.rate, sleep: A.sleep, open: isOpen(), t: A.el ? A.el.currentTime : 0 }; },
    _chunksOf: ch => chunksOf(ch), _guess: lv => guessSection(lv)
  };
})();
