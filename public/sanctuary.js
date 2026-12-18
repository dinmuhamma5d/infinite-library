// The Eternal Sanctuary: the chambers of Aethelia, Keeper of Time, behind the west door of Forbidden.
// Built the first time a visitor walks in (forbidden.js asks for it), then kept. The statue is the
// visitor-supplied model, loaded as it is (only compressed), never changed.
(function () {
'use strict';
async function create(ctx) {
  const T = ctx.T, R = ctx.R, P = ctx.P, MOT = ctx.MOT, REDUCED = ctx.REDUCED, L2 = ctx.L2, val = v => typeof v === 'function' ? v() : v;
  const $ = id => document.getElementById(id), esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const [{ MeshoptDecoder }, { mergeGeometries }] = await Promise.all([import('three/addons/libs/meshopt_decoder.module.js'), import('three/addons/utils/BufferGeometryUtils.js')]);
  const GLTFLoader = window.THREE_ADDONS.GLTFLoader;
  const S = new T.Scene(); S.background = new T.Color(0x06050a); S.fog = new T.FogExp2(0x0c0a12, .018); S.environment = ctx.env;
  if (!$('fbDlg')) ctx.root.insertAdjacentHTML('beforeend', DLG_HTML);
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const rr = (a, b) => a + (b - a) * rnd();
const TAU = Math.PI * 2;
const polar = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r]; // a = 0 is north (−z), π is south (+z), where the visitor enters
function canvasTex(w, h, draw, rep, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
// the sanctuary's own script
function glyph(g, x, y, s, k) { let sd = k * 97 + 13; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.save(); g.translate(x, y); g.beginPath(); const n = 2 + (r() * 3 | 0); g.moveTo(0, -s); g.lineTo(0, s * (r() > .5 ? 1 : .4));
  for (let i = 0; i < n; i++) { const t = r(), yy = -s + r() * 2 * s, xx = (r() - .5) * s * 1.4;
    if (t < .35) { g.moveTo(0, yy); g.lineTo(xx, yy + (r() - .5) * s); } else if (t < .6) { g.moveTo(xx + s * .25, yy); g.arc(xx, yy, s * .25, 0, TAU); } else if (t < .8) { g.moveTo(-s * .5, yy); g.lineTo(s * .5, yy); } else { g.moveTo(xx, yy); g.quadraticCurveTo(xx + s * .6, yy - s * .5, xx, yy - s); } }
  g.stroke(); g.restore(); }
function veins(g, w, h, n, col, a) { for (let i = 0; i < n; i++) { g.strokeStyle = col; g.globalAlpha = rnd() * a; g.lineWidth = rr(.5, 2.2); g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y);
  for (let k = 0; k < 9; k++) { x += rr(-60, 60); y += rr(-60, 60); g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }

// ---------- textures ----------
const TX = {};
TX.marble = canvasTex(1024, 1024, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#e9e1d3'); gr.addColorStop(1, '#d8ccb8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2200; i++) { const v = 200 + rnd() * 55 | 0; g.fillStyle = `rgba(${v},${v - 8},${v - 20},.25)`; g.fillRect(rnd() * w, rnd() * h, rr(1, 4), rr(1, 4)); } veins(g, w, h, 46, '#8d7f6a', .35); veins(g, w, h, 20, '#b89a60', .3); }, [2, 2]);
TX.wall = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#cbbfa9'; g.fillRect(0, 0, w, h); veins(g, w, h, 40, '#7c6e5a', .28);
  g.strokeStyle = 'rgba(80,64,44,.45)'; g.lineWidth = 3; for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 128) % 2 ? 0 : 128; x < w; x += 256) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 128); g.stroke(); } } }, [14, 4]);
TX.halo = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
// the floor: a clock of the ages in dark marble, with gold lines that light where the hand of light passes
const FLOOR_R = 19.6;
function floorDraw(g, w, lines) { const c = w / 2, K = c / FLOOR_R; // 1 m = K px
  if (!lines) { const gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, '#2a2430'); gr.addColorStop(.6, '#17131c'); gr.addColorStop(1, '#0e0b12'); g.fillStyle = gr; g.fillRect(0, 0, w, w);
    veins(g, w, w, 90, '#6d6276', .3); veins(g, w, w, 30, '#a08a5c', .18); return; }
  g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  const ring = (r, lw) => { g.lineWidth = lw; g.beginPath(); g.arc(c, c, r * K, 0, TAU); g.stroke(); };
  [[6.3, 3], [6.6, 1.5], [9.2, 2], [15.6, 3], [16.0, 1.5], [18.9, 2.5]].forEach(([r, lw]) => ring(r, lw));
  for (let m = 0; m < 60; m++) { const a = m / 60 * TAU, big = m % 5 === 0, r0 = 15.6, r1 = big ? 14.6 : 15.15; g.lineWidth = big ? 3 : 1.4; g.beginPath(); g.moveTo(c + Math.sin(a) * r0 * K, c - Math.cos(a) * r0 * K); g.lineTo(c + Math.sin(a) * r1 * K, c - Math.cos(a) * r1 * K); g.stroke(); }
  g.lineWidth = 2.4; for (let hh = 0; hh < 12; hh++) { const a = hh / 12 * TAU; g.save(); g.translate(c + Math.sin(a) * 17.4 * K, c - Math.cos(a) * 17.4 * K); g.rotate(a); glyph(g, 0, 0, 13, hh + 40); g.restore(); }
  // the timeline: a spiral from the first page to the last, with marks of what happened along it
  g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 900; i++) { const u = i / 900, a = u * TAU * 2.25, r = 6.9 + u * 7.6; const x = c + Math.sin(a) * r * K, y = c - Math.cos(a) * r * K; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.lineWidth = 1.6; for (let i = 1; i < 26; i++) { const u = i / 26, a = u * TAU * 2.25, r = 6.9 + u * 7.6; g.save(); g.translate(c + Math.sin(a) * r * K, c - Math.cos(a) * r * K); g.rotate(a); glyph(g, 0, -10, 6, i + 90); g.restore(); }
  for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; g.lineWidth = 1; g.beginPath(); g.moveTo(c + Math.sin(a) * 6.6 * K, c - Math.cos(a) * 6.6 * K); g.lineTo(c + Math.sin(a) * 9.2 * K, c - Math.cos(a) * 9.2 * K); g.stroke(); }
}
TX.floor = canvasTex(2048, 2048, (g, w) => floorDraw(g, w, false));
TX.floorL = canvasTex(2048, 2048, (g, w) => floorDraw(g, w, true), null, false);
TX.frieze = canvasTex(2048, 96, (g, w, h) => { g.fillStyle = '#1a140e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e6c47a'; g.lineWidth = 2.6; g.fillStyle = '#e6c47a';
  g.fillRect(0, 6, w, 3); g.fillRect(0, h - 9, w, 3); let k = 0; for (let x = 30; x < w - 20; x += 34) glyph(g, x, h / 2, 18, k++); }, [8, 1]);
