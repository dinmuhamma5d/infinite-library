// Infinite Library — Knowledge Universe (2D canvas force graph). Exposes window.Universe.
(function () {
  'use strict';
  const ROOMS = window.IL_ROOMS, BOOKS = window.IL_BOOKS.filter(b => !b.online);
  const SUBJ = ROOMS.filter(r => !['hall', 'personal'].includes(r.id));
  const U = { nodes: [], edges: [], byId: new Map(), cam: { x: 0, y: 0, k: .55 }, camT: null, hover: null, sel: null, cb: {}, cv: null, g: null, stars: [], running: false };

  function build() {
    const add = (n) => { U.nodes.push(n); U.byId.set(n.id, n); return n; };
    SUBJ.forEach((r, i) => { const a = i / SUBJ.length * Math.PI * 2 - Math.PI / 2; add({ id: 'r:' + r.id, type: 'room', label: r.name.replace(' Library', '').replace(' and Creativity', ' & Creativity'), room: r, x: Math.cos(a) * 760, y: Math.sin(a) * 760, r: 26, color: r.color }); });
    const concepts = new Map(), authors = new Map(); const CC = {}; BOOKS.forEach(b => b.concepts.forEach(c => CC[c] = (CC[c] || 0) + 1));
    BOOKS.forEach((b, i) => {
      const rn = U.byId.get('r:' + b.room);
      const n = add({ id: 'b:' + b.id, type: 'book', label: b.title, book: b, x: rn.x + (Math.random() - .5) * 120, y: rn.y + (Math.random() - .5) * 120, r: 9, color: rn.color });
      U.edges.push([n, rn, 'subject']);
      if (!authors.has(b.author)) authors.set(b.author, add({ id: 'a:' + b.author, type: 'author', label: b.author, x: n.x + 30, y: n.y + 30, r: 7, color: '#b7a6d6' }));
      U.edges.push([n, authors.get(b.author), 'author']);
      b.concepts.forEach(c => { if (CC[c] < 2) return; if (!concepts.has(c)) concepts.set(c, add({ id: 'c:' + c, type: 'concept', label: c, x: n.x * .6, y: n.y * .6, r: 4.5, color: '#efe6d4' })); U.edges.push([n, concepts.get(c), 'concept']); });
    });
    U.nodes.forEach(n => { n.vx = 0; n.vy = 0; n.nb = new Set(); });
    U.edges.forEach(([a, b]) => { a.nb.add(b); b.nb.add(a); });
    U.nodes.filter(n => n.type === 'concept').forEach(n => { n.r = 3.5 + n.nb.size * 1.2; });
    for (let it = 0; it < 360; it++) step(1 - it / 380);
    for (let i = 0; i < 260; i++) U.stars.push([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 1.2 + .2, Math.random()]);
  }
  function step(alpha) {
    const N = U.nodes;
    for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) {
      const a = N[i], b = N[j]; let dx = b.x - a.x, dy = b.y - a.y; let d2 = dx * dx + dy * dy + .01;
      const rep = (a.type === 'room' && b.type === 'room' ? 90000 : 2600) / d2; const d = Math.sqrt(d2);
      dx /= d; dy /= d; a.vx -= dx * rep; a.vy -= dy * rep; b.vx += dx * rep; b.vy += dy * rep;
    }
    for (const [a, b, kind] of U.edges) {
      const L = kind === 'subject' ? 120 : kind === 'author' ? 50 : 150, s = kind === 'concept' ? .006 : .02;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - L) * s;
      a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f;
    }
    for (const n of N) {
      if (n.type === 'room') { const d = Math.hypot(n.x, n.y) || 1; n.vx += (n.x / d * 760 - n.x) * .02; n.vy += (n.y / d * 760 - n.y) * .02; }
      n.vx -= n.x * .0008; n.vy -= n.y * .0008;
      n.x += Math.max(-30, Math.min(30, n.vx * alpha)); n.y += Math.max(-30, Math.min(30, n.vy * alpha)); n.vx *= .55; n.vy *= .55;
    }
  }

  const W2S = (x, y) => [(x - U.cam.x) * U.cam.k + U.cv.clientWidth / 2, (y - U.cam.y) * U.cam.k + U.cv.clientHeight / 2];
  const S2W = (x, y) => [(x - U.cv.clientWidth / 2) / U.cam.k + U.cam.x, (y - U.cv.clientHeight / 2) / U.cam.k + U.cam.y];

  function draw(t) {
    const cv = U.cv, g = U.g, w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bg = g.createRadialGradient(w * .5, h * .45, 0, w * .5, h * .5, Math.max(w, h) * .8); bg.addColorStop(0, '#15101a'); bg.addColorStop(1, '#060508');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (const [sx, sy, sr, tw] of U.stars) { const x = ((sx * 1400 - U.cam.x * .15) % w + w) % w, y = ((sy * 1400 - U.cam.y * .15) % h + h) % h; g.globalAlpha = .25 + .35 * Math.sin(t / 1200 + tw * 20) ** 2; g.fillStyle = '#efe6d4'; g.fillRect(x, y, sr, sr); }
    g.globalAlpha = 1;
    const focus = U.hover || U.sel; const lit = focus ? new Set([focus, ...focus.nb]) : null;
    // region halos
    for (const n of U.nodes) if (n.type === 'room') { const [x, y] = W2S(n.x, n.y); const R = 300 * U.cam.k; const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, hexA(n.color, .10)); gr.addColorStop(1, hexA(n.color, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
    // edges
    for (const [a, b, kind] of U.edges) {
      const on = lit && lit.has(a) && lit.has(b) && (a === focus || b === focus);
      g.strokeStyle = on ? 'rgba(232,200,130,.85)' : kind === 'concept' ? 'rgba(212,168,87,.10)' : 'rgba(212,168,87,.22)';
      if (lit && !on) g.strokeStyle = 'rgba(212,168,87,.05)';
      g.lineWidth = on ? 1.6 : 1; const [x1, y1] = W2S(a.x, a.y), [x2, y2] = W2S(b.x, b.y);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
    // nodes
    for (const n of U.nodes) {
      const [x, y] = W2S(n.x, n.y); if (x < -60 || y < -60 || x > w + 60 || y > h + 60) continue;
      const dim = lit && !lit.has(n); g.globalAlpha = dim ? .25 : 1;
      const r = n.r * Math.max(.6, Math.min(1.8, U.cam.k * 1.4));
      if (n.type === 'room') { g.fillStyle = n.color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(240,220,170,.7)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r + 6, 0, 7); g.stroke(); }
      else if (n.type === 'book') { g.fillStyle = n.color; g.fillRect(x - r * .75, y - r, r * 1.5, r * 2); g.strokeStyle = '#e9cf93'; g.lineWidth = 1; g.strokeRect(x - r * .75, y - r, r * 1.5, r * 2); }
      else if (n.type === 'author') { g.fillStyle = n.color; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-r * .7, -r * .7, r * 1.4, r * 1.4); g.restore(); }
      else { g.fillStyle = '#efe6d4'; g.beginPath(); g.arc(x, y, r * .7, 0, 7); g.fill(); }
      if (n === U.sel) { g.strokeStyle = '#f3dfae'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r + 10, 0, 7); g.stroke(); }
      const showLabel = n.type === 'room' || n === focus || (lit && lit.has(n)) || (n.type === 'book' && U.cam.k > .75) || (n.type !== 'book' && U.cam.k > 1.1);
      if (showLabel) {
        g.font = n.type === 'room' ? '600 15px Cinzel, Georgia, serif' : n.type === 'book' ? 'italic 14px "EB Garamond", Georgia, serif' : '12px Inter, sans-serif';
        g.fillStyle = n.type === 'room' ? '#f3dfae' : n.type === 'concept' ? '#cdbfa6' : '#efe6d4'; g.textAlign = 'center';
        const lab = n.label.length > 34 ? n.label.slice(0, 32) + '…' : n.label;
        g.fillText(lab, x, y + r + (n.type === 'room' ? 24 : 15));
      }
    }
    g.globalAlpha = 1;
  }
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; }

  function loop(t) {
    if (!U.running) return; requestAnimationFrame(loop);
    if (U.camT) { const c = U.camT, k = Math.min(1, (t - c.t0) / 700), e = 1 - Math.pow(1 - k, 3); U.cam.x = c.x0 + (c.x - c.x0) * e; U.cam.y = c.y0 + (c.y - c.y0) * e; U.cam.k = c.k0 + (c.k - c.k0) * e; if (k >= 1) U.camT = null; }
    draw(t);
  }
  function flyTo(x, y, k) { U.camT = { t0: performance.now(), x0: U.cam.x, y0: U.cam.y, k0: U.cam.k, x, y, k: k || U.cam.k }; }
  function nodeAt(sx, sy) { const [wx, wy] = S2W(sx, sy); let best = null, bd = 1e9; for (const n of U.nodes) { const d = Math.hypot(n.x - wx, n.y - wy) * U.cam.k; const r = Math.max(10, n.r * Math.max(.6, Math.min(1.8, U.cam.k * 1.4)) + 6); if (d < r && d < bd) { best = n; bd = d; } } return best; }

  function bind() {
    const cv = U.cv; const ptrs = new Map(); let drag = null, pinch = null, moved = 0;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; U.camT = null; if (ptrs.size === 1) drag = [e.clientX, e.clientY]; if (ptrs.size === 2) { const p = [...ptrs.values()]; pinch = { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), k: U.cam.k }; drag = null; } });
    cv.addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect();
      if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && ptrs.size === 2) { const p = [...ptrs.values()]; const d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); U.cam.k = Math.max(.2, Math.min(4, pinch.k * d / pinch.d)); moved = 99; return; }
      if (drag) { const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; moved += Math.abs(dx) + Math.abs(dy); U.cam.x -= dx / U.cam.k; U.cam.y -= dy / U.cam.k; drag = [e.clientX, e.clientY]; cv.style.cursor = 'grabbing'; return; }
      const n = nodeAt(e.clientX - r.left, e.clientY - r.top); if (n !== U.hover) { U.hover = n; cv.style.cursor = n ? 'pointer' : 'grab'; }
    });
    const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) { if (drag && moved < 6) { const r = cv.getBoundingClientRect(); select(nodeAt(e.clientX - r.left, e.clientY - r.top)); } drag = null; cv.style.cursor = 'grab'; } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', () => { U.hover = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); const sx = e.clientX - r.left, sy = e.clientY - r.top; const [wx, wy] = S2W(sx, sy); U.cam.k = Math.max(.2, Math.min(4, U.cam.k * Math.exp(-e.deltaY * .0015))); const [wx2, wy2] = S2W(sx, sy); U.cam.x += wx - wx2; U.cam.y += wy - wy2; }, { passive: false });
  }
  function select(n) { U.sel = n; if (n) flyTo(n.x, n.y, Math.max(U.cam.k, n.type === 'room' ? 1.0 : 1.3)); U.cb.select && U.cb.select(n); }

  window.Universe = {
    init(cv, cb) { U.cv = cv; U.g = cv.getContext('2d'); U.cb = cb || {}; build(); bind(); },
    start() { if (U.running) return; U.running = true; requestAnimationFrame(loop); },
    stop() { U.running = false; },
    zoom(f) { flyTo(U.cam.x, U.cam.y, Math.max(.2, Math.min(4, U.cam.k * f))); },
    reset() { U.sel = null; U.cb.select && U.cb.select(null); flyTo(0, 0, Math.min(U.cv.clientWidth / 2000, U.cv.clientHeight / 1850)); },
    focus(id) { const n = U.byId.get(id); if (n) select(n); },
    find(q) { q = q.toLowerCase().trim(); if (!q) return null; return U.nodes.find(n => n.label.toLowerCase() === q) || U.nodes.find(n => n.label.toLowerCase().startsWith(q)) || U.nodes.find(n => n.label.toLowerCase().includes(q)); },
    nodes: () => U.nodes, get sel() { return U.sel; }, _U: U
  };
})();
