// Infinite Library — the physical book and the Reading Room interface.
// Pages are real HTML text (crisp and selectable), laid onto the 3D book with a perspective-correct matrix.
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PW = 520, PH = 720; // one page in CSS px; the 3D spread is 2 x PW by PH
  const PAPER = { cream: ['#f4ecd8', '#2a2118'], ivory: ['#faf7ef', '#22201b'], sepia: ['#ead9b8', '#3a2a18'], night: ['#24211c', '#d8cdb6'] };
  const COVER = { oxblood: '#5a1e1a', navy: '#1e2a4a', forest: '#1f3a2a', ebony: '#1a1714', tan: '#8a5a32' };
  const FONTS = { garamond: '"EB Garamond", Georgia, serif', literata: 'Literata, Georgia, serif', crimson: '"Crimson Pro", Georgia, serif', baskerville: '"Libre Baskerville", Georgia, serif' };
  const VIEWS = { eye: 'At the desk', shoulder: 'Over the shoulder', wide: 'Whole room', front: 'Book in front', window: 'Window focus' };
  const INTERIORS = {
    study: {name:'Classic study'},
    hearth: {name:'Fireplace room',weather:'rainy',time:19,fire:true},
    tea: {name:'Tea room',weather:'sunny',scenery:'japanese',time:16,fire:false},
    alpine: {name:'Mountain balcony',weather:'sunny',scenery:'mountains',time:10},
    reef: {name:'Underwater room',weather:'sunny',time:12}
  };
  const DEFAULTS = { interior:'study', kind:'study', mode: 'sitting', view: 'eye', weather: 'rainy', scenery: 'japanese', windowStyle: 'photo', time: 15, intensity: .8, light: 1, lamp: true, fire: true,
    paper: 'cream', cover: 'oxblood', font: 'literata', size: 21, leading: 1.5, layout: 'auto', sound: { on: false, vol: .7, mix: {} } };

  const B = { open: false, s: { ...DEFAULTS }, book: null, data: null, ch: 0, page: 0, pages: {}, turning: false, cb: {}, marks: [], measure: null };

  // ---------- pagination ----------
  function paraNodes(text, cont) {
    const p = document.createElement('p'); if (cont) p.className = 'cont';
    text.split(/_([^_]{1,300})_/).forEach((t, i) => { if (!t) return; t = t.replace(/_/g, ''); if (i % 2) { const em = document.createElement('em'); em.textContent = t; p.appendChild(em); } else p.appendChild(document.createTextNode(t)); });
    return p;
  }
  function styleVars(el) {
    const P = PAPER[B.s.paper] || PAPER.cream;
    el.style.setProperty('--bfont', FONTS[B.s.font] || FONTS.garamond); el.style.setProperty('--bsize', B.s.size + 'px'); el.style.setProperty('--blh', B.s.leading);
    el.style.setProperty('--binding', COVER[B.s.cover] || COVER.oxblood);
    el.style.setProperty('--accent', B.s.paper === 'night' ? '#d4b684' : '#81512b');
    el.style.setProperty('--paper', P[0]); el.style.setProperty('--ink', P[1]);
  }
  function measurer() {
    if (!B.measure) { B.measure = document.createElement('div'); B.measure.className = 'rr-measure'; document.body.appendChild(B.measure); }
    styleVars(B.measure); return B.measure;
  }
  const pageKey=ch=>[ch,B.s.size,B.s.leading,B.s.font].join('|');
  function* layoutChapter(ch,key) {
    const c = B.data.chapters[ch], M = measurer(), words = c.p.map(t => t.split(/\s+/).filter(Boolean)), pages = [];
    const limit = M.clientHeight;
    let pi = 0, w = 0;
    while (pi < words.length) {
      M.textContent = ''; const page = { frags: [], head: pages.length === 0 };
      if (page.head) { const h = document.createElement('h2'); h.textContent = c.t; M.appendChild(h); }
      while (pi < words.length) {
        const ws = words[pi]; let p = paraNodes(ws.slice(w).join(' '), w > 0); M.appendChild(p);
        if (M.scrollHeight <= limit) { page.frags.push({ pi, from: w, to: ws.length }); pi++; w = 0; continue; }
        let lo = 0, hi = ws.length - w;
        while (hi - lo > 1) { const mid = (lo + hi) >> 1; const np = paraNodes(ws.slice(w, w + mid).join(' '), w > 0); p.replaceWith(np); p = np; if (M.scrollHeight <= limit) lo = mid; else hi = mid; }
        p.remove();
        if (lo === 0 && !page.frags.length) lo = Math.max(1, Math.min(ws.length - w, 20));
        if (lo > 0) { page.frags.push({ pi, from: w, to: w + lo }); w += lo; if (w >= ws.length) { pi++; w = 0; } }
        break;
      }
      if (!page.frags.length && !page.head) break;
      pages.push(page);
      yield;
    }
    if (!pages.length) pages.push({ frags: [], head: true });
    B.pages[key] = pages; return pages;
  }

  // Yield after each measured page so a long chapter cannot monopolize idle time.
  let pending;
  function pagesOf(ch) {
    const key=pageKey(ch);
    if (!B.pages[key]) {
      const task=pending?.cache===B.pages && pending.key===key ? pending.task : layoutChapter(ch,key);
      while (!task.next().done) {}
    }
    return B.pages[key];
  }
  function prepareNext() {
    const ch=B.ch+1, key=pageKey(ch);
    if (ch>=B.data.chapters.length || B.pages[key] || (pending?.key===key && pending.cache===B.pages)) return;
    const job=pending={key,cache:B.pages,task:layoutChapter(ch,key)};
    const schedule=window.requestIdleCallback || (fn=>setTimeout(fn,60));
    function run() {
      if (pending!==job || !B.open || job.cache!==B.pages || B.ch+1!==ch || pageKey(ch)!==key || B.pages[key]) {
        if (pending===job) pending=null;
        return;
      }
      if (B.turning || B.walking) { setTimeout(run,120); return; }
      const until=performance.now()+3;
      do {
        if (job.task.next().done) { pending=null; return; }
      } while (performance.now()<until);
      schedule(run);
    }
    schedule(run);
  }
  function locOf(ch, page) { const pg = pagesOf(ch)[page]; const f = pg && pg.frags[0]; return { ch, pi: f ? f.pi : 0, w: f ? f.from : 0 }; }
  function findPage(ch, pi, w) { const pages = pagesOf(ch); for (let i = pages.length - 1; i >= 0; i--) { const f = pages[i].frags[0]; if (f && (f.pi < pi || (f.pi === pi && f.from <= (w || 0)))) return i; } return 0; }
  const spreadMode = () => B.s.layout === 'single' ? false : B.s.layout === 'double' ? true : !(innerWidth < 760 && (B.s.view === 'front' || B.s.view === 'window'));
  const isDesk = () => B.s.view === 'eye' || B.s.view === 'shoulder' || B.s.view === 'wide';
  const two = () => isDesk() || spreadMode();
  const norm = p => two() ? p - (p % 2) : p;

  function renderPage(el, ch, idx, side) {
    el.textContent = ''; el.className = 'rr-pg ' + side;
    const pages = ch != null && ch >= 0 && ch < B.data.chapters.length ? pagesOf(ch) : null, pg = pages && pages[idx];
    const inner = document.createElement('div'); inner.className = 'rr-in'; el.appendChild(inner);
    const head = document.createElement('div'); head.className = 'rr-head'; el.appendChild(head);
    const foot = document.createElement('div'); foot.className = 'rr-foot'; el.appendChild(foot);
    if (!pg) { el.classList.add('blank'); return; }
    head.textContent = pg.head ? '' : side === 'L' ? B.book.title : B.data.chapters[ch].t;
    if (pg.head) { const h = document.createElement('h2'); h.textContent = B.data.chapters[ch].t; inner.appendChild(h); }
    const c = B.data.chapters[ch];
    for (const f of pg.frags) { const ws = c.p[f.pi].split(/\s+/).filter(Boolean); inner.appendChild(paraNodes(ws.slice(f.from, f.to).join(' '), f.from > 0)); }
    foot.textContent = String(idx + 1);
    if (B.marks.some(m => m.ch === ch && findPage(ch, m.pi, m.w || 0) === idx)) { const r = document.createElement('i'); r.className = 'rr-ribbon'; el.appendChild(r); }
  }
  // a bookmark counts as "here" when it is on any page you can see (both pages of a spread)
  function onSpread(m) { if (m.ch !== B.ch) return false; const pg = findPage(m.ch, m.pi, m.w || 0); return pg === B.page || (two() && pg === B.page + 1); }
  const markOnSpread = () => B.marks.find(onSpread);
  function show() {
    const L = $('#rrL'), Rt = $('#rrR');
    if (two()) { renderPage(L, B.ch, B.page, 'L'); renderPage(Rt, B.ch, B.page + 1, 'R'); Rt.style.display = ''; }
    else { renderPage(L, B.ch, B.page, 'S'); Rt.style.display = 'none'; }
    $('#rrBook').classList.toggle('single', !two());
    afterPaint();
  }
  function afterPaint() {
    updateStatus();
    prepareNext();
    if (B.zoom) refreshLens();
  }
  function updateStatus() {
    const n = pagesOf(B.ch).length, chs = B.data.chapters.length;
    const pct = Math.min(1, (B.ch + (B.page + (two() ? 2 : 1)) / n) / chs);
    $('#rrPct').style.width = (pct * 100).toFixed(1) + '%';
    $('#rrPage').textContent = `${B.data.chapters[B.ch].t} · ${two() ? `pp. ${B.page + 1}–${Math.min(n, B.page + 2)}` : `p. ${B.page + 1}`} of ${n} · ${Math.round(pct * 100)}%`;
    $('#rrPrev').disabled = B.ch === 0 && B.page === 0; $('#rrNext').disabled = B.ch === chs - 1 && B.page + (two() ? 2 : 1) >= n;
    const loc = locOf(B.ch, B.page); B.loc = loc;
    $('#rrMark').classList.toggle('on', !!markOnSpread());
    B.cb.location && B.cb.location({ ...loc, pct, chTitle: B.data.chapters[B.ch].t });
    updateNoteBadge();
    if (!$('#rrNotes').classList.contains('hidden') && $('#rrNoteWhere')) { const c = B.data.chapters[loc.ch]; $('#rrNoteWhere').textContent = 'On this page: ' + c.t + ' — ' + (c.p[loc.pi] || '').split(/\s+/).slice(loc.w, loc.w + 8).join(' ').replace(/_/g, '') + '…'; renderNoteList(); }
  }

  // ---------- turning pages ----------
  function target(dir) {
    const step = two() ? 2 : 1, n = pagesOf(B.ch).length;
    if (dir > 0) { if (B.page + step < n) return { ch: B.ch, page: B.page + step }; if (B.ch + 1 < B.data.chapters.length) return { ch: B.ch + 1, page: 0 }; return null; }
    if (B.page - step >= 0) return { ch: B.ch, page: B.page - step }; if (B.ch > 0) { const m = pagesOf(B.ch - 1).length; return { ch: B.ch - 1, page: norm(m - 1) }; } return null;
  }
  function turn(dir, opts = {}) {
    if (B.turning || B.walking || !B.open) return Promise.resolve(false);
    const t = target(dir); if (!t) return Promise.resolve(false);
    if (B.zoom) $('#rrLens').classList.add('hidden');
    prepDrag(dir,t);
    const leaf = $('#rrLeaf'), dbl = two();
    const sign = dbl ? (dir > 0 ? -1 : 1) : -1;
    const from = !dbl && dir < 0 ? -90 : 0, to = dbl ? 180*sign : dir<0 ? 0 : -90;
    try { window.Sound?.sfx('page'); } catch (e) { console.warn('Page sound unavailable',e); }
    return animateLeaf(leaf, opts.fromAngle ?? from, to, opts.dur || (dbl ? 460 : 330)).then(() => {
      completeTurn(dir,t); return true;
    });
  }
  function leafFrame(a) {
    const lift = Math.sin(Math.abs(a)*Math.PI/180);
    return {
      transform: 'rotateY('+a+'deg) skewY('+lift*(a<0?-2:2)+'deg)',
      lift, shadow: 'scaleX('+(.45+.55*lift)+')'
    };
  }
  function setLeaf(leaf,a) {
    const frame=leafFrame(a), shade=$('#rrShade');
    leaf.style.transform=frame.transform;
    if (!B.dragging) leaf.style.setProperty('--curl',frame.lift);
    shade.style.opacity=frame.lift*.65;
    shade.style.transform=frame.shadow;
  }
  async function animateLeaf(leaf,a0,a1,dur) {
    if (calm() || !leaf.animate) { setLeaf(leaf,a1); return; }
    // Run the leaf and shadow on the compositor without restyling the text each frame.
    const frames=Array.from({length:13},(_,i)=>leafFrame(a0+(a1-a0)*i/12));
    const timing={duration:dur,easing:'cubic-bezier(.26,.06,.24,1)',fill:'both'};
    setLeaf(leaf,a0);
    leaf.style.setProperty('--curl',.26);
    const page=leaf.animate(frames.map(f=>({transform:f.transform})),timing);
    const shadow=$('#rrShade').animate(frames.map(f=>({opacity:f.lift*.65,transform:f.shadow})),timing);
    try { await page.finished; }
    finally { setLeaf(leaf,a1); page.cancel(); shadow.cancel(); }
  }
  // Keep the text as HTML so it stays sharp at any magnification.
  let factor = 2, point;
  function moveLens({clientX:x, clientY:y, pointerType}) {
    if (!B.zoom || B.turning) return;
    point = {clientX:x, clientY:y, pointerType};
    const lens = $('#rrLens'), copy = lens.firstElementChild;
    lens.classList.remove('hidden');
    const w = lens.clientWidth, h = lens.clientHeight;
    const left = Math.max(6, Math.min(innerWidth-w-10, x-w/2));
    const top = Math.max(58, Math.min(innerHeight-h-64, y-(pointerType==='touch' ? h+26 : h/2)));
    lens.style.transform = 'translate('+left+'px,'+top+'px)';
    // Rasterize at double resolution before applying the camera perspective.
    copy.style.transform = `translate(${w/4}px,${h/4}px) scale(${factor/2}) translate(${-x}px,${-y}px) ` + $('#rrBook').style.transform;
  }
  function refreshLens() {
    const lens = $('#rrLens'), book = $('#rrBook'), copy = book.cloneNode(false);
    copy.removeAttribute('id');
    copy.style.zoom = 2;
    for (const page of [$('#rrL'), $('#rrR')]) {
      const child = page.cloneNode(true);
      child.removeAttribute('id'); copy.append(child);
    }
    lens.replaceChildren(copy);
    lens.style.background = book.style.getPropertyValue('--paper');
    const r = $('#rrL').getBoundingClientRect();
    moveLens({clientX:r.left+r.width/2, clientY:r.top+r.height/2});
  }
  function zoom(on) {
    B.zoom = on;
    $('#rrZoom').setAttribute('aria-pressed', String(on));
    $('#rrZoom').classList.toggle('on', on);
    $('#rrScale').classList.toggle('hidden', !on);
    $('#rrBook').classList.toggle('zooming', on);
    if (on) refreshLens();
    else { $('#rrLens').classList.add('hidden'); $('#rrLens').replaceChildren(); }
  }
  function changeFactor(delta) {
    factor = Math.max(1.5, Math.min(4, factor+delta));
    $('#rrFactor').textContent = factor+'×';
    $('#rrMinus').disabled = factor === 1.5;
    $('#rrPlus').disabled = factor === 4;
    if (point) moveLens(point);
  }

  // drag a page corner with the mouse or a finger
  function bindDrag() {
    const book = $('#rrBook'); let d = null;
    book.addEventListener('pointerdown', e => {
      if (B.turning || !e.isPrimary || e.button > 0) return;
      if (B.zoom) { if (e.isPrimary) book.setPointerCapture(e.pointerId); moveLens(e); return; }
      B.touching=true;
      const r = book.getBoundingClientRect(), right = e.clientX > r.left + r.width / 2;
      d = { x: e.clientX, y: e.clientY, dir: two() ? (right ? 1 : -1) : (right ? 1 : -1), w: two() ? r.width / 2 : r.width, started: false, t: performance.now() };
      // press and hold a word: dictionary card instead of a page turn
      const dd0 = d; d.hold = setTimeout(() => { if (d === dd0 && !d.started && window.Dict) { d.lookup = Dict.at(d.x, d.y, lookupOpts()); } }, 450);
      try { book.setPointerCapture(e.pointerId); } catch (_) {}
    });
    book.addEventListener('pointermove', e => {
      if (B.zoom) return e.isPrimary && moveLens(e);
      if (!d) return; const dx = e.clientX - d.x;
      if (!d.started && Math.abs(dx) > 10) {
        clearTimeout(d.hold); if (d.lookup) return;
        const t = target(d.dir); if (!t) { B.touching=false; d = null; return; }
        d.started = true; B.dragging = true; prepDrag(d.dir,t);
      }
      if (d.started) { const k = Math.max(0, Math.min(1, -dx * d.dir / d.w)); d.k = k; const leaf = $('#rrLeaf'); const dbl = two(); setLeaf(leaf, dbl ? (d.dir > 0 ? -180 * k : 180 * k) : (d.dir > 0 ? -90 * k : -90 * (1 - k))); }
    });
    const end = e => {
      if (!e.isPrimary) return;
      B.touching=false;
      if (!d) return; const dd = d; d = null; B.dragging = false;
      clearTimeout(dd.hold); if (dd.lookup) return;
      if (!dd.started) { if (e.type==='pointerup' && performance.now() - dd.t < 500 && !window.getSelection().toString()) turn(dd.dir); return; }
      const dbl = two(), k = dd.k || 0, leaf = $('#rrLeaf');
      const cur = dbl ? (dd.dir > 0 ? -180 * k : 180 * k) : (dd.dir > 0 ? -90 * k : -90 * (1 - k));
      if (e.type==='pointerup' && k > .3) { B.turning = false; finishDrag(dd.dir, cur); }
      else {
        const back = dbl || dd.dir > 0 ? 0 : -90;
        animateLeaf(leaf,cur,back,100+200*k).then(()=>{
          // A cancelled drag keeps the same reading location and bookmarks.
          if (dbl || dd.dir>0) landPage(dbl && dd.dir>0?'#rrR':'#rrL','#rrLeafF');
          leaf.style.display='none';
          B.flipping=B.turning=false;
        });
      }
    };
    book.addEventListener('pointerup', end); book.addEventListener('pointercancel', end);
    book.addEventListener('contextmenu', e => { if (!window.Dict) return; e.preventDefault(); if (d?.started) return;
      if (d) { clearTimeout(d.hold); d = null; B.touching = false; } Dict.at(e.clientX, e.clientY, lookupOpts()); });
  }
  function lookupOpts() { return { from: (B.book && B.book.lang) || 'en', bookId: B.book && B.book.id }; }
  function prepDrag(dir,t) {
    window.Room?.finishEntry();
    B.flipping = B.turning = true;
    const leaf = $('#rrLeaf'), fr = $('#rrLeafF'), bk = $('#rrLeafB'), L = $('#rrL'), Rt = $('#rrR'), dbl = two();
    leaf.className = 'rr-leaf ' + (dbl ? (dir > 0 ? 'nextD' : 'prevD') : (dir > 0 ? 'nextS' : 'prevS'));
    if (dbl) { if (dir > 0) { renderPage(fr, B.ch, B.page + 1, 'R'); renderPage(bk, t.ch, t.page, 'L'); renderPage(Rt, t.ch, t.page + 1, 'R'); } else { renderPage(fr, B.ch, B.page, 'L'); renderPage(bk, t.ch, t.page + 1, 'R'); renderPage(L, t.ch, t.page, 'L'); } }
    else {
      if (dir>0) {
        fr.className=L.className;
        fr.replaceChildren(...L.childNodes);
        renderPage(L,t.ch,t.page,'S');
      } else renderPage(fr,t.ch,t.page,'S');
      bk.textContent=''; bk.className='rr-pg back blank';
    }
    leaf.style.setProperty('--curl',.26);
    fr.classList.add('face', 'front'); bk.classList.add('face', 'back'); leaf.style.display = 'block'; B.dragT = t;
  }
  function landPage(dest,src) {
    const page=$(dest), source=$(src);
    page.classList.toggle('blank',source.classList.contains('blank'));
    page.replaceChildren(...source.childNodes);
  }
  function completeTurn(dir,t) {
    const dbl=two();
    // The landing page is already laid out on the moving leaf.
    if (dbl || dir<0) landPage(dbl && dir<0?'#rrR':'#rrL',dbl?'#rrLeafB':'#rrLeafF');
    B.ch=t.ch; B.page=t.page;
    $('#rrLeaf').style.display='none';
    B.flipping=B.turning=false;
    afterPaint();
  }
  function finishDrag(dir, cur) {
    const leaf = $('#rrLeaf'), dbl = two(), t = B.dragT; B.turning = true;
    const to = dbl ? (dir > 0 ? -180 : 180) : (dir > 0 ? -90 : 0);
    animateLeaf(leaf,cur,to,Math.max(100,300*Math.abs(to-cur)/(dbl?180:90))).then(()=>completeTurn(dir,t));
  }

  // ---------- placing the book: on the 3D desk, or in front ----------
  function place() {
    const book = $('#rrBook'), layer = $('#rrLayer');
    if (!B.open || B.walking) return;
    const dbl = two(); const w = dbl ? PW * 2 : PW;
    if (isDesk() && window.Room && Room.ready) {
      const e = Room.bookMatrix(PW * 2, PH);
      layer.classList.remove('flat');
      if (!e) { book.style.visibility = 'hidden'; return; }
      book.style.visibility = ''; book.style.transform = 'matrix3d(' + Array.from(e, v => +v.toFixed(8)).join(',') + ')';
    } else {
      layer.classList.add('flat');
      // the book rests low in the frame so the window stays visible above it
      const vw = innerWidth, vh = innerHeight, focus = B.s.view === 'window', portrait = vh > vw;
      const hFrac = focus ? (portrait ? .36 : .34) : (portrait ? .56 : .48), wFrac = focus ? .46 : (portrait ? .96 : .62);
      const sc = Math.min(vw * wFrac / w, vh * hFrac / PH, focus ? .7 : 1.3);
      const x = (vw - w * sc) / 2, y = vh - 62 - PH * sc;
      book.style.visibility = ''; book.style.transform = `translate(${x}px,${y}px) scale(${sc})`;
    }
    if (B.zoom && point) moveLens(point);
  }

  // ---------- settings panel ----------
  const W = () => window.Room ? Room.WEATHER : {}, SC = () => window.Room ? Room.SCENERY : {};
  const SWATCH = { sunny: '#f2c94c', rainy: '#5b7186', snowy: '#dfe7ee', storm: '#2f3442', foggy: '#a8adb2', sunset: '#e8794a', night: '#1c2340', spring: '#f2b8cf', autumn: '#c8642a', breeze: '#5bb4d4',
    mountains: '#6f8a4c', ocean: '#2b6a8a', japanese: '#b8322a', cabin: '#3f5530', city: '#4a5260', town: '#d9b98f', snowpeaks: '#e4eaee', lake: '#1d3b4a', space: '#2a1a4a', fantasy: '#7a5ab0' };
  function chips(id, items, cur) { return `<div class="rr-chips" data-k="${id}">` + Object.entries(items).map(([k, v]) => `<button data-v="${k}" aria-pressed="${k === cur}"><i style="background:${SWATCH[k] || 'var(--gold)'}"></i>${esc(v.name || v)}</button>`).join('') + '</div>'; }
  function settingsHTML() {
    const s = B.s, env = window.Room && Room.ready ? Room.env() : {};
    const timeLabel = h => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
    const A = window.RoomAudio ? RoomAudio.CHANNELS : [];
    return `
      <div class="rr-sh"><h3>Reading room</h3><button class="btn icon ghost" data-x aria-label="Close settings">✕</button></div>
      <section><h4>Room</h4>${chips('kind', window.Room ? Room.KINDS : { study: { name: 'Reading study' } }, s.kind || 'study')}${(window.Room && Room.KINDS[s.kind] && Room.KINDS[s.kind].note) ? `<p class="rr-note">${esc(Room.KINDS[s.kind].note)} · tap the cat to pet it.</p>` : ''}
        ${window.CustomRoom ? `<div class="rr-bld-row"><button class="btn" data-build="new">＋ Create room</button>${window.Room && Room.KINDS[s.kind] && Room.KINDS[s.kind].custom ? `<button class="btn" data-build="edit">✎ Edit “${esc(Room.KINDS[s.kind].name)}”</button>` : ''}</div>` : ''}</section>
      ${s.kind==='study'?`<section><h4>Study style</h4>${chips('interior', INTERIORS, s.interior)}</section>`:''}
      <p class="rr-note">Tap the ornament on the windowsill to animate it.</p>
      <section><h4>Position</h4><div class="rr-seg" data-k="mode"><button data-v="sitting" aria-pressed="${s.mode === 'sitting'}">Sitting</button><button data-v="standing" aria-pressed="${s.mode === 'standing'}">Standing</button></div></section>
      <section><h4>View</h4>${chips('view', VIEWS, s.view)}</section>
      ${s.kind==='study' && s.interior==='reef'?'':`<section><h4>Weather</h4>${chips('weather', W(), s.weather)}
        <label class="rr-sl">Intensity <input type="range" min="0" max="1" step=".05" value="${s.intensity}" data-k="intensity"><span>${Math.round(s.intensity * 100)}%</span></label></section>
      ${s.kind!=='study'||['study','tea'].includes(s.interior)?`<section><h4>Window</h4><div class="rr-seg" data-k="windowStyle" style="margin-bottom:8px"><button data-v="photo" aria-pressed="${s.windowStyle !== 'painted'}">Photo</button><button data-v="painted" aria-pressed="${s.windowStyle === 'painted'}">Painted 3D</button></div>${chips('scenery', SC(), s.scenery)}${s.windowStyle !== 'painted' ? (env.photo ? `<p class="rr-note">Photo: ${esc(env.photoName)} (Poly Haven, CC0)</p>` : `<p class="rr-note">This view has no photo, so it is drawn in 3D.</p>`) : ''}${env.note ? `<p class="rr-note">${esc(env.note)}</p>` : ''}</section>
      `:''}
      <section><h4>Time of day</h4><label class="rr-sl">Time <input type="range" min="0" max="23.75" step=".25" value="${s.time}" data-k="time" ${env.timeLocked ? 'disabled' : ''}><span>${timeLabel(env.timeLocked ? env.time : s.time)}</span></label>${env.timeLocked ? `<div class="rr-note">Set by the “${esc(W()[s.weather].name)}” weather. Pick another weather to change the time.</div>` : ''}</section>
      `}
      <section><h4>Lighting</h4><label class="rr-sl">Room light <input type="range" min=".3" max="1.8" step=".05" value="${s.light}" data-k="light"><span>${Math.round(s.light * 100)}%</span></label>
        <div class="rr-tg"><label><input type="checkbox" data-k="lamp" ${s.lamp ? 'checked' : ''}> Desk lamp</label>${s.kind==='study' && ['reef','alpine'].includes(s.interior)?'':`<label><input type="checkbox" data-k="fire" ${s.fire ? 'checked' : ''}> Fireplace</label>`}</div></section>
      <section><h4>Book</h4>
        <div class="rr-row"><span>Paper</span><div class="rr-seg sm" data-k="paper">${Object.keys(PAPER).map(k => `<button data-v="${k}" aria-pressed="${s.paper === k}"><i style="background:${PAPER[k][0]}"></i>${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div></div>
        <div class="rr-row"><span>Cover</span><div class="rr-seg sm" data-k="cover">${Object.keys(COVER).map(k => `<button data-v="${k}" aria-pressed="${s.cover === k}" title="${k}"><i style="background:${COVER[k]}"></i></button>`).join('')}</div></div>
        <div class="rr-row"><span>Typeface</span><select data-k="font">${Object.keys(FONTS).map(k => `<option value="${k}" ${s.font === k ? 'selected' : ''}>${{ garamond: 'EB Garamond', literata: 'Literata', crimson: 'Crimson Pro', baskerville: 'Libre Baskerville' }[k]}</option>`).join('')}</select></div>
        <label class="rr-sl">Font size <input type="range" min="13" max="26" step="1" value="${s.size}" data-k="size"><span>${s.size}px</span></label>
        <label class="rr-sl">Line spacing <input type="range" min="1.25" max="2" step=".05" value="${s.leading}" data-k="leading"><span>${(+s.leading).toFixed(2)}</span></label>
        <div class="rr-row"><span>Pages</span><div class="rr-seg sm" data-k="layout"><button data-v="auto" aria-pressed="${s.layout === 'auto'}">Auto</button><button data-v="double" aria-pressed="${s.layout === 'double'}">Two</button><button data-v="single" aria-pressed="${s.layout === 'single'}">One</button></div></div></section>
      <section><h4>Ambient sound</h4>
        <div class="rr-tg"><label><input type="checkbox" data-k="soundOn" ${s.sound.on ? 'checked' : ''}> Sound on</label></div>
        <label class="rr-sl">Master <input type="range" min="0" max="1" step=".05" value="${s.sound.vol}" data-k="vol"><span>${Math.round(s.sound.vol * 100)}%</span></label>
        ${A.map(([k, label]) => `<label class="rr-sl sm">${label} <input type="range" min="0" max="1.5" step=".05" value="${s.sound.mix[k] ?? 1}" data-mix="${k}"><span>${Math.round((s.sound.mix[k] ?? 1) * 100)}%</span></label>`).join('')}
        <p class="muted" style="font-size:12px">Sounds follow the weather and window automatically; these sliders scale each one. All are synthesised live, no recordings.</p></section>`;
  }
  function renderSettings() { const p = $('#rrSet'); const st = p.scrollTop; p.innerHTML = settingsHTML(); p.scrollTop = st; }
  function bindSettings() {
    const p = $('#rrSet');
    p.addEventListener('click', e => {
      if (e.target.closest('[data-x]')) return toggleDrawer('#rrSet', false);
      const bb = e.target.closest('[data-build]'); if (bb) return openBuilder(bb.dataset.build === 'edit' ? B.s.kind : null);
      const b = e.target.closest('[data-v]'); if (!b) return; const k = b.parentElement.dataset.k; if (!k) return;
      if (k==='interior') {
        const interior=b.dataset.v;
        if (interior===B.s.interior) return;
        const {name,...preset}=INTERIORS[interior];
        const {weather,scenery,time,fire,windowStyle}=B.s;
        const study=B.s.interior==='study'?{weather,scenery,time,fire,windowStyle}:B.s.study;
        apply({interior,study,...(interior==='study'?study:{...preset,windowStyle:'photo'})});
      } else apply({ [k]: b.dataset.v });
      renderSettings();
    });
    p.addEventListener('input', e => {
      const t = e.target; if (t.dataset.mix) { B.s.sound.mix = { ...B.s.sound.mix, [t.dataset.mix]: +t.value }; t.nextElementSibling.textContent = Math.round(t.value * 100) + '%'; window.RoomAudio && RoomAudio.setMix(B.s.sound.mix); save(); return; }
      const k = t.dataset.k; if (!k) return;
      if (t.type === 'range') { const v = +t.value; if (k === 'vol') { B.s.sound.vol = v; RoomAudio && RoomAudio.setVolume(v); save(); } else apply({ [k]: v }, true); const lab = t.nextElementSibling; if (lab) lab.textContent = k === 'time' ? `${String(Math.floor(v)).padStart(2, '0')}:${String(Math.round((v % 1) * 60)).padStart(2, '0')}` : k === 'size' ? v + 'px' : k === 'leading' ? v.toFixed(2) : Math.round(v * 100) + '%'; }
    });
    p.addEventListener('change', e => {
      const t = e.target, k = t.dataset.k; if (!k) return;
      if (t.type === 'checkbox') { if (k === 'soundOn') setSound(t.checked); else apply({ [k]: t.checked }); }
      else if (t.tagName === 'SELECT') apply({ [k]: t.value });
      if (t.type === 'range' && ['size', 'leading'].includes(k)) relayout();
    });
  }
  let saveT, relayT;
  function flushSettings() {
    if (!saveT) return;
    clearTimeout(saveT); saveT = null;
    B.cb.settings?.({ ...B.s, sound: { ...B.s.sound } });
  }
  function save() { clearTimeout(saveT); saveT = setTimeout(flushSettings, 600); }
  addEventListener('pagehide', flushSettings);
  function apply(ch, live) {
    const prev = { ...B.s }; Object.assign(B.s, ch);
    const s = B.s;
    if (window.Room && Room.ready) {
      const view = s.view === 'window' ? 'front' : s.view;
      if (ch.kind) { clearTimeout(switching); $('#rrFade').classList.remove('on'); }
      if (ch.kind && ch.kind !== Room.kind && !live) { switchRoom(ch.kind); }
      else if (!ch.kind) Room.set({ kind: s.kind || 'study' });
      Room.set({ interior:s.interior, photo: s.windowStyle !== 'painted', mode: s.mode, layout: view, weather: s.weather, scenery: s.scenery, time: s.time, intensity: s.intensity, light: s.light, lamp: s.lamp, fire: s.fire });
      Room.setBookLook(PAPER[s.paper][0], COVER[s.cover]);
      ambience();
    }
    styleVars($('#rrBook'));
    if (['font', 'size', 'leading', 'layout', 'view'].some(k => prev[k] !== s[k])) {
      if (live && (ch.size != null || ch.leading != null)) { clearTimeout(relayT); relayT = setTimeout(relayout, 250); } else relayout();
    }
    if (ch.font) document.fonts.load(s.size+'px '+FONTS[s.font]).then(()=>{
      if (B.open && B.s.font===ch.font) { B.pages={}; relayout(); }
    }).catch(()=>{});
    if (ch.weather || ch.scenery || ch.windowStyle || ch.kind) setTimeout(renderSettings, 30);
    save();
  }
  function relayout() { if (!B.data) return; const loc = B.loc || locOf(B.ch, B.page); B.page = norm(findPage(loc.ch, loc.pi, loc.w)); show(); place(); }
  async function setSound(on) {
    B.s.sound.on = on;
    if (on && window.RoomAudio) { const ok = await RoomAudio.start(); if (!ok) { B.cb.toast && B.cb.toast('Sound is not supported in this browser.'); B.s.sound.on = false; } RoomAudio.setMix(B.s.sound.mix); RoomAudio.setVolume(B.s.sound.vol); RoomAudio.setMuted(false); ambience(); }
    else window.RoomAudio && RoomAudio.setMuted(true);
    $('#rrSound').classList.toggle('on', B.s.sound.on); $('#rrSound').setAttribute('aria-pressed', B.s.sound.on); save();
  }
  function ambience() { if (window.RoomAudio && window.Room && Room.ready) RoomAudio.setAuto(Room.ambience()); }

  function toggleDrawer(sel, force) { const d = $(sel); if (!d) return; const on = force ?? d.classList.contains('hidden'); if (on) ['#rrSet', '#rrToc', '#rrNotes', '#rrBuild'].forEach(x => x !== sel && $(x) && $(x).classList.add('hidden')); d.classList.toggle('hidden', !on); if (on && sel === '#rrNotes') renderNotes(); if (on && B.zoom) zoom(false); if (on && sel === '#rrSet') renderSettings(); if (on && sel === '#rrToc') renderToc(); }
  function renderToc() {
    const d = $('#rrToc');
    d.innerHTML = `<div class="rr-sh"><h3>Contents</h3><button class="btn icon ghost" data-x aria-label="Close contents">✕</button></div>` +
      B.data.chapters.map((c, i) => `<button data-ch="${i}" aria-current="${i === B.ch}">${esc(c.t)}</button>`).join('') +
      (B.marks.length ? `<h4>Bookmarks</h4>` + B.marks.map(m => `<button data-ch="${m.ch}" data-pi="${m.pi}" data-w="${m.w || 0}">❑ ${esc(m.label)}</button>`).join('') : '');
  }
  function go(ch, pi = 0, w = 0) { B.ch = Math.max(0, Math.min(B.data.chapters.length - 1, ch)); B.page = norm(findPage(B.ch, pi, w)); show(); }




  // ---------- room builder: design your own room, preview it live, save it to your account ----------
  const BLD = { id: null, cfg: null, name: '', isNew: false, prevKind: null, prevView: null, orig: null };
  function registerRooms() { if (!window.CustomRoom || !window.Room) return; for (const r of (B.cb.rooms ? B.cb.rooms() : [])) { window.RoomKinds = window.RoomKinds || {}; window.RoomKinds[r.id] = CustomRoom.make(r.cfg, r.name); } }
  function previewRoom() {
    Room.defineKind(BLD.id, CustomRoom.make(BLD.cfg, BLD.name || 'My room'));
    if (Room.kind !== BLD.id) Room.set({ kind: BLD.id });
    place();
  }
  function openBuilder(editId) {
    if (!window.CustomRoom || !window.Room || !Room.ready) return;
    const saved = editId && (B.cb.rooms ? B.cb.rooms() : []).find(r => r.id === editId);
    Object.assign(BLD, { isNew: !saved, id: saved ? saved.id : '__draft', cfg: { ...CustomRoom.DEFAULTS, ...(saved ? saved.cfg : {}) }, name: saved ? saved.name : '',
      prevKind: B.s.kind || 'study', prevView: B.s.view, orig: saved ? { cfg: { ...saved.cfg }, name: saved.name } : null });
    if (B.walking) walk(false);
    if (B.s.view !== 'wide') { B.s.view = 'wide'; Room.set({ layout: 'wide' }); }
    previewRoom(); renderBuilder(); toggleDrawer('#rrBuild', true);
  }
  function closeBuilder(saveIt) {
    if (saveIt) {
      const name = (BLD.name || '').trim() || 'My room';
      let id = BLD.id; if (BLD.isNew) { id = B.cb.newRoomId ? B.cb.newRoomId() : 'r_' + Date.now().toString(36); Room.removeKind('__draft'); }
      B.cb.saveRoom && B.cb.saveRoom({ id, name, cfg: { ...BLD.cfg } });
      Room.defineKind(id, CustomRoom.make(BLD.cfg, name)); B.s.kind = id; Room.set({ kind: id });
      B.cb.toast && B.cb.toast('Room “' + name + '” saved');
    } else {
      if (BLD.isNew) Room.removeKind('__draft'); else if (BLD.orig) Room.defineKind(BLD.id, CustomRoom.make(BLD.orig.cfg, BLD.orig.name));
      B.s.kind = BLD.prevKind; Room.set({ kind: BLD.prevKind });
    }
    if (BLD.prevView && BLD.prevView !== B.s.view) { B.s.view = BLD.prevView; const v = B.s.view === 'window' ? 'front' : B.s.view; Room.set({ layout: v }); }
    toggleDrawer('#rrBuild', false); BLD.id = null; relayout(); save();
  }
  function deleteRoom() {
    if (BLD.isNew) return closeBuilder(false);
    const d = $('#rrBuild [data-bd=del]'); if (!d.dataset.sure) { d.dataset.sure = 1; d.textContent = 'Tap again to delete'; return; }
    B.cb.deleteRoom && B.cb.deleteRoom(BLD.id); Room.removeKind(BLD.id);
    B.s.kind = 'study'; Room.set({ kind: 'study' }); toggleDrawer('#rrBuild', false); BLD.id = null;
    if (BLD.prevView && BLD.prevView !== B.s.view) { B.s.view = BLD.prevView; Room.set({ layout: B.s.view === 'window' ? 'front' : B.s.view }); }
    relayout(); save(); B.cb.toast && B.cb.toast('Room deleted');
  }
  function renderBuilder() {
    const O = CustomRoom.OPTIONS, c = BLD.cfg, hex = n => '#' + n.toString(16).padStart(6, '0');
    const field = (k, o) => {
      if (o.type === 'color') return `<div class="rr-row"><span>${esc(o.label)}</span><div class="rr-sw" data-bk="${k}">${Object.entries(o.choices).map(([v, col]) => `<button data-bv="${v}" aria-pressed="${c[k] === v}" title="${v}" aria-label="${esc(o.label)}: ${v}" style="background:${hex(col)}"></button>`).join('')}</div></div>`;
      if (o.type === 'bool') return `<div class="rr-row"><span>${esc(o.label)}</span><input type="checkbox" class="sw" data-bk="${k}" ${c[k] ? 'checked' : ''}></div>`;
      return `<div class="rr-row col"><span>${esc(o.label)}</span><div class="rr-seg sm" data-bk="${k}">${Object.entries(o.choices).map(([v, l]) => `<button data-bv="${v}" aria-pressed="${c[k] === v}">${esc(l)}</button>`).join('')}</div></div>`;
    };
    const group = (title, keys) => `<section><h4>${title}</h4>${keys.map(k => field(k, O[k])).join('')}</section>`;
    $('#rrBuild').innerHTML = `<div class="rr-sh"><h3>${BLD.isNew ? 'Create a room' : 'Edit room'}</h3><button class="btn icon ghost" data-bd="cancel" aria-label="Close without saving">✕</button></div>
      <label class="rr-bname">Name<input type="text" id="rrBName" maxlength="40" placeholder="My room" value="${esc(BLD.name)}"></label>
      ${group('Walls &amp; floor', ['wall', 'panel', 'floor'])}
      ${group('Fireplace', ['hearth'])}
      ${group('Furniture', ['seating', 'fabric', 'table', 'shelf', 'globe'])}
      ${group('Rug &amp; light', ['rug', 'rugColor', 'light', 'art'])}
      ${group('Windowsill', ['curio'])}
      ${group('Pet', ['cat'])}
      <div class="rr-bld-act"><button class="btn pri" data-bd="save">Save room</button><button class="btn" data-bd="cancel">Cancel</button>${BLD.isNew ? '' : '<button class="btn" data-bd="del">Delete</button>'}</div>
      <p class="rr-note">Changes show in the room right away. Reading, walking and the window view work the same in every room.</p>`;
  }
  function bindBuilder() {
    const d = $('#rrBuild');
    d.addEventListener('click', e => {
      const a = e.target.closest('[data-bd]'); if (a) { const k = a.dataset.bd; if (k === 'save') closeBuilder(true); else if (k === 'cancel') closeBuilder(false); else if (k === 'del') deleteRoom(); return; }
      const b = e.target.closest('[data-bv]'); if (!b) return; const k = b.parentElement.dataset.bk; if (!k) return;
      if(k==='curio' && B.s.view!=='front') { B.s.view='front'; Room.set({layout:'front'}); }
      if(k!=='curio' && B.s.view==='front') { B.s.view='wide'; Room.set({layout:'wide'}); }
      BLD.cfg[k] = b.dataset.bv; b.parentElement.querySelectorAll('[data-bv]').forEach(x => x.setAttribute('aria-pressed', x === b)); previewRoom();
    });
    d.addEventListener('change', e => { const k = e.target.dataset.bk; if (k && e.target.type === 'checkbox') { BLD.cfg[k] = e.target.checked; previewRoom(); } });
    d.addEventListener('input', e => { if (e.target.id === 'rrBName') BLD.name = e.target.value; });
  }

  // ---------- moving between rooms: fade out, swap the room, fade in ----------
  let switching = null;
  function switchRoom(kind) {
    if (!window.Room || !Room.ready) return;
    const f = $('#rrFade'); clearTimeout(switching);
    f.classList.add('on');
    switching = setTimeout(() => { Room.set({ kind }); place(); ambience(); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on'))); }, 360);
  }
  // ---------- the cover: opening and closing the book ----------
  function renderCover(el) {
    el.textContent = ''; el.className = 'rr-pg cover';
    el.style.setProperty('--cov', COVER[B.s.cover] || COVER.oxblood);
    el.innerHTML = `<div class="rr-cv"><div class="rr-cv-frame"><span class="rr-cv-orn">✦</span><h2>${esc(B.book.title)}</h2><i></i><p>${esc(B.book.author || '')}</p><span class="rr-cv-orn">✦</span></div></div>`;
  }
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  async function openingAnim() {
    if (calm()) return;
    B.turning = true;
    const leaf = $('#rrLeaf'), fr = $('#rrLeafF'), bk = $('#rrLeafB'), L = $('#rrL'), dbl = two();
    leaf.className = 'rr-leaf ' + (dbl ? 'nextD' : 'nextS');
    renderCover(fr); if (dbl) renderPage(bk, B.ch, B.page, 'L'); else { bk.textContent = ''; bk.className = 'rr-pg back blank'; }
    fr.classList.add('face', 'front'); bk.classList.add('face', 'back');
    if (dbl) L.style.visibility = 'hidden';
    setLeaf(leaf, 0); leaf.style.display = 'block';
    window.Sound && Sound.sfx('open');
    await new Promise(r => setTimeout(r, 450)); // let the reader see the closed cover first
    await animateLeaf(leaf, 0, -180, 1150);
    leaf.style.display = 'none'; L.style.visibility = ''; B.turning = false; show();
  }
  async function closingAnim() {
    if (calm() || B.walking) return;
    if (B.turning) await new Promise(r => { const t = setInterval(() => { if (!B.turning) { clearInterval(t); r(); } }, 40); });
    B.turning = true; zoom(false); toggleDrawer('#rrSet', false); toggleDrawer('#rrToc', false); toggleDrawer('#rrNotes', false);
    window.Sound && Sound.sfx('close');
    const leaf = $('#rrLeaf'), fr = $('#rrLeafF'), bk = $('#rrLeafB'), L = $('#rrL'), Rt = $('#rrR'), dbl = two();
    if (dbl) {
      leaf.className = 'rr-leaf prevD'; renderPage(fr, B.ch, B.page, 'L'); renderCover(bk);
      fr.classList.add('face', 'front'); bk.classList.add('face', 'back');
      setLeaf(leaf, 0); leaf.style.display = 'block'; L.style.visibility = 'hidden';
      await animateLeaf(leaf, 0, 180, 1000);
    } else {
      leaf.className = 'rr-leaf prevS'; renderCover(fr); bk.textContent = ''; bk.className = 'rr-pg back blank';
      fr.classList.add('face', 'front'); bk.classList.add('face', 'back');
      setLeaf(leaf, -180); leaf.style.display = 'block';
      await animateLeaf(leaf, -180, 0, 950);
    }
    Rt.style.visibility = 'hidden';
    await new Promise(r => setTimeout(r, 380));
    leaf.style.display = 'none'; L.style.visibility = Rt.style.visibility = ''; B.turning = false;
  }
  async function closeBook() { if (!B.open || B.closing) return; B.closing = true; try { await closingAnim(); } finally { B.closing = false; } close(); }

  // ---------- notes ----------
  const pageOf = n => n.ch === B.ch ? norm(findPage(n.ch, n.pi || 0, n.w || 0)) : -1;
  function notesHere() { const list = B.cb.notes ? B.cb.notes() : []; return list.filter(n => pageOf(n) === B.page); }
  function updateNoteBadge() { const n = notesHere().length, b = $('#rrNoteBtn'); if (!b) return; b.classList.toggle('on', n > 0); b.querySelector('sup').textContent = n ? n : ''; }
  function renderNotes() { // header + text box once; the list below refreshes on its own
    const d = $('#rrNotes'), loc = B.loc || locOf(B.ch, B.page), c = B.data.chapters[loc.ch];
    const where = c.t + ' — ' + (c.p[loc.pi] || '').split(/\s+/).slice(loc.w, loc.w + 8).join(' ').replace(/_/g, '') + '…';
    const keep = $('#rrNoteIn') ? $('#rrNoteIn').value : '';
    d.innerHTML = `<div class="rr-sh"><h3>Notes</h3><button class="btn icon ghost" data-x aria-label="Close notes">✕</button></div>
      <p class="rr-note" id="rrNoteWhere" style="margin:0 0 6px">On this page: ${esc(where)}</p>
      <textarea id="rrNoteIn" maxlength="4000" placeholder="Write a note about this page…"></textarea>
      <button class="btn pri" id="rrNoteSave">Save note</button><div id="rrNoteList"></div>`;
    $('#rrNoteIn').value = keep; B.noteSig = null; renderNoteList();
  }
  function renderNoteList() {
    const box = $('#rrNoteList'); if (!box) return;
    const list = (B.cb.notes ? B.cb.notes() : []).slice().sort((a, b) => b.at - a.at);
    const sig = B.page + '|' + B.ch + '|' + list.map(n => n.id + n.at).join(','); if (sig === B.noteSig) return; B.noteSig = sig;
    box.innerHTML = `<h4>${list.length ? `All notes in this book · ${list.length}` : 'No notes in this book yet'}</h4>` +
      list.map(n => `<div class="rr-nitem${pageOf(n) === B.page ? ' here' : ''}"><small>${esc(n.chTitle || (B.data.chapters[n.ch] || {}).t || '')}</small><p>${esc(n.text)}</p>
        <div class="rr-nact"><button class="btn" data-go="${esc(n.id)}">Go to page</button><button class="btn" data-del="${esc(n.id)}" aria-label="Delete note">Delete</button></div></div>`).join('');
  }
  function bindNotes() {
    const d = $('#rrNotes');
    d.addEventListener('click', e => {
      if (e.target.closest('[data-x]')) return toggleDrawer('#rrNotes', false);
      if (e.target.closest('#rrNoteSave')) {
        const t = $('#rrNoteIn').value.trim(); if (!t) { $('#rrNoteIn').focus(); return; }
        const loc = B.loc || locOf(B.ch, B.page); B.cb.addNote && B.cb.addNote({ ch: loc.ch, pi: loc.pi, w: loc.w, chTitle: B.data.chapters[loc.ch].t, text: t });
        $('#rrNoteIn').value = ''; renderNoteList(); updateNoteBadge(); B.cb.toast && B.cb.toast('Note saved'); return;
      }
      const g = e.target.closest('[data-go]'); if (g) { const n = (B.cb.notes() || []).find(x => x.id === g.dataset.go); if (n) { go(n.ch, n.pi || 0, n.w || 0); renderNoteList(); if (innerWidth < 900) toggleDrawer('#rrNotes', false); } return; }
      const x = e.target.closest('[data-del]'); if (x) { B.cb.delNote && B.cb.delNote(x.dataset.del); renderNoteList(); updateNoteBadge(); }
    });
  }

  // ---------- quick text size ----------
  function typeSize(delta) { const v = Math.max(13, Math.min(26, (+B.s.size || 17) + delta)); if (v === +B.s.size) return; apply({ size: v }); $('#rrTypeV').textContent = v + 'px'; }

  // ---------- open / close ----------
  async function open(opts) {
    // The first AudioContext can take several frames to start on mobile.
    try { window.Sound?.prepareEffects?.(); } catch (e) { console.warn('Audio unavailable',e); }
    B.cb = opts.cb || {}; B.book = opts.book; B.data = opts.data; B.marks = opts.marks || []; B.pages = {};
    B.s = { ...DEFAULTS, ...(opts.settings || {}), sound: { ...DEFAULTS.sound, ...((opts.settings || {}).sound || {}) } };
    if (innerWidth < 760 && !(opts.settings && opts.settings.view)) B.s.view = 'front';
    const root = $('#rr'); root.classList.remove('hidden'); B.open = true;
    $('#rrTitle').textContent = B.book.title; $('#rrSub').textContent = B.book.author;
    styleVars($('#rrBook'));
    try { await Promise.race([document.fonts.load(B.s.size+'px '+FONTS[B.s.font]), new Promise(r => setTimeout(r, 1500))]); } catch (_) {}
    if (!B.open || B.book!==opts.book) return;
    if (window.Room) {
      registerRooms();
      if (!Room.ready) Room.init($('#rrGl'), { scenery:B.s.scenery, photo:B.s.windowStyle !== 'painted', quality: opts.quality || 'high', cb: { frame: place, flipping: () => B.flipping || B.touching, busy: () => B.turning || B.dragging || B.zoom } });
      apply({}); Room.snap(); Room.resize(); Room.start();
    } else { B.s.view = 'front'; }
    B.ch = Math.max(0, Math.min(B.data.chapters.length - 1, opts.ch || 0)); B.page = norm(findPage(B.ch, opts.pi || 0, opts.w || 0));
    show(); place();
    $('#rrTypeV').textContent = B.s.size + 'px';
    if (opts.animate !== false) openingAnim();
    if (window.Sound) {
      Sound.room = { label: 'Room sounds: rain, fire, wind', get on() { return !!B.s.sound.on; }, set: on => setSound(on) };
      Sound.onRoomSettings = () => { toggleDrawer('#rrSet', true); setTimeout(() => { const m = $('#rrSet [data-k=vol]'); m && m.scrollIntoView({ block: 'center' }); }, 60); };
    }
    try { if (!ILPrivacy.device.getItem('il_dict_hint')) { ILPrivacy.device.setItem('il_dict_hint', '1'); setTimeout(() => B.cb.toast && B.cb.toast('Tip: press and hold any word to see its translation'), 2600); } } catch (_) {}
    $('#rrSound').classList.toggle('on', false);
    if (B.s.sound.on) $('#rrHint').classList.remove('hidden'); // browsers need a click before sound can start
  }
  const walkInput = {keys:new Set(), x:0, z:0};
  function resetWalk() {
    walkInput.keys.clear(); walkInput.x=walkInput.z=0;
    $('#rrPad i').style.transform='';
  }
  function walk(on) {
    if (!window.Room?.ready || (B.turning && on)) return;
    zoom(false); resetWalk();
    toggleDrawer('#rrToc',false); toggleDrawer('#rrSet',false);
    B.walking=on;
    $('#rr').classList.toggle('walking',on);
    const btn=$('#rrWalk');
    btn.classList.toggle('on',on);
    btn.setAttribute('aria-pressed',String(on));
    btn.title=on?'К книге':'Ходить по комнате';
    btn.setAttribute('aria-label',btn.title);
    btn.querySelector('span').textContent=on?'К книге':'Ходить';
    walkInput.yaw=-.52; walkInput.pitch=-.13;
    const pageText = id => Array.from($(id).children, el => el.textContent).join(' ');
    const pages = [pageText('#rrL .rr-in'), two() ? pageText('#rrR .rr-in') : ''];
    Room.walk(on ? walkInput : null, pages);
    if (!on) place();
  }
  function bindWalk() {
    $('#rrWalk').onclick=()=>walk(!B.walking);
    const pad=$('#rrPad'), view=$('#rrGl');
    for (const el of [pad,view]) {
      let id=null, lastX, lastY;
      el.onpointerdown=e=>{
        if (!B.walking || id!==null || e.button!==0) return;
        el.setPointerCapture(id=e.pointerId);
        lastX=e.clientX; lastY=e.clientY;
        if (el===pad) el.onpointermove(e);
      };
      el.onpointermove=e=>{
        if (!B.walking || e.pointerId!==id) return;
        if (el===pad) {
          const r=pad.getBoundingClientRect(), x=e.clientX-r.left-r.width/2, y=e.clientY-r.top-r.height/2;
          const length=Math.max(34,Math.hypot(x,y));
          walkInput.x=x/length; walkInput.z=-y/length;
          pad.firstElementChild.style.transform='translate('+34*x/length+'px,'+34*y/length+'px)';
        } else {
          walkInput.yaw-=(e.clientX-lastX)*.005;
          walkInput.pitch=Math.max(-1.38,Math.min(1.38,walkInput.pitch-(e.clientY-lastY)*.005));
          lastX=e.clientX; lastY=e.clientY;
          walkInput.changed=true;
        }
      };
      el.onlostpointercapture=e=>{
        if (id!==e.pointerId) return;
        id=null;
        if (el===pad) { walkInput.x=walkInput.z=0; pad.firstElementChild.style.transform=''; }
      };
    }
    addEventListener('blur',resetWalk);
    addEventListener('keyup',e=>walkInput.keys.delete(e.code));
    addEventListener('keydown',e=>{
      // keys typed into a text field or the Ask window are not walking keys
      if (!B.walking || (e.target.closest && e.target.closest('input,textarea,select,#askWin'))) return;
      if (e.key==='Escape') walk(false);
      else if (/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)) walkInput.keys.add(e.code);
      else return;
      e.preventDefault(); e.stopImmediatePropagation();
    },true);
  }

  function close() {
    B.touching=false;
    if (B.walking) walk(false);
    if (BLD.id) { try { closeBuilder(false); } catch (_) {} }
    if (!B.open) return; flushSettings(); B.open = false;
    $('#rr').classList.add('hidden'); toggleDrawer('#rrSet', false); toggleDrawer('#rrToc', false); toggleDrawer('#rrNotes', false); $('#rrType').classList.add('hidden');
    window.Room && Room.stop(); window.RoomAudio && RoomAudio.stop();
    if (window.Sound) { Sound.room = null; Sound.onRoomSettings = null; Sound.close(); }
    zoom(false);
    B.cb.close && B.cb.close();
  }
  function bind() {
    // One seamless paper tile for the spread, turning leaves and magnifier.
    const tile=document.createElement('canvas'); tile.width=tile.height=128;
    const g=tile.getContext('2d');
    for(let i=0;i<3500;i++){
      g.fillStyle=i%2?'#72471407':'#ffffff05';
      g.fillRect(Math.random()*128,Math.random()*128,1+Math.random()*2,1);
    }
    $('#rr').style.setProperty('--grain','url('+tile.toDataURL()+')');
    bindDrag(); bindSettings(); bindWalk();
    changeFactor(0);
    $('#rrZoom').onclick = () => {
      if (B.turning) return;
      toggleDrawer('#rrSet', false); toggleDrawer('#rrToc', false);
      zoom(!B.zoom);
    };
    $('#rrMinus').onclick = () => changeFactor(-.5);
    $('#rrPlus').onclick = () => changeFactor(.5);
    $('#rrBack').onclick = closeBook;
    bindNotes(); bindBuilder();
    $('#rrNoteBtn').onclick = () => toggleDrawer('#rrNotes');
    $('#rrTypeBtn').onclick = e => { e.stopPropagation(); $('#rrType').classList.toggle('hidden'); $('#rrTypeV').textContent = B.s.size + 'px'; };
    $('#rrTypeMinus').onclick = () => typeSize(-1); $('#rrTypePlus').onclick = () => typeSize(1);
    addEventListener('pointerdown', e => { if (!e.target.closest('#rrType,#rrTypeBtn')) $('#rrType').classList.add('hidden'); }, true);
    $('#rrNext').onclick = () => turn(1); $('#rrPrev').onclick = () => turn(-1);
    $('#rrSetBtn').onclick = () => toggleDrawer('#rrSet');
    $('#rrTocBtn').onclick = () => toggleDrawer('#rrToc');
    $('#rrToc').onclick = e => { if (e.target.closest('[data-x]')) return toggleDrawer('#rrToc', false); const b = e.target.closest('[data-ch]'); if (!b) return; go(+b.dataset.ch, +(b.dataset.pi || 0), +(b.dataset.w || 0)); if (innerWidth < 900) toggleDrawer('#rrToc', false); };
    // ♪ opens the shared Music & sounds panel; its "Room sounds" switch drives this room's ambience
    $('#rrSound').onclick = () => { $('#rrHint').classList.add('hidden'); };
    $('#rrHint').onclick = () => { $('#rrHint').classList.add('hidden'); setSound(true); };
    $('#rrMark').onclick = () => {
      const loc = B.loc; const on = B.marks.filter(m => onSpread(m));
      if (on.length) { on.forEach(ex => B.cb.unmark && B.cb.unmark(ex)); B.marks = B.marks.filter(m => !on.includes(m)); }
      else { const c = B.data.chapters[loc.ch]; const label = c.t + ' — ' + c.p[loc.pi].split(/\s+/).slice(loc.w, loc.w + 9).join(' ').replace(/_/g, '') + '…'; const m = { ch: loc.ch, pi: loc.pi, w: loc.w, label }; B.marks.push(m); B.cb.mark && B.cb.mark(m); }
      show();
    };
    $('#rrAsk').onclick = () => B.cb.ask && B.cb.ask();
    $('#rrText').onclick = () => { const loc = B.loc; close(); B.cb.textView && B.cb.textView(loc); };
    addEventListener('keydown', e => {
      if (!B.open || B.walking || e.target.closest('input,textarea,select') || (e.key === ' ' && e.target.closest('button'))) return;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); turn(1); }
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); turn(-1); }
      else if (e.key === 'Escape') { if (B.zoom) return zoom(false); const chat = document.getElementById('chat'); if (chat && !chat.classList.contains('hidden')) return; if (!$('#rrSet').classList.contains('hidden')) toggleDrawer('#rrSet', false); else if (!$('#rrToc').classList.contains('hidden')) toggleDrawer('#rrToc', false); else if (!$('#rrNotes').classList.contains('hidden')) toggleDrawer('#rrNotes', false); else if (!$('#rrBuild').classList.contains('hidden')) closeBuilder(false); else closeBook(); }
      else if (e.key === 'b' || e.key === 'B') $('#rrMark').click();
      else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); toggleDrawer('#rrNotes'); }
      else if (e.key === 'Home') { e.preventDefault(); go(B.ch, 0, 0); }
      else if (e.key === 'End') { e.preventDefault(); B.page = norm(pagesOf(B.ch).length - 1); show(); }
      else if (e.key === '+' || e.key === '=') typeSize(1); else if (e.key === '-') typeSize(-1);
    });
    addEventListener('resize', () => { if (B.open) { window.Room && Room.resize(); if (B.zoom) zoom(false); if ($('#rrBook').classList.contains('single') === two()) relayout(); else place(); } });
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', bind) : bind();

  window.RoomBook = { open, close, closeBook, turn, go, refreshNotes() { if (B.open) { updateNoteBadge(); if (!$('#rrNotes').classList.contains('hidden')) renderNoteList(); } }, get state() { return { ch: B.ch, page: B.page, s: B.s, loc: B.loc, open: B.open, turning: B.turning }; }, setMarks(m) { B.marks = m; if (B.open) show(); }, DEFAULTS };
})();