function clockFace(size, opt = {}) { return canvasTex(size, size, (g, w) => { const c = w / 2;
  const gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, opt.c0 || '#1d2a52'); gr.addColorStop(1, opt.c1 || '#0b1028'); g.fillStyle = gr; g.beginPath(); g.arc(c, c, c, 0, TAU); g.fill();
  for (let i = 0; i < 180; i++) { g.fillStyle = `rgba(255,236,190,${rnd() * .7})`; g.beginPath(); g.arc(c + rr(-c, c) * .8, c + rr(-c, c) * .8, rr(.5, 2), 0, TAU); g.fill(); }
  g.strokeStyle = '#e8c77d'; g.fillStyle = '#e8c77d'; const ring = (r, lw) => { g.lineWidth = lw; g.beginPath(); g.arc(c, c, r * c, 0, TAU); g.stroke(); };
  [[.98, 6], [.9, 3], [.74, 2], [.3, 2], [.12, 3]].forEach(([r, lw]) => ring(r, lw));
  for (let m = 0; m < 60; m++) { const a = m / 60 * TAU, big = m % 5 === 0; g.lineWidth = big ? 6 : 2; g.beginPath(); g.moveTo(c + Math.sin(a) * c * .9, c - Math.cos(a) * c * .9); g.lineTo(c + Math.sin(a) * c * (big ? .82 : .86), c - Math.cos(a) * c * (big ? .82 : .86)); g.stroke(); }
  const NUM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  g.font = `600 ${w * .07 | 0}px Cinzel, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.save(); g.translate(c + Math.sin(a) * c * .64, c - Math.cos(a) * c * .64); g.rotate(a); g.fillText(NUM[k], 0, 0); g.restore(); }
  g.lineWidth = 3; for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; g.save(); g.translate(c + Math.sin(a) * c * .945, c - Math.cos(a) * c * .945); g.rotate(a); glyph(g, 0, 0, w * .014, k + 7); g.restore(); }
  // a star in the middle, as on old astronomical dials
  g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, r = (k % 2 ? .1 : .27) * c; g.lineTo(c + Math.sin(a) * r, c - Math.cos(a) * r); } g.closePath(); g.globalAlpha = .55; g.fill(); g.globalAlpha = 1;
  if (opt.crack) { g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 4; for (let k = 0; k < 9; k++) { g.beginPath(); let x = c, y = c; g.moveTo(x, y); const a = rnd() * TAU; for (let s = 0; s < 6; s++) { x += Math.sin(a + rr(-.5, .5)) * c * .17; y -= Math.cos(a + rr(-.5, .5)) * c * .17; g.lineTo(x, y); } g.stroke(); } }
}); }
TX.clock = clockFace(1024); TX.broken = clockFace(1024, { c0: '#3a2c22', c1: '#140e0a', crack: true }); TX.watch = clockFace(256, { c0: '#f2e6c8', c1: '#c9b48a' });
TX.page = canvasTex(256, 340, (g, w, h) => { g.fillStyle = '#f1e4c4'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(60,40,20,.55)'; for (let y = 26; y < h - 20; y += 13) { let x = 18; while (x < w - 20) { const l = rr(12, 40); g.fillRect(x, y, Math.min(l, w - 20 - x), 2.2); x += l + 6; } } }, null);
// seven runes for seven aspects of time, each drawn by hand from its idea
const RUNES = [
  { en: 'The Past', ru: 'Прошлое', d: (g, s) => { g.beginPath(); for (let i = 0; i < 160; i++) { const a = i / 160 * TAU * 2.6, r = s * (1 - i / 175); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); } },
  { en: 'The Present', ru: 'Настоящее', d: (g, s) => { g.beginPath(); g.arc(0, 0, s, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, s * .16, 0, TAU); g.fill(); g.beginPath(); g.moveTo(0, -s * 1.25); g.lineTo(0, -s * .55); g.moveTo(0, s * .55); g.lineTo(0, s * 1.25); g.stroke(); } },
  { en: 'The Future', ru: 'Будущее', d: (g, s) => { for (let k = 0; k < 3; k++) { const y = s * (.7 - k * .65); g.beginPath(); g.moveTo(-s * .8, y + s * .4); g.lineTo(0, y - s * .3); g.lineTo(s * .8, y + s * .4); g.stroke(); } } },
  { en: 'Memory', ru: 'Память', d: (g, s) => { g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .9, s, 0); g.quadraticCurveTo(0, s * .9, -s, 0); g.stroke(); g.beginPath(); g.arc(0, 0, s * .3, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, s * .1, 0, TAU); g.fill(); } },
  { en: 'The Moment', ru: 'Мгновение', d: (g, s) => { g.beginPath(); g.moveTo(s * .25, -s); g.lineTo(-s * .35, s * .05); g.lineTo(s * .2, s * .05); g.lineTo(-s * .25, s); g.stroke(); g.beginPath(); g.arc(0, 0, s * 1.1, -.4, .4); g.stroke(); g.beginPath(); g.arc(0, 0, s * 1.1, Math.PI - .4, Math.PI + .4); g.stroke(); } },
  { en: 'The Cycle', ru: 'Цикл', d: (g, s) => { g.beginPath(); g.arc(0, 0, s * .85, .5, TAU - .2); g.stroke(); g.beginPath(); const a = TAU - .2; g.moveTo(Math.cos(a) * s * .85, Math.sin(a) * s * .85); g.lineTo(Math.cos(a) * s * .85 + s * .35, Math.sin(a) * s * .85 + s * .05); g.moveTo(Math.cos(a) * s * .85, Math.sin(a) * s * .85); g.lineTo(Math.cos(a) * s * .85 + s * .05, Math.sin(a) * s * .85 + s * .38); g.stroke(); g.beginPath(); g.arc(0, 0, s * .4, 0, TAU); g.stroke(); } },
  { en: 'Eternity', ru: 'Вечность', d: (g, s) => { g.beginPath(); for (let i = 0; i <= 200; i++) { const t = i / 200 * TAU, d = 1 + Math.sin(t) ** 2; g.lineTo(s * 1.1 * Math.cos(t) / d, s * 1.1 * Math.sin(t) * Math.cos(t) / d); } g.stroke(); g.beginPath(); g.moveTo(0, -s * 1.1); g.lineTo(0, -s * .7); g.moveTo(0, s * .7); g.lineTo(0, s * 1.1); g.stroke(); } }
];
RUNES.forEach(r => r.tex = canvasTex(256, 256, (g, w) => { g.translate(w / 2, w / 2); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.shadowColor = '#fff'; g.shadowBlur = 14; r.d(g, w * .3); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, w * .46, 0, TAU); g.stroke(); }, null, false));
// era silhouettes for the Memory Mirrors
const ERAS = [
  { en: 'The age of the first builders', ru: 'Эпоха первых строителей', d: (g, w, h) => { g.beginPath(); g.moveTo(w * .1, h * .78); g.lineTo(w * .34, h * .4); g.lineTo(w * .58, h * .78); g.moveTo(w * .46, h * .78); g.lineTo(w * .66, h * .5); g.lineTo(w * .86, h * .78); g.fill(); g.fillRect(w * .72, h * .25, w * .03, h * .53); g.beginPath(); g.arc(w * .3, h * .22, w * .07, 0, TAU); g.fill(); } },
  { en: 'The age of philosophers', ru: 'Эпоха философов', d: (g, w, h) => { g.beginPath(); g.moveTo(w * .14, h * .42); g.lineTo(w * .5, h * .27); g.lineTo(w * .86, h * .42); g.fill(); g.fillRect(w * .14, h * .42, w * .72, h * .04); for (let k = 0; k < 6; k++) g.fillRect(w * (.18 + k * .12), h * .47, w * .045, h * .28); g.fillRect(w * .1, h * .76, w * .8, h * .04); } },
  { en: 'The age of cathedrals', ru: 'Эпоха соборов', d: (g, w, h) => { const sp = (x, y0, ww) => { g.beginPath(); g.moveTo(x - ww, h * .8); g.lineTo(x - ww, y0 + ww * 2); g.lineTo(x, y0); g.lineTo(x + ww, y0 + ww * 2); g.lineTo(x + ww, h * .8); g.fill(); }; sp(w * .5, h * .12, w * .09); sp(w * .26, h * .34, w * .07); sp(w * .74, h * .34, w * .07); g.fillRect(w * .12, h * .55, w * .76, h * .25); g.fillStyle = '#000'; g.beginPath(); g.arc(w * .5, h * .46, w * .06, 0, TAU); g.fill(); } }
];
ERAS.forEach(e => e.tex = canvasTex(256, 384, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 10; e.d(g, w, h); }, null, false));

// ---------- materials ----------
const M = {
  floor: new T.MeshStandardMaterial({ map: TX.floor, roughness: .22, metalness: .1, envMapIntensity: .6 }),
  marble: new T.MeshStandardMaterial({ map: TX.marble, roughness: .38, metalness: 0 }),
  wall: new T.MeshStandardMaterial({ map: TX.wall, roughness: .75, color: 0x6a5e4e }),
  plat: new T.MeshStandardMaterial({ map: TX.marble, roughness: .32, color: 0x9a8d79 }),
  col: new T.MeshStandardMaterial({ map: TX.marble, roughness: .3, color: 0xa89a84 }),
  gold: new T.MeshStandardMaterial({ color: 0xdcad58, metalness: .95, roughness: .28 }),
  goldDim: new T.MeshStandardMaterial({ color: 0x9c7638, metalness: .9, roughness: .4 }),
  brass: new T.MeshStandardMaterial({ color: 0xb4874a, metalness: .85, roughness: .38 }),
  dark: new T.MeshStandardMaterial({ color: 0x1b1612, roughness: .6, metalness: .3 }),
  glass: new T.MeshStandardMaterial({ color: 0xd8e6ff, transparent: true, opacity: .16, roughness: .04, metalness: .1, envMapIntensity: 2.2, depthWrite: false, side: T.DoubleSide }),
  page: new T.MeshStandardMaterial({ map: TX.page, roughness: .9, side: T.DoubleSide, emissive: 0x3a2a10, emissiveIntensity: .25 }),
  book: new T.MeshStandardMaterial({ color: 0xffffff, roughness: .6 }),
  face: new T.MeshStandardMaterial({ map: TX.clock, roughness: .4, metalness: .2, emissive: 0xffffff, emissiveMap: TX.clock, emissiveIntensity: .18 })
};
const halo = (col, op = .6) => new T.SpriteMaterial({ map: TX.halo, color: col, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = S, cast = false, recv = false) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m; }
function sprite(mat, x, y, z, s, parent = S) { const sp = new T.Sprite(mat); sp.position.set(x, y, z); sp.scale.setScalar(s); parent.add(sp); return sp; }
// a gear, as a flat extruded wheel with teeth and a hub
function gearGeo(r, teeth, depth = .08, hole = .25) { const sh = new T.Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, out = (i % 4 === 1 || i % 4 === 2), rr2 = out ? r : r * .86; i ? sh.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2) : sh.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
  const h = new T.Path(); h.absarc(0, 0, r * hole, 0, TAU, true); sh.holes.push(h);
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + .3, w = new T.Path(), rm = r * .55; w.absarc(Math.cos(a) * rm, Math.sin(a) * rm, r * .14, 0, TAU, true); sh.holes.push(w); }
  const g = new T.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -depth / 2); return g; }

// ---------- the chamber ----------
const RW = 20, WALL_H = 22, DOME_R = 20;
const floor = mesh(new T.CircleGeometry(FLOOR_R, 128), M.floor, 0, 0, 0, S, false, true); floor.rotation.x = -Math.PI / 2;
// the hand of light: a sweep that crosses the floor once a minute, and a wave when the minute turns
const floorGlow = new T.ShaderMaterial({ uniforms: { uL: { value: TX.floorL }, uT: { value: 0 }, uWave: { value: -1 }, uC: { value: new T.Color(0xffc76a) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
  fragmentShader: `uniform sampler2D uL; uniform float uT, uWave; uniform vec3 uC; varying vec2 vUv; varying vec3 vW;
    void main(){ float m=texture2D(uL,vUv).r; float a=atan(vW.x,-vW.z); float s=mod(uT*0.10472-a,6.28318); float hand=exp(-s*1.8);
      float r=length(vW.xz); float w=uWave<0.?0.:exp(-pow((r-uWave)*.9,2.)); float g=m*(.16+hand*1.3+w*1.6)+ (hand*.05+w*.04)*smoothstep(19.,6.,r);
      gl_FragColor=vec4(uC*g,1.); }` });
const fg = mesh(new T.CircleGeometry(FLOOR_R, 128), floorGlow, 0, .012, 0); fg.rotation.x = -Math.PI / 2; fg.renderOrder = 2;
// marble walls with a frieze of inscriptions
const wallGeo = new T.CylinderGeometry(RW, RW, WALL_H, 128, 1, true); const wM = M.wall.clone(); wM.side = T.BackSide; mesh(wallGeo, wM, 0, WALL_H / 2, 0, S, false, true);
const friezeM = new T.MeshStandardMaterial({ map: TX.frieze, emissive: 0xffffff, emissiveMap: TX.frieze, emissiveIntensity: .35, roughness: .5, side: T.BackSide });
[2.6, 8.4, 21.3].forEach((y, i) => mesh(new T.CylinderGeometry(RW - .04, RW - .04, i === 1 ? .9 : .7, 128, 1, true), friezeM, 0, y, 0));
// the dome: a map of the sky that turns slowly; gold ribs hold it
const skyM = new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uDay: { value: new T.Color(1, 1, 1) } }, side: T.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float uT; uniform vec3 uDay; varying vec3 vD;
    float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
    float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); float a=mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y); float b=mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y); return mix(a,b,f.z); }
    void main(){ float c=cos(uT*.01), s=sin(uT*.01); vec3 d=vec3(c*vD.x-s*vD.z, vD.y, s*vD.x+c*vD.z);
      float neb=n3(d*3.)*.6+n3(d*7.)*.3+n3(d*15.)*.1; vec3 col=mix(vec3(.02,.02,.06),vec3(.16,.08,.24),smoothstep(.45,.85,neb)); col+=vec3(.05,.1,.22)*smoothstep(.55,.95,n3(d*4.+5.));
      vec3 g=d*180.; vec3 cell=floor(g); float st=h(cell); float tw=.6+.4*sin(uT*2.+st*40.); float sd=length(fract(g)-.5); col+=vec3(1.,.92,.8)*smoothstep(.12,0.,sd)*step(.985,st)*tw*1.6;
      vec3 g2=d*60.; float st2=h(floor(g2)+3.); col+=vec3(1.,.85,.6)*smoothstep(.08,0.,length(fract(g2)-.5))*step(.993,st2)*2.5;
      gl_FragColor=vec4(col*uDay,1.); }` });
const dome = mesh(new T.SphereGeometry(DOME_R, 64, 32, 0, TAU, 0, Math.PI / 2), skyM, 0, WALL_H, 0);
for (let k = 0; k < 6; k++) { const rib = mesh(new T.TorusGeometry(DOME_R - .3, .09, 6, 96, Math.PI), M.goldDim, 0, WALL_H, 0); rib.rotation.y = k / 6 * Math.PI; }
mesh(new T.TorusGeometry(DOME_R - .2, .25, 8, 128), M.gold, 0, WALL_H, 0).rotation.x = Math.PI / 2;
mesh(new T.TorusGeometry(4, .12, 8, 64), M.gold, 0, WALL_H + DOME_R * .92, 0).rotation.x = Math.PI / 2;
// twelve columns, one for every hour, each with a slow gold ring that floats around it
const COLS = 12, COL_R = 17.6, colA = k => (k + .5) / COLS * TAU;
const shaftI = new T.InstancedMesh(new T.CylinderGeometry(.62, .7, WALL_H - 1.6, 24), M.col, COLS), baseI = new T.InstancedMesh(new T.CylinderGeometry(.95, 1.05, .8, 24), M.gold, COLS * 2), ringI = new T.InstancedMesh(new T.TorusGeometry(1.05, .04, 8, 48), M.gold, COLS);
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v4 = new T.Vector3(), one = new T.Vector3(1, 1, 1);
const COLPOS = []; for (let k = 0; k < COLS; k++) { const [x, z] = polar(colA(k), COL_R); COLPOS.push([x, z]);
  shaftI.setMatrixAt(k, m4.makeTranslation(x, WALL_H / 2, z)); baseI.setMatrixAt(k * 2, m4.makeTranslation(x, .4, z)); baseI.setMatrixAt(k * 2 + 1, m4.makeTranslation(x, WALL_H - .5, z)); }
shaftI.castShadow = shaftI.receiveShadow = true; S.add(shaftI, baseI, ringI);
// a gallery runs round the walls; the frozen books rest along its edge
const GAL_Y = 9;
const galG = new T.RingGeometry(15.6, RW, 128, 1); const gal = mesh(galG, M.marble, 0, GAL_Y, 0, S, false, true); gal.rotation.x = -Math.PI / 2; gal.material = M.marble.clone(); gal.material.side = T.DoubleSide;
mesh(new T.CylinderGeometry(15.6, 15.6, .5, 128, 1, true), M.marble, 0, GAL_Y - .25, 0);
mesh(new T.TorusGeometry(15.6, .07, 8, 160), M.gold, 0, GAL_Y + 1.05, 0).rotation.x = Math.PI / 2;
mesh(new T.TorusGeometry(15.62, .05, 8, 160), M.gold, 0, GAL_Y - .5, 0).rotation.x = Math.PI / 2;
{ const N = 120, bal = new T.InstancedMesh(new T.CylinderGeometry(.04, .06, 1, 8), M.gold, N); for (let i = 0; i < N; i++) { const [x, z] = polar(i / N * TAU, 15.62); bal.setMatrixAt(i, m4.makeTranslation(x, GAL_Y + .5, z)); } S.add(bal); }
// astronomical windows between the columns of the upper level, open to the cosmos; rays of light come through them
const WIN_Y = 15.4, WIN_H = 9, WIN_W = 3.8;
const winGeo = (() => { const sh = new T.Shape(); sh.moveTo(-WIN_W / 2, -WIN_H / 2); sh.lineTo(WIN_W / 2, -WIN_H / 2); sh.lineTo(WIN_W / 2, WIN_H / 2 - WIN_W / 2); sh.absarc(0, WIN_H / 2 - WIN_W / 2, WIN_W / 2, 0, Math.PI, false); sh.lineTo(-WIN_W / 2, -WIN_H / 2); return new T.ShapeGeometry(sh, 24); })();
const winSky = new T.ShaderMaterial({ uniforms: skyM.uniforms, fog: false, vertexShader: 'varying vec3 vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vD=normalize(w.xyz-cameraPosition); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: skyM.fragmentShader });
const rayMat = new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 1 }, uC: { value: new T.Color(1, .85, .6) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
  vertexShader: 'attribute float aI; varying vec2 vUv; varying float vI; void main(){ vUv=uv; vI=aI; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform float uT, uK; uniform vec3 uC; varying vec2 vUv; varying float vI; void main(){ float e=sin(vUv.x*3.14159); float a=e*e*pow(vUv.y,1.4)*(.75+.25*sin(vUv.x*23.+uT*.6)); gl_FragColor=vec4(uC*a*.16*uK,1.); }' });
const WINDOWS = [];
for (let k = 0; k < COLS; k++) { const a = k / COLS * TAU; if (k === 0 || k === 6) continue; // the north wall holds the great clock, the south the door
  const [x, z] = polar(a, RW - .06), G = new T.Group(); G.position.set(x, WIN_Y, z); G.rotation.y = -a + Math.PI; S.add(G);
  mesh(winGeo, winSky, 0, 0, 0, G).rotation.y = Math.PI;
  const fr = new T.Mesh(new T.TorusGeometry(WIN_W / 2, .12, 8, 32, Math.PI), M.gold); fr.position.y = WIN_H / 2 - WIN_W / 2; fr.position.z = .05; G.add(fr);
  [-1, 1].forEach(s => mesh(new T.BoxGeometry(.2, WIN_H - WIN_W / 2, .2), M.gold, s * WIN_W / 2, -WIN_W / 4, .05, G)); mesh(new T.BoxGeometry(WIN_W + .4, .25, .3), M.gold, 0, -WIN_H / 2, .1, G);
  mesh(new T.TorusGeometry(.9, .05, 8, 40), M.gold, 0, WIN_H / 2 - WIN_W / 2, .08, G); mesh(new T.BoxGeometry(.05, WIN_H - 1, .05), M.goldDim, 0, -.5, .08, G);
  // a ray from the window down toward the heart of the room
  const top = new T.Vector3(x * .97, WIN_Y + 1.5, z * .97), bot = new T.Vector3(polar(a, 5.5)[0], 0, polar(a, 5.5)[1]);
  const len = top.distanceTo(bot), rg = new T.PlaneGeometry(4.2, len, 1, 1); rg.translate(0, -len / 2, 0); rg.setAttribute('aI', new T.BufferAttribute(new Float32Array(4).fill(1), 1));
  const ray = new T.Mesh(rg, rayMat.clone()); ray.material.uniforms = { uT: rayMat.uniforms.uT, uC: rayMat.uniforms.uC, uK: { value: 1 } }; ray.position.copy(top); ray.lookAt(bot); ray.rotateX(-Math.PI / 2);
  const ray2 = ray.clone(); ray2.material = ray.material; ray2.rotateY(Math.PI / 2); S.add(ray, ray2);
  WINDOWS.push({ a, rays: [ray, ray2] }); }
// low bookcases between the lower columns where nothing else stands
const SPINES = [0x6b2a22, 0x2b3a5c, 0x3a4a2e, 0x6a4a24, 0x4a2a52, 0x7a5a2a, 0x2e2a26, 0x5a1e2a];
{ const bays = [1, 2, 4, 5, 7, 11], books = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), M.book, 1400), col = new T.Color(); let bi = 0;
  const shelfI = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), M.dark, bays.length * 12);
  let si = 0; bays.forEach(k => { const a0 = colA(k - 1), a1 = colA(k); for (let lv = 0; lv < 5; lv++) { const y = .1 + lv * 1.15;
    const segs = 5; for (let s = 0; s < segs; s++) { const aa = a0 + (a1 - a0) * (s + .5) / segs + .02, [x, z] = polar(aa, RW - .45); q4.setFromAxisAngle(new T.Vector3(0, 1, 0), -aa);
      let off = -1.05; while (off < 1.05 && bi < 1400) { const w = rr(.07, .14), hh = rr(.65, .95), aa2 = aa + off / (RW - .45); const [bx, bz] = polar(aa2, RW - .5); q4.setFromAxisAngle(new T.Vector3(0, 1, 0), -aa2);
        m4.compose(v4.set(bx, y + .06 + hh / 2, bz), q4, new T.Vector3(w, hh, .42)); books.setMatrixAt(bi, m4); books.setColorAt(bi++, col.setHex(SPINES[(rnd() * SPINES.length) | 0]).multiplyScalar(rr(.6, 1))); off += w + .01; } }
    const am = (a0 + a1) / 2, [x, z] = polar(am, RW - .5); q4.setFromAxisAngle(new T.Vector3(0, 1, 0), -am); m4.compose(v4.set(x, y, z), q4, new T.Vector3(9, .07, .55)); shelfI.setMatrixAt(si++, m4); } });
  books.count = bi; shelfI.count = si; books.receiveShadow = true; S.add(books, shelfI); }
// the door you came in by, to the south, and its blue glow
{ const [x, z] = polar(Math.PI, RW - .1), G = new T.Group(); G.position.set(x, 0, z); S.add(G);
  const dg = new T.Mesh(new T.PlaneGeometry(3.4, 5.2), new T.MeshBasicMaterial({ color: 0x5d72ff, transparent: true, opacity: .4, fog: false })); dg.position.set(0, 2.6, -.05); dg.rotation.y = Math.PI; G.add(dg);
  const arch = new T.Mesh(new T.TorusGeometry(1.8, .16, 8, 40, Math.PI), M.gold); arch.position.set(0, 5.2, -.1); G.add(arch); [-1, 1].forEach(s => mesh(new T.BoxGeometry(.3, 5.2, .3), M.gold, s * 1.8, 2.6, -.1, G));
  sprite(halo(0x5d72ff, .45), 0, 2.6, -1, 6, G); }

// ---------- the central platform and Aethelia ----------
const PLAT = [[6.1, .34], [5.3, .34], [4.5, .34]]; let PY = 0;
PLAT.forEach(([r, h], i) => { mesh(new T.CylinderGeometry(r, r + .08, h, 96), M.plat, 0, PY + h / 2, 0, S, true, true); mesh(new T.TorusGeometry(r + .02, .05, 6, 128), M.gold, 0, PY + h, 0).rotation.x = Math.PI / 2; PY += h; });
// the symbol of time set into the front of the platform: an hourglass inside celestial rings
TX.emblem = canvasTex(512, 512, (g, w) => { const c = w / 2; g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.shadowColor = '#fff'; g.shadowBlur = 12;
  g.lineWidth = 8; g.beginPath(); g.arc(c, c, c * .9, 0, TAU); g.stroke(); g.lineWidth = 4; g.beginPath(); g.ellipse(c, c, c * .8, c * .3, .5, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(c, c, c * .8, c * .3, -.5, 0, TAU); g.stroke();
  g.lineWidth = 10; g.beginPath(); g.moveTo(c - c * .3, c - c * .55); g.lineTo(c + c * .3, c - c * .55); g.moveTo(c - c * .3, c + c * .55); g.lineTo(c + c * .3, c + c * .55); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(c - c * .24, c - c * .55); g.quadraticCurveTo(c - c * .22, c - c * .1, c, c); g.quadraticCurveTo(c + c * .22, c + c * .1, c + c * .24, c + c * .55); g.moveTo(c + c * .24, c - c * .55); g.quadraticCurveTo(c + c * .22, c - c * .1, c, c); g.quadraticCurveTo(c - c * .22, c + c * .1, c - c * .24, c + c * .55); g.stroke();
  g.beginPath(); g.moveTo(c - c * .16, c + c * .5); g.quadraticCurveTo(c, c + c * .25, c + c * .16, c + c * .5); g.fill(); }, null, false);
const emblemM = new T.MeshBasicMaterial({ map: TX.emblem, color: 0xc89a4c, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
const emb = mesh(new T.CircleGeometry(1.2, 48), emblemM, 0, PY + .015, 3.4); emb.rotation.x = -Math.PI / 2;
const embR = mesh(new T.CircleGeometry(.17, 32), emblemM, 0, PLAT[0][1] / 2, PLAT[0][0] + .09); // and a small one on the riser
// light for her: a key light from above the door, a soft golden rim behind
const key = new T.SpotLight(0xffe1b0, 1.5, 60, .36, .7, 1.2); key.position.set(0, 17, 13); key.target.position.set(0, 4, 0); S.add(key, key.target);
if (P.shadow) { key.castShadow = true; key.shadow.mapSize.set(P.shadow, P.shadow); key.shadow.bias = -.0004; key.shadow.camera.near = 6; key.shadow.camera.far = 40; }
const rim = new T.PointLight(0xffb45a, 2.6, 18, 2); rim.position.set(0, 10, -4.5); S.add(rim);
const hemi = new T.HemisphereLight(0x5466aa, 0x1a120a, .42); S.add(hemi);
const fill = new T.PointLight(0xffc98a, .35, 40, 2); fill.position.set(0, 12, 6); S.add(fill);
// the statue itself: loaded as it is, never changed
const STATUE = { group: new T.Group(), H: 8.6 }; STATUE.group.position.y = PY; S.add(STATUE.group);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
function loadStatue() { return new Promise((res, rej) => loader.load(ctx.statueUrl, gltf => { const root = gltf.scene, bb = new T.Box3().setFromObject(root), sz = bb.getSize(new T.Vector3());
  const k = STATUE.H / sz.y; root.scale.setScalar(k); root.position.y = -bb.min.y * k; root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); STATUE.group.add(root); res(root); }, undefined, rej)); }
// celestial rings that turn slowly around her, wide enough never to cross her
const CEL = []; [[5.0, .1, 0], [5.6, -.16, 1.1]].forEach(([r, tilt, ph], i) => { const G = new T.Group(); G.position.set(0, PY + .45 + i * .35, 0); S.add(G); const inner = new T.Group(); inner.rotation.x = Math.PI / 2 + tilt; G.add(inner);
  inner.add(new T.Mesh(new T.TorusGeometry(r, .025, 6, 200), M.gold)); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; sprite(halo(0xffd890, .8), Math.cos(a) * r, Math.sin(a) * r, 0, .5, inner); mesh(new T.SphereGeometry(.06, 10, 8), M.gold, Math.cos(a) * r, Math.sin(a) * r, 0, inner); }
  CEL.push({ G, inner, sp: (i ? -.05 : .07), ph }); });
const auraS = sprite(halo(0xffc874, .16), 0, PY + 4.6, -.6, 13);
// seven temporal runes, floating in an arc before her
const RUNE_A = [Math.PI - 1.4, Math.PI - 1.0, Math.PI - .6, Math.PI + .6, Math.PI + 1.0, Math.PI + 1.4, 0]; // the front stays open; Eternity waits behind her, under the great clock
const RUNE_OBJ = RUNES.map((r, k) => { const a = RUNE_A[k], [x, z] = polar(a, 7.4), G = new T.Group(); G.position.set(x, 0, z); S.add(G);
  const disc = mesh(new T.CylinderGeometry(.42, .5, .05, 32), M.goldDim, 0, .025, 0, G, false, true);
  const mat = new T.MeshBasicMaterial({ map: r.tex, color: 0xffcf7a, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, opacity: .7 });
  const pl = mesh(new T.PlaneGeometry(.95, .95), mat, 0, 1.6, 0, G); const gl = sprite(halo(0xffc06a, .3), 0, 1.6, 0, 2.2, G);
  return { G, pl, mat, gl, x, z, k }; });

// ---------- the Clock of Eternity, set into the north wall ----------
const CLK = (() => { const G = new T.Group(); G.position.set(0, 14.6, -RW + .5); S.add(G); const r = 5.6;
  mesh(new T.CylinderGeometry(r + .5, r + .5, .5, 96), M.dark, 0, 0, -.2, G).rotation.x = Math.PI / 2;
  mesh(new T.CircleGeometry(r, 96), M.face, 0, 0, .06, G);
  mesh(new T.TorusGeometry(r + .1, .2, 10, 128), M.gold, 0, 0, .1, G); mesh(new T.TorusGeometry(r + .55, .08, 8, 128), M.gold, 0, 0, .05, G);
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; mesh(new T.SphereGeometry(.16, 12, 10), M.gold, Math.sin(a) * (r + .55), Math.cos(a) * (r + .55), .1, G); }
  const hand = (len, w, z) => { const sh = new T.Shape(); sh.moveTo(-w, -len * .15); sh.lineTo(w, -len * .15); sh.lineTo(w * .6, len * .8); sh.lineTo(0, len); sh.lineTo(-w * .6, len * .8); sh.closePath(); const ring = new T.Path(); ring.absarc(0, len * .62, w * .9, 0, TAU, true); sh.holes.push(ring);
    const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: false }), M.gold); m.position.z = z; G.add(m); return m; };
  const hH = hand(3.1, .26, .2), hM = hand(4.6, .18, .28), hS = hand(5.1, .06, .36); mesh(new T.CylinderGeometry(.35, .35, .3, 24), M.gold, 0, 0, .3, G).rotation.x = Math.PI / 2;
  // gears turning above and below the dial
  const gears = [[-r - 1.6, -3.6, 1.6, 22, 1], [-r - .3, -5.4, 1.0, 14, -1.6], [r + 1.4, -3.9, 1.3, 18, -1.2], [r + 1.9, 2.2, .9, 12, 1.8], [-r - 1.9, 2.6, 1.1, 16, -1.4]].map(([x, y, rad, n, sp]) => { const g = mesh(gearGeo(rad, n, .12), M.brass, x, y, -.05, G); return { g, sp }; });
  const glow = sprite(halo(0x8fa6ff, .25), 0, 0, .5, 15, G);
  return { G, hH, hM, hS, gears, glow }; })();

// ---------- the Eternal Hourglass: the sand runs down and up at once ----------
const HG = (() => { const G = new T.Group(); G.position.set(-10.2, 4.6, -3.6); S.add(G); const H = 2.5;
  const prof = []; for (let i = 0; i <= 40; i++) { const u = i / 40, y = -H + u * 2 * H, s = Math.abs(y) / H; prof.push(new T.Vector2(.09 + 1.15 * Math.pow(Math.sin(Math.min(1, s) * Math.PI * .5), 1.6) * (1 - Math.pow(s, 8) * .25), y)); }
  mesh(new T.LatheGeometry(prof, 48), M.glass, 0, 0, 0, G).renderOrder = 3;
  [-1, 1].forEach(s => { mesh(new T.CylinderGeometry(1.55, 1.6, .22, 48), M.gold, 0, s * (H + .1), 0, G, true); mesh(new T.TorusGeometry(1.55, .07, 8, 64), M.gold, 0, s * (H + .23), 0, G).rotation.x = Math.PI / 2; });
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4; const p = mesh(new T.CylinderGeometry(.06, .06, 2 * H + .2, 10), M.gold, Math.cos(a) * 1.42, 0, Math.sin(a) * 1.42, G, true); [-.6, .6].forEach(y => mesh(new T.TorusGeometry(.11, .03, 6, 16), M.gold, p.position.x, y * H, p.position.z, G).rotation.x = Math.PI / 2); }
  const sandM = new T.MeshStandardMaterial({ color: 0xe2b664, roughness: .9, emissive: 0x6a4614, emissiveIntensity: .5 });
  const low = mesh(new T.ConeGeometry(.95, .7, 40), sandM, 0, -H + .35, 0, G); const up = mesh(new T.ConeGeometry(.88, .62, 40), sandM, 0, H - .31, 0, G); up.rotation.x = Math.PI; // sand that has risen gathers above
  // the two streams through the neck: gold falling, pale blue rising
  const N = 360, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seedA = new Float32Array(N); for (let i = 0; i < N; i++) { seedA[i] = rnd(); const down = i % 2 === 0; col.set(down ? [1, .78, .38] : [.62, .78, 1], i * 3); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
  const pts = new T.Points(geo, new T.PointsMaterial({ size: .05, vertexColors: true, transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false })); G.add(pts);
  const glow = sprite(halo(0xffc874, .4), 0, 0, 0, 4.5, G); const L = new T.PointLight(0xffc06a, 1.6, 12, 2); G.add(L);
  return { G, pos, geo, seedA, N, H, L, glow }; })();

// ---------- the Celestial Orrery ----------
const ORR = (() => { const G = new T.Group(); G.position.set(10.2, 4.8, -3.6); S.add(G);
  const sun = mesh(new T.SphereGeometry(.42, 32, 24), new T.MeshBasicMaterial({ color: 0xffe2a0 }), 0, 0, 0, G); sprite(halo(0xffc060, .9), 0, 0, 0, 3.2, G); const L = new T.PointLight(0xffcf8a, 1.8, 14, 2); G.add(L);
  const PL = [[.95, .1, 0xb9a48a, .08, 2.2], [1.45, .16, 0xd7b07a, .12, 1.4], [2.0, .2, 0x6a8fd1, .15, .9, 1], [2.55, .14, 0xc26a4a, .11, .6], [3.15, .3, 0xd9c08c, .24, .34, 2]].map(([r, tilt, c, size, sp, moons], i) => {
    const O = new T.Group(); O.rotation.x = tilt; O.rotation.z = tilt * .6; G.add(O); O.add(new T.Mesh(new T.TorusGeometry(r, .012, 6, 160), M.gold).rotateX(Math.PI / 2));
    const arm = new T.Group(); O.add(arm); const p = mesh(new T.SphereGeometry(size, 24, 16), new T.MeshStandardMaterial({ color: c, roughness: .55, metalness: .1 }), r, 0, 0, arm); mesh(new T.CylinderGeometry(.008, .008, r, 4), M.goldDim, r / 2, 0, 0, arm).rotation.z = Math.PI / 2;
    const mo = []; for (let m = 0; m < (moons || 0); m++) { const mg = new T.Group(); mg.position.x = r; arm.add(mg); mesh(new T.SphereGeometry(.04, 10, 8), new T.MeshStandardMaterial({ color: 0xdcd6c8 }), size + .18 + m * .1, 0, 0, mg); mo.push({ mg, sp: 2.5 - m }); }
    if (i === 4) { const ring = mesh(new T.RingGeometry(size * 1.4, size * 2, 48), new T.MeshStandardMaterial({ color: 0xe6d2a0, side: T.DoubleSide, transparent: true, opacity: .7 }), r, 0, 0, arm); ring.rotation.x = 1.2; }
    return { arm, sp, mo, a0: rnd() * TAU }; });
  const meridian = new T.Group(); G.add(meridian); meridian.add(new T.Mesh(new T.TorusGeometry(3.6, .04, 8, 160), M.gold)); meridian.add(new T.Mesh(new T.TorusGeometry(3.6, .03, 8, 160), M.gold).rotateY(Math.PI / 2));
  const base = mesh(gearGeo(1.4, 24, .1), M.brass, 0, -3.3, 0, G); base.rotation.x = Math.PI / 2; const base2 = mesh(gearGeo(.8, 14, .1), M.brass, 1.7, -3.3, .6, G); base2.rotation.x = Math.PI / 2;
  mesh(new T.CylinderGeometry(.03, .03, 2.9, 6), M.gold, 0, -1.85, 0, G);
  return { G, PL, meridian, base, base2, sun }; })();

// ---------- the Broken Clock: forgotten and lost moments, frozen as it fell apart ----------
const BRK = (() => { const G = new T.Group(); const [x, z] = polar(Math.PI / 2, RW - 2.4); G.position.set(x, 4.3, z); G.rotation.y = -Math.PI / 2; G.rotation.z = .12; S.add(G); const r = 3.3;
  const faceM = new T.MeshStandardMaterial({ map: TX.broken, roughness: .6, metalness: .2, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: TX.broken, emissiveIntensity: .12 });
  const SH = 8, shards = []; const cuts = []; for (let i = 0; i < SH; i++) cuts.push(i / SH * TAU + rr(-.15, .15));
  for (let i = 0; i < SH; i++) { const a0 = cuts[i], a1 = cuts[(i + 1) % SH] + (i === SH - 1 ? TAU : 0), sh = new T.Shape(); sh.moveTo(rr(-.05, .05), rr(-.05, .05));
    const jag = r0 => { for (let s = 1; s <= 5; s++) { const rad = s / 5 * r0; sh.lineTo(Math.cos(a0 + rr(-.06, .06)) * rad, Math.sin(a0 + rr(-.06, .06)) * rad); } };
    jag(r); for (let s = 1; s <= 12; s++) { const a = a0 + (a1 - a0) * s / 12; sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath();
    const g = new T.ShapeGeometry(sh, 4), uv = g.attributes.uv, p = g.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, p.getX(k) / (2 * r) + .5, p.getY(k) / (2 * r) + .5);
    const m = new T.Mesh(g, faceM); const mid = (a0 + a1) / 2, out = i === 2 ? 1.6 : i === 5 ? .9 : rr(.03, .12); m.position.set(Math.cos(mid) * out, Math.sin(mid) * out, i === 2 ? .9 : i === 5 ? .5 : 0); m.rotation.set(i === 2 ? .4 : 0, i === 2 ? -.3 : i === 5 ? .2 : 0, i === 2 ? .3 : rr(-.03, .03)); G.add(m);
    shards.push({ m, p0: m.position.clone(), r0: m.rotation.clone(), ph: rnd() * 9, free: i === 2 || i === 5 }); }
  const frame = mesh(new T.TorusGeometry(r + .1, .16, 10, 96, TAU * .78), M.goldDim, 0, 0, .05, G); frame.rotation.z = .9;
  const piece = mesh(new T.TorusGeometry(r + .1, .16, 10, 24, TAU * .12), M.goldDim, .6, -.4, 1.2, G); piece.rotation.set(.5, .4, 3.4);
  const hM = mesh(new T.BoxGeometry(.12, 2.6, .05), M.goldDim, .55, .9, .1, G); hM.rotation.z = -.4; const hH = mesh(new T.BoxGeometry(.18, 1.6, .05), M.goldDim, -.5, .5, .12, G); hH.rotation.z = .9;
  const frags = []; for (let i = 0; i < 26; i++) { const g = new T.TetrahedronGeometry(rr(.05, .16)); const m = mesh(g, i % 3 ? M.goldDim : M.dark, rr(-r, r), rr(-r, r), rr(.3, 2.2), G); frags.push({ m, p0: m.position.clone(), ph: rnd() * 9 }); }
  const gears = [[-1.2, -1.4, .9, 14], [1.4, -1.6, .6, 10], [-.2, 1.8, .7, 12]].map(([x2, y2, rad, n]) => ({ g: mesh(gearGeo(rad, n, .1), M.brass, x2, y2, -.15, G), ph: rnd() * 9 }));
  const L = new T.PointLight(0xff9a5a, 1, 9, 2); L.position.set(0, 0, 2); G.add(L);
  return { G, shards, frags, gears, L }; })();

// ---------- the Memory Mirrors ----------
const mirrorShape = (w, h) => { const sh = new T.Shape(); sh.moveTo(-w / 2, -h / 2); sh.lineTo(w / 2, -h / 2); sh.lineTo(w / 2, h / 2 - w / 2); sh.absarc(0, h / 2 - w / 2, w / 2, 0, Math.PI, false); sh.closePath(); return sh; };
const MIR = ERAS.map((e, k) => { const a = Math.PI * 1.5 + (k - 1) * .5, [x, z] = polar(a, RW - 1.4), G = new T.Group(); G.position.set(x, 3.1, z); G.rotation.y = -a + Math.PI; S.add(G); const w = 2.4, h = 4.6;
  const outer = mirrorShape(w + .5, h + .5), inner = mirrorShape(w, h); const hp = new T.Path(inner.getPoints(24)); outer.holes.push(hp);
  mesh(new T.ExtrudeGeometry(outer, { depth: .18, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 24 }), M.gold, 0, 0, -.09, G, true);
  const gm = new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uE: { value: e.tex }, uK: { value: k } }, transparent: false,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uT; uniform sampler2D uE; uniform float uK; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vec2 u=vUv; u.x+=sin(u.y*9.+uT*.7)*.012; u.y+=sin(u.x*7.-uT*.5)*.01; float fresnel=pow(1.-max(dot(vN,vV),0.),2.);
        float sil=texture2D(uE,u).r; float breathe=.55+.45*sin(uT*.25+uK*2.1); vec3 tint=uK<.5?vec3(1.,.78,.45):uK<1.5?vec3(.85,.9,1.):vec3(.8,.7,1.);
        vec3 c=mix(vec3(.12,.13,.16),vec3(.32,.33,.38),vUv.y)+fresnel*.25; c+=tint*sil*.55*breathe; c+=vec3(1.)*.08*smoothstep(.97,1.,sin((u.x+u.y)*40.+uT*.3)); gl_FragColor=vec4(c,1.); }` });
  const ig = new T.ShapeGeometry(inner, 24), p = ig.attributes.position, uv = ig.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  mesh(ig, gm, 0, 0, 0, G); mesh(new T.BoxGeometry(w + 1, .2, .6), M.gold, 0, -h / 2 - .4, .1, G);
  return { G, gm, x, z, a, e }; });

// ---------- the Pendulum, swinging above her; its plane turns slowly through the day ----------
const PEN = (() => { const pivot = new T.Group(); pivot.position.set(0, WALL_H + DOME_R * .92 - .4, 0); S.add(pivot); const len = pivot.position.y - 12.4, arm = new T.Group(); pivot.add(arm);
  mesh(new T.CylinderGeometry(.05, .05, len, 8), M.gold, 0, -len / 2, 0, arm); const bob = new T.Group(); bob.position.y = -len; arm.add(bob);
  const disc = mesh(new T.CylinderGeometry(1.15, 1.15, .22, 48), M.gold, 0, 0, 0, bob, true); disc.rotation.x = Math.PI / 2; mesh(new T.TorusGeometry(1.2, .08, 8, 64), M.goldDim, 0, 0, 0, bob);
  const sun = mesh(new T.CircleGeometry(.75, 32), new T.MeshBasicMaterial({ map: TX.emblem, color: 0xa8843e, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), 0, 0, .13, bob);
  sprite(halo(0xffc874, .16), 0, 0, 0, 3.2, bob); mesh(new T.SphereGeometry(.3, 16, 12), M.gold, 0, 0, 0, pivot);
  return { pivot, arm, len, period: TAU * Math.sqrt(len / 9.81) }; })();

// ---------- floating pocket watches ----------
const WATCH = [], WATCH_FACE = new T.MeshStandardMaterial({ map: TX.watch, roughness: .5, color: 0xb8a888 }); for (let i = 0; i < 16 && WATCH.length < 10; i++) { const a = rr(0, TAU), r = rr(8.6, 14); const da = Math.abs(((a - Math.PI) % TAU + TAU) % TAU - 0) ; const front = Math.min(da, TAU - da) < 1.0; if (front || Math.hypot(...polar(a, r).map((v, j) => v - [-10.2, -3.6][j])) < 3.4 || Math.hypot(...polar(a, r).map((v, j) => v - [10.2, -3.6][j])) < 4.4) continue; const [x, z] = polar(a, r), G = new T.Group(); G.position.set(x, rr(2.4, 7.2), z); G.rotation.set(rr(-.4, .4), rr(0, TAU), rr(-.3, .3)); S.add(G);
  const s = rr(.9, 1.5); G.scale.setScalar(s); mesh(new T.CylinderGeometry(.28, .28, .08, 32), M.gold, 0, 0, 0, G).rotation.x = Math.PI / 2;
  mesh(new T.CircleGeometry(.25, 32), WATCH_FACE, 0, 0, .042, G); mesh(new T.TorusGeometry(.06, .015, 6, 16), M.gold, 0, .34, 0, G);
  const lidP = new T.Group(); lidP.position.set(-.28, 0, .04); G.add(lidP); const lid = mesh(new T.CylinderGeometry(.28, .28, .03, 32), M.gold, .28, 0, 0, lidP); lid.rotation.x = Math.PI / 2;
  const hand = mesh(new T.BoxGeometry(.012, .2, .01), M.dark, 0, .08, .05, G), hp = new T.Group(); hp.position.z = .05; G.add(hp); hp.add(hand); hand.position.set(0, .09, 0);
  const chain = new T.CatmullRomCurve3([new T.Vector3(0, .38, 0), new T.Vector3(.15, .2, 0), new T.Vector3(.1, -.5, .05), new T.Vector3(-.05, -1.1, .02)]); mesh(new T.TubeGeometry(chain, 24, .008, 4), M.goldDim, 0, 0, 0, G);
  WATCH.push({ G, lidP, hp, y: G.position.y, ph: rnd() * 9, sp: rr(.6, 1.2) }); }

// ---------- frozen books: stopped in mid-air, their pages caught at different moments ----------
{ const parts = { cover: [], page: [] }; for (let i = 0; i < 18; i++) { const a = rr(0, TAU), r = rr(9.5, 15), y = rr(3, 12.5); const [x, z] = polar(a, r); if (Math.hypot(x + 10.2, z + 3.6) < 3.5 || Math.hypot(x - 10.2, z + 3.6) < 4.5) continue;
    const o = new T.Object3D(); o.position.set(x, y, z); o.rotation.set(rr(-.6, .6), rr(0, TAU), rr(-.5, .5)); o.updateMatrix(); const s = rr(.8, 1.3), open = rr(.6, 2.6);
    [-1, 1].forEach(side => { const c = new T.BoxGeometry(.42 * s, .03, .6 * s); c.translate(side * .21 * s, 0, 0); c.rotateZ(side * (Math.PI - open) / 2); c.applyMatrix4(o.matrix); parts.cover.push(c); });
    const n = 6 + (rnd() * 6 | 0); for (let p = 0; p < n; p++) { const pg = new T.PlaneGeometry(.4 * s, .56 * s); pg.rotateX(-Math.PI / 2); pg.translate(.2 * s, .01, 0); pg.rotateZ((Math.PI - open) / 2 - p / (n - 1) * (Math.PI - open) * rr(.95, 1.05) + rr(-.04, .04)); pg.applyMatrix4(o.matrix); parts.page.push(pg); } }
  mesh(mergeGeometries(parts.cover), new T.MeshStandardMaterial({ color: 0x5a2420, roughness: .6 }), 0, 0, 0, S); mesh(mergeGeometries(parts.page), M.page, 0, 0, 0, S); }

// ---------- golden dust ----------
const dust = (() => { const N = P.dust, g = new T.BufferGeometry(), p = new Float32Array(N * 3), s = new Float32Array(N); for (let i = 0; i < N; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 18; p.set([Math.sin(a) * r, rr(.2, 24), -Math.cos(a) * r], i * 3); s[i] = rnd(); }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aS', new T.BufferAttribute(s, 1));
  const m = new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uPx: { value: R.getPixelRatio() }, uM: { value: MOT } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'attribute float aS; uniform float uT, uPx, uM; varying float vA; void main(){ vec3 p=position; float t=uT*uM; p.y=mod(p.y+t*(.05+aS*.08),24.)+.2; p.x+=sin(t*.2+aS*30.)*.6; p.z+=cos(t*.17+aS*20.)*.6; vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=(1.5+aS*3.)*uPx*(10./-mv.z); vA=(.35+.65*sin(uT*1.3+aS*50.))*smoothstep(0.,2.,p.y); }',
    fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.82,.5)*smoothstep(.5,0.,d)*vA*.8,1.); }' });
  const pts = new T.Points(g, m); S.add(pts); return m; })();

// ---------- the passage of time: dawn, noon, dusk and night follow each other every three minutes ----------
const DAY = [[new T.Color(1, .72, .5), 1.0], [new T.Color(1, .95, .86), 1.25], [new T.Color(1, .55, .45), .95], [new T.Color(.5, .6, 1), .6]];
const dayC = new T.Color(), _c2 = new T.Color();
function dayAt(t) { const u = (t / 180) % 1 * 4, i = Math.floor(u), f = u - i, e = f * f * (3 - 2 * f), A = DAY[i], B = DAY[(i + 1) % 4]; dayC.copy(A[0]).lerp(B[0], e); return { c: dayC, k: A[1] + (B[1] - A[1]) * e, sun: (t / 180) % 1 * TAU }; }


// ---------- interaction points ----------
const ringMat = c => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
const HOT = []; const addHot = o => { const m = mesh(new T.RingGeometry(o.ring * .86, o.ring, 48), ringMat(o.col || 0xd4a857), o.x, .02, o.z); m.rotation.x = -Math.PI / 2; o.mark = m; HOT.push(o); };
addHot({ id: 'aethelia', pri: 3, onAct: () => openDlg(), x: 0, z: 7.1, y: 5.2, range: 4.2, ring: 1.4, t: () => L2('Speak to Aethelia', 'Говорить с Аэтелией'), s: () => L2('Keeper of Time', 'Хранительница Времени') });
addHot({ id: 'hourglass', x: HG.G.position.x + 1.4, z: HG.G.position.z + 2.2, y: 4.6, range: 4, ring: 1.1, t: () => L2('The Eternal Hourglass', 'Вечные песочные часы'), s: () => L2('Sand that runs both ways', 'Песок течёт в обе стороны') });
addHot({ id: 'orrery', x: ORR.G.position.x - 1.4, z: ORR.G.position.z + 2.2, y: 4.8, range: 4, ring: 1.1, t: () => L2('The Celestial Orrery', 'Небесная оррерия'), s: () => L2('The heavens in brass', 'Небеса из латуни') });
addHot({ id: 'clock', x: 0, z: -15.6, y: 9, range: 4.5, ring: 1.5, col: 0x8fa6ff, t: () => L2('The Clock of Eternity', 'Часы Вечности'), s: () => L2('Its hands barely move', 'Её стрелки почти не движутся') });
addHot({ id: 'broken', x: 13.4, z: 0, y: 4.3, range: 4.2, ring: 1.3, col: 0xff9a5a, t: () => L2('The Broken Clock', 'Разбитые часы'), s: () => L2('Moments that were lost', 'Утраченные мгновения') });
MIR.forEach((m, k) => { const [x, z] = polar(m.a, RW - 4.4); addHot({ id: 'mirror' + k, x, z, y: 3.2, range: 3.6, ring: 1, col: 0xb8c4ff, mir: m, t: () => L2('A Memory Mirror', 'Зеркало памяти'), s: () => L2(m.e.en, m.e.ru) }); });
RUNE_OBJ.forEach((o, k) => { const [x, z] = polar(RUNE_A[k], 8.9); addHot({ id: 'rune' + k, x, z, y: 1.7, range: 2.2, ring: .6, rune: k, t: () => L2('A temporal rune', 'Руна времени'), s: () => L2(RUNES[k].en, RUNES[k].ru) }); });
addHot({ id: 'door', x: 0, z: 17.6, y: 2.6, range: 2.8, ring: 1.2, col: 0x7d95ff, t: () => L2('Back to Forbidden', 'Назад в Forbidden'), s: () => L2('The way you came', 'Путь, которым вы пришли') });
const RUNE_TXT = [['What has been, and still echoes in every page.', 'То, что было и до сих пор звучит на каждой странице.'], ['The one moment that is always here, the reader’s now.', 'Единственный миг, который всегда здесь: «сейчас» читающего.'], ['What has not yet been written, but already waits.', 'То, что ещё не написано, но уже ждёт.'],
  ['What the past leaves behind in those who remember it.', 'То, что прошлое оставляет в тех, кто его помнит.'], ['A single breath of time, too short to hold and too precious to lose.', 'Один вдох времени — слишком короткий, чтобы удержать, и слишком ценный, чтобы потерять.'], ['Every ending that becomes a beginning again.', 'Каждый конец, что снова становится началом.'], ['The time beyond all clocks, where every story is kept.', 'Время вне всех часов, где хранится каждая история.']];
const PANELS = {
  hourglass: () => `<div class="k">${L2('TIME OBJECT', 'ПРЕДМЕТ ВРЕМЕНИ')}</div><h2>${L2('The Eternal Hourglass', 'Вечные песочные часы')}</h2><p>${L2('Golden sand falls as it should. Pale sand rises as it should not. Aethelia says both are true: the past runs down, and the future gathers.', 'Золотой песок падает, как ему и положено. Бледный поднимается, как не положено. Аэтелия говорит, что верно и то и другое: прошлое утекает, будущее собирается.')}</p>`,
  orrery: () => `<div class="k">${L2('TIME OBJECT', 'ПРЕДМЕТ ВРЕМЕНИ')}</div><h2>${L2('The Celestial Orrery', 'Небесная оррерия')}</h2><p>${L2('Five worlds and their moons, turning around a small brass sun. The Keepers measured years by it before there were calendars.', 'Пять миров и их луны вращаются вокруг маленького латунного солнца. Хранители мерили по ней годы, когда ещё не было календарей.')}</p>`,
  clock: () => `<div class="k">${L2('TIME OBJECT', 'ПРЕДМЕТ ВРЕМЕНИ')}</div><h2>${L2('The Clock of Eternity', 'Часы Вечности')}</h2><p>${L2('Its second hand takes two minutes to go round; its hour hand, eight hours. Here every second is long enough to read a page.', 'Секундная стрелка обходит круг за две минуты, часовая — за восемь часов. Здесь каждой секунды хватает, чтобы прочесть страницу.')}</p>`,
  broken: () => `<div class="k">${L2('TIME OBJECT', 'ПРЕДМЕТ ВРЕМЕНИ')}</div><h2>${L2('The Broken Clock', 'Разбитые часы')}</h2><p>${L2('It shattered at the moment something was forgotten, and time keeps it there, falling forever. Its pieces never touch the floor.', 'Они разбились в тот миг, когда что-то было забыто, и время держит их там, падающими вечно. Осколки так и не касаются пола.')}</p>`,
  mirror: h => `<div class="k">${L2('MEMORY MIRROR', 'ЗЕРКАЛО ПАМЯТИ')}</div><h2>${L2(h.mir.e.en, h.mir.e.ru)}</h2><p>${L2('The glass does not show you. It shows what this place remembers: an age long past, breathing slowly behind the silver.', 'Стекло показывает не вас. Оно показывает то, что помнит это место: давно ушедшую эпоху, медленно дышащую за серебром.')}</p>`,
  rune: h => `<div class="k">${L2('TEMPORAL RUNE', 'РУНА ВРЕМЕНИ')} · ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][h.rune]}</div><h2>${L2(RUNES[h.rune].en, RUNES[h.rune].ru)}</h2><p>${L2(...RUNE_TXT[h.rune])}</p><p style="font-size:14px;color:var(--txt2);font-style:italic">${L2('One of seven. Each will one day answer to one of the Seven Keepers.', 'Одна из семи. Однажды каждая откликнется одному из Семи Хранителей.')}</p>`,
  door: () => `<div class="k">${L2('DOOR', 'ДВЕРЬ')}</div><h2>${L2('Back to Forbidden', 'Назад в Forbidden')}</h2><div class="row"><button class="btn pri" id="fbToChamber">${L2('Go back', 'Вернуться')}</button></div>`
};

// ---------- the conversation with Aethelia (ready for quests; no key is given yet) ----------
// window.__S.aethelia keeps what was asked; a later quest can read it and hand out the first temporal key.
const AETH = { met: false, asked: new Set(), quest: { stage: 0, key: null } };
const LINES = {
  intro: [['I am Aethelia, Keeper of Time.', 'Я — Аэтелия, Хранительница Времени.'], ['I have witnessed the birth of countless stories and the silence that follows their endings.', 'Я видела рождение бесчисленных историй и тишину, что приходит после их концов.'],
    ['Every book preserves a moment. Every forgotten page holds a piece of the past.', 'Каждая книга хранит мгновение. Каждая забытая страница держит частицу прошлого.'], ['But time is not merely what has passed. It is also everything that has yet to happen.', 'Но время — не только то, что прошло. Это и всё, чему ещё предстоит случиться.'],
    ['Tell me, visitor… are you searching for something lost, or something that has not yet begun?', 'Скажи мне, путник… ты ищешь утраченное — или то, что ещё не началось?']],
  lost: [['What is lost does not vanish. It waits to be remembered.', 'Утраченное не исчезает. Оно ждёт, когда его вспомнят.'], ['There are pages in this Library that remember what people have forgotten. Find them, and the past will speak to you.', 'В этой Библиотеке есть страницы, которые помнят то, что забыли люди. Найди их — и прошлое заговорит с тобой.'], ['When the time comes, I will trust you with the first of my runes: the Rune of the Past. Not yet.', 'Когда придёт время, я доверю тебе первую из моих рун — Руну Прошлого. Но не сейчас.']],
  begun: [['Then you seek the most fragile thing there is.', 'Тогда ты ищешь самое хрупкое из всего, что существует.'], ['The future is not written, yet it already has its first lines. Every book you open could become its beginning.', 'Будущее не написано, но у него уже есть первые строки. Каждая книга, которую ты откроешь, может стать его началом.'], ['Come back when you hear the clocks strike differently.', 'Возвращайся, когда услышишь, что часы бьют иначе.']],
  who: [['I was the first of the Seven Keepers.', 'Я была первой из Семи Хранителей.'], ['While the others guarded books, I guarded their time: the moment a story is written, and the moment it is forgotten.', 'Пока другие охраняли книги, я охраняла их время: мгновение, когда история пишется, и мгновение, когда её забывают.'], ['My clocks run slower than any other. That is how I manage to see everything.', 'Мои часы идут медленнее всех. Так я успеваю увидеть всё.']]
};
const CHOICES = [['lost', 'I am searching for something lost.', 'Я ищу утраченное.'], ['begun', 'For something that has not yet begun.', 'То, что ещё не началось.'], ['who', 'Who are you?', 'Кто ты?']];
const DLG = { open: false, timers: [] };
function say(key) { DLG.timers.forEach(clearTimeout); DLG.timers = []; const box = $('fbSay'), ch = $('fbCh'); ch.classList.remove('on'); ch.innerHTML = '';
  box.innerHTML = LINES[key].map(l => `<p>${esc(L2(...l))}</p>`).join(''); const ps = [...box.children], step = REDUCED ? 0 : 1400;
  ps.forEach((p, i) => DLG.timers.push(setTimeout(() => p.classList.add('on'), 80 + i * step)));
  DLG.timers.push(setTimeout(() => { const rest = CHOICES.filter(c => !AETH.asked.has(c[0]) && c[0] !== key);
    ch.innerHTML = rest.map(c => `<button data-c="${c[0]}">${esc(L2(c[1], c[2]))}</button>`).join('') + `<button class="leave" data-c="leave">${esc(L2('Leave her in silence', 'Оставить её в тишине'))}</button>`; ch.classList.add('on'); const f = ch.querySelector('button'); f && f.focus({ preventScroll: true }); }, 200 + ps.length * step)); }
$('fbCh').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c; if (c === 'leave') return closeDlg(); AETH.asked.add(c); say(c); });
function openDlg() { ctx.closePanel(); DLG.open = true; $('fbDlgN').textContent = L2('AETHELIA', 'АЭТЕЛИЯ'); $('fbDlgT').textContent = L2('Keeper of Time', 'Хранительница Времени'); $('fbDlg').classList.add('on'); say(AETH.met ? (AETH.asked.size ? 'intro' : 'intro') : 'intro'); AETH.met = true; ctx.bell(); }
function closeDlg() { DLG.open = false; DLG.timers.forEach(clearTimeout); $('fbDlg').classList.remove('on'); }
$('fbDX').onclick = closeDlg;


  let lastMin = -1, waveT = -1;
  const BLOCK = [[HG.G.position.x, HG.G.position.z, 1.9], [ORR.G.position.x, ORR.G.position.z, 1.7], ...RUNE_OBJ.map(o => [o.x, o.z, .7]), ...COLPOS.map(([x, z]) => [x, z, 1.25])];
  function collide(nx, nz) { let r = Math.hypot(nx, nz); if (r > RW - 1.5) { const k = (RW - 1.5) / r; nx *= k; nz *= k; } r = Math.hypot(nx, nz); if (r < 6.6) { const k = 6.6 / Math.max(r, .001); nx *= k; nz *= k; }
    for (const [x, z, rad] of BLOCK) { const dx = nx - x, dz = nz - z, d = Math.hypot(dx, dz); if (d < rad) { nx = x + dx / d * rad; nz = z + dz / d * rad; } } return [nx, nz]; }
  const statueReady = loadStatue().catch(e => console.warn('Aethelia statue failed to load', e));
  return { sc: S, hot: HOT, panels: PANELS, spawn: { x: 0, z: 15.2, yaw: 0, pitch: .16 }, statueReady, AETH,
    get dlgOpen() { return DLG.open; }, closeDlg, openDlg,
    enter() { }, leave() { closeDlg(); },
    collide, words() { if (DLG.open) { $('fbDlgN').textContent = L2('AETHELIA', 'АЭТЕЛИЯ'); $('fbDlgT').textContent = L2('Keeper of Time', 'Хранительница Времени'); } },
    tick(t, dt, cam, nearH, player) { const tm = t * MOT;
  // the time of day
  const D = dayAt(t); skyM.uniforms.uDay.value.copy(D.c).multiplyScalar(.7 + D.k * .3); rayMat.uniforms.uC.value.copy(D.c); rayMat.uniforms.uT.value = t;
  key.color.copy(D.c).lerp(_c2.set(1, 1, 1), .4); key.intensity = 1.35 * D.k; hemi.intensity = .3 + D.k * .12; fill.color.copy(D.c);
  WINDOWS.forEach(w => { const k = (.2 + .8 * Math.pow(Math.max(0, Math.cos(w.a - D.sun)), 2)) * D.k; w.rays[0].material.uniforms.uK.value = k; w.rays.forEach(r => r.scale.x = .7 + k * .5); });
  // a minute passes: the hand of light completes its round, a wave crosses the floor, the bell sounds
  floorGlow.uniforms.uT.value = t; const min = Math.floor(t / 60); if (min !== lastMin) { if (lastMin >= 0) { waveT = 0; ctx.bell(); } lastMin = min; }
  if (waveT >= 0) { waveT += dt; floorGlow.uniforms.uWave.value = 6 + waveT * 7; if (waveT > 2.4) { waveT = -1; floorGlow.uniforms.uWave.value = -1; } }
  // the great clock: slow hands, gears that turn
  CLK.hS.rotation.z = -(t / 120) * TAU; CLK.hM.rotation.z = -(t / 2400) * TAU - 1.1; CLK.hH.rotation.z = -(t / 28800) * TAU - 2.6; CLK.gears.forEach(g => g.g.rotation.z = tm * .05 * g.sp); CLK.glow.material.opacity = .18 + Math.sin(t * .4) * .06;
  // the hourglass
  HG.G.rotation.y = tm * .08; HG.G.position.y = 4.6 + Math.sin(tm * .35) * .15; HG.glow.material.opacity = .35 + Math.sin(t * .8) * .08;
  for (let i = 0; i < HG.N; i++) { const down = i % 2 === 0, s = HG.seedA[i], u = (tm * (down ? .32 : .26) + s) % 1; const y = down ? .45 - u * (HG.H * 2 - .9) : -.45 + u * (HG.H * 2 - 1.0); const a = s * 80 + tm * (down ? 0 : 2.2), rad = down ? .02 + Math.abs(y) * .012 : .05 + Math.abs(y) * .02;
    HG.pos[i * 3] = Math.cos(a) * rad; HG.pos[i * 3 + 1] = y; HG.pos[i * 3 + 2] = Math.sin(a) * rad; } HG.geo.attributes.position.needsUpdate = true;
  // the orrery
  ORR.PL.forEach(p => { p.arm.rotation.y = p.a0 + tm * p.sp * .25; p.mo.forEach(m => m.mg.rotation.y = tm * m.sp); }); ORR.meridian.rotation.y = tm * .05; ORR.meridian.rotation.z = Math.sin(tm * .1) * .2; ORR.base.rotation.z = tm * .1; ORR.base2.rotation.z = -tm * .175; ORR.G.position.y = 4.8 + Math.sin(tm * .3 + 1) * .12;
  // the broken clock: frozen, but the freed shards breathe and the stuck gears twitch
  BRK.shards.forEach(s => { if (!s.free) return; s.m.position.y = s.p0.y + Math.sin(tm * .4 + s.ph) * .05; s.m.rotation.z = s.r0.z + Math.sin(tm * .3 + s.ph) * .03; });
  BRK.frags.forEach(f => { f.m.position.y = f.p0.y + Math.sin(tm * .5 + f.ph) * .04; f.m.rotation.x = tm * .1 + f.ph; }); BRK.gears.forEach(g => g.g.rotation.z = Math.sin(t * 3 + g.ph) * .03 + (Math.floor(t + g.ph) % 7 === 0 ? .05 : 0)); BRK.L.intensity = .8 + Math.sin(t * 1.7) * .15;
  // mirrors, runes, rings, pendulum, watches, columns
  MIR.forEach(m => m.gm.uniforms.uT.value = t);
  RUNE_OBJ.forEach((o, k) => { o.pl.position.y = 1.6 + Math.sin(tm * .8 + k) * .08; o.pl.lookAt(cam.position.x, o.pl.position.y + o.G.position.y, cam.position.z); const near2 = nearH && nearH.rune === k; o.mat.opacity += ((near2 ? 1 : .45 + .2 * Math.sin(t * 1.2 + k * .9)) - o.mat.opacity) * Math.min(1, dt * 4); o.gl.material.opacity = o.mat.opacity * .4; });
  CEL.forEach(c => c.G.rotation.y = c.ph + tm * c.sp); auraS.material.opacity = .18 + Math.sin(t * .5) * .05;
  PEN.pivot.rotation.y = tm * .012; PEN.arm.rotation.z = Math.sin(t * TAU / PEN.period) * .13 * (REDUCED ? .3 : 1);
  WATCH.forEach(w => { w.G.position.y = w.y + Math.sin(tm * .5 + w.ph) * .2; w.G.rotation.y += dt * .1 * MOT; w.lidP.rotation.y = -(Math.sin(tm * .25 * w.sp + w.ph) * .5 + .5) * 1.9; w.hp.rotation.z = -Math.floor(t * w.sp) / 60 * TAU; });
  for (let k = 0; k < COLS; k++) { const [x, z] = COLPOS[k]; q4.setFromEuler(new T.Euler(Math.PI / 2 + Math.sin(tm * .3 + k) * .12, 0, Math.cos(tm * .25 + k) * .12)); m4.compose(v4.set(x, 3.6 + Math.sin(tm * .4 + k * .7) * .5 + (k % 3) * 2.3, z), q4, one); ringI.setMatrixAt(k, m4); } ringI.instanceMatrix.needsUpdate = true;
  dust.uniforms.uT.value = t; skyM.uniforms.uT.value = t;
      if (DLG.open && Math.hypot(player.x, player.z - 7.1) > 7) closeDlg(); } };
}
const DLG_HTML = `<section id="fbDlg" class="glass" role="dialog" aria-labelledby="fbDlgN" aria-live="polite">
  <button class="x" id="fbDX" aria-label="Close">×</button>
  <header><i><svg viewBox="0 0 24 24"><path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/></svg></i><div><h2 id="fbDlgN">AETHELIA</h2><small id="fbDlgT">Keeper of Time</small></div></header>
  <div class="say" id="fbSay"></div><div class="ch" id="fbCh"></div></section>`;
window.Sanctuary = { create };
})();
