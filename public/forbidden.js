// Infinite Library — The Forbidden: a hidden chamber reached through the portal at the top of the hall's staircase.
// Its own scene, renderer and interface; built the first time the portal is used. Exposes window.Forbidden.
(function () {
  'use strict';
  if (!window.THREE || !window.THREE_ADDONS) return;
  const T = THREE, { RoundedBoxGeometry } = THREE, { EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, RoomEnvironment } = THREE_ADDONS;
  const CSS = '#fb{color-scheme:dark;--glass:rgba(14,11,20,.58);--glassB:rgba(212,168,87,.22);--gold:#d4a857;--goldT:#ecd49b;--txt:#efe6d4;--txt2:#b9ad98;--vio:#a78bfa;--serif:"EB Garamond",Georgia,serif;--disp:"Cinzel",Georgia,serif;--sat:env(safe-area-inset-top);--sab:env(safe-area-inset-bottom);--sal:env(safe-area-inset-left);--sar:env(safe-area-inset-right)}#fb *{box-sizing:border-box;min-width:0}#fb{position:fixed;inset:0;z-index:95;background:#07060b;color:var(--txt);font:16px/1.5 var(--serif);overflow:hidden;-webkit-tap-highlight-color:transparent}#fb.fb-off{display:none}#fb button{font:inherit;color:inherit;cursor:pointer}#fb :focus-visible{outline:2px solid var(--gold);outline-offset:2px}#fb .glass{background:var(--glass);border:1px solid var(--glassB);backdrop-filter:blur(12px) saturate(1.2);-webkit-backdrop-filter:blur(12px) saturate(1.2);box-shadow:0 10px 30px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,235,190,.06)}@media (prefers-reduced-motion:reduce){#fb *,#fb *::before,#fb *::after{animation:none!important;transition:none!important}}#fb #fbGl{position:fixed;inset:0;display:block;width:100%;height:100%;touch-action:none;cursor:grab}#fb #fbGl:active{cursor:grabbing}#fb .hud{position:fixed;z-index:5;pointer-events:none}#fb .hud>*{pointer-events:auto}#fb #fbTl{top:calc(14px + var(--sat));left:calc(16px + var(--sal))}#fb #fbTl h1{font:600 15px/1 var(--disp);letter-spacing:.32em;color:var(--goldT);margin:0;text-shadow:0 2px 12px rgba(0,0,0,.7)}#fb #fbTl p{margin:6px 0 0;font-style:italic;font-size:14px;color:var(--txt2);text-shadow:0 2px 10px rgba(0,0,0,.8)}#fb #fbTr{top:calc(12px + var(--sat));right:calc(14px + var(--sar));display:flex;gap:8px;align-items:center}#fb .pill{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 14px;border-radius:999px;font-size:14px;color:var(--txt)}#fb .pill svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}#fb #fbKey{color:var(--goldT)}#fb #fbKey b{font-weight:500;color:var(--txt2)}#fb #fbBack{border:1px solid var(--glassB)}#fb #fbBack:hover{border-color:var(--gold)}#fb #fbHint{bottom:calc(16px + var(--sab));left:50%;transform:translateX(-50%);font-size:14px;color:var(--txt2);padding:8px 16px;border-radius:999px;white-space:nowrap;transition:opacity .8s}#fb #fbProto{bottom:calc(16px + var(--sab));right:calc(16px + var(--sar));font-size:13px;color:#8f8575;font-style:italic}@media(max-width:640px){#fb #fbTl p,#fb #fbProto{display:none}#fb #fbTl h1{font-size:13px;letter-spacing:.2em}#fb .pill{padding:0 11px}#fb #fbHint{bottom:calc(150px + var(--sab));font-size:13px}#fb #fbKey span{display:none}}#fb #fbPrompt{position:fixed;z-index:6;left:0;top:0;transform:translate(-50%,-100%);display:flex;align-items:center;gap:10px;padding:7px 14px 7px 7px;border-radius:999px;font-size:15px;color:var(--txt);opacity:0;transition:opacity .25s;pointer-events:none;white-space:nowrap}#fb #fbPrompt.on{opacity:1;pointer-events:auto}#fb #fbPrompt kbd{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;border:1px solid var(--gold);color:var(--goldT);font:600 13px var(--disp)}#fb #fbPrompt small{display:block;font-size:12px;color:var(--txt2);font-style:italic;line-height:1.1}#fb #fbPrompt::after{content:"";position:absolute;left:50%;bottom:-9px;width:1px;height:9px;background:linear-gradient(var(--gold),transparent)}#fb #fbPanel{position:fixed;z-index:7;right:calc(16px + var(--sar));top:50%;transform:translate(20px,-50%);width:min(340px,calc(100vw - 32px));padding:22px 22px 18px;border-radius:16px;opacity:0;pointer-events:none;transition:opacity .35s,transform .35s}#fb #fbPanel.on{opacity:1;transform:translate(0,-50%);pointer-events:auto}#fb #fbPanel .k{font:500 12px var(--disp);letter-spacing:.2em;color:var(--vio)}#fb #fbPanel h2{font:600 22px/1.15 var(--disp);color:var(--goldT);margin:8px 0 10px}#fb #fbPanel p{margin:0 0 12px;color:var(--txt);font-size:16px}#fb #fbPanel dl{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:0 0 16px;font-size:14px}#fb #fbPanel dt{color:var(--txt2)}#fb #fbPanel dd{margin:0}#fb .seals{display:flex;gap:6px;margin:2px 0 16px}#fb .seals i{width:22px;height:22px;border-radius:50%;border:1px solid rgba(167,139,250,.5);display:grid;place-items:center;font-style:normal;font-size:11px;color:var(--vio)}#fb .seals i.b{background:rgba(167,139,250,.22);color:#efe6ff}#fb #fbPanel .row{display:flex;gap:8px;flex-wrap:wrap}#fb .btn{border:1px solid var(--glassB);background:rgba(255,240,210,.04);border-radius:10px;min-height:44px;padding:0 16px;font-size:15px}#fb .btn:hover{border-color:var(--gold)}#fb .btn.pri{background:rgba(212,168,87,.16);border-color:rgba(212,168,87,.55);color:var(--goldT)}#fb .btn[disabled]{opacity:.55;cursor:not-allowed}#fb #fbClose{position:absolute;top:10px;right:10px;width:44px;height:44px;border:0;background:none;color:var(--txt2);font-size:22px}@media(max-width:640px){#fb #fbPanel{top:auto;bottom:calc(12px + var(--sab));right:16px;transform:translateY(20px)}#fb #fbPanel.on{transform:none}}#fb #fbJoy{position:fixed;z-index:5;left:calc(22px + var(--sal));bottom:calc(22px + var(--sab));width:116px;height:116px;border-radius:50%;display:none;touch-action:none}#fb #fbJoy i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(212,168,87,.25);border:1px solid rgba(212,168,87,.5)}@media (pointer:coarse){#fb #fbJoy{display:block}}#fb #fbVeil{position:fixed;inset:0;z-index:9;background:#07060b;display:grid;place-items:center;transition:opacity 1.6s}#fb #fbVeil.off{opacity:0;pointer-events:none}#fb #fbVeil div{text-align:center}#fb #fbVeil b{display:block;font:600 14px var(--disp);letter-spacing:.4em;color:var(--goldT)}#fb #fbVeil span{font-style:italic;color:var(--txt2);font-size:14px}';
  const HTML = '<canvas id="fbGl" aria-label="3D view of The Forbidden chamber"></canvas>\n<div class="hud" id="fbTl"><h1>THE FORBIDDEN</h1><p>a chamber above the endless stair</p></div>\n<div class="hud" id="fbTr">\n  <div class="pill glass" id="fbKey" title="Keys found"><svg viewBox="0 0 24 24"><circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/></svg><span>Portal key</span> <b>1 / 7</b></div>\n  <button class="pill glass" id="fbBack" aria-label="Back to the library"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>Library</button>\n</div>\n<div class="hud glass" id="fbHint">Drag to look · WASD or arrows to walk</div>\n\n\n\n<div id="fbPrompt" class="glass" role="button" tabindex="-1"><kbd>E</kbd><div><span id="fbPT"></span><small id="fbPS"></small></div></div>\n<aside id="fbPanel" class="glass" aria-live="polite"><button id="fbClose" aria-label="Close">×</button><div id="fbPBody"></div></aside>\n<div id="fbJoy" class="glass" aria-hidden="true"><i></i></div>\n<div id="fbVeil"><div><b>THE FORBIDDEN</b><span id="fbVS">opening the portal…</span></div></div>';
  let api = null, root = null, onLeave = null;
  function build(opts) {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'fb'; root.className = 'fb-off'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'The Forbidden'); root.innerHTML = HTML; document.body.appendChild(root);
// ---------- setup and adaptive quality ----------
const $ = id => document.getElementById(id);
const coarse = matchMedia('(pointer:coarse)').matches;
let Q = ({ low: 'low', medium: 'medium', high: 'high', ultra: 'high' })[opts.quality] || (coarse || navigator.hardwareConcurrency <= 4 ? 'medium' : 'high');
const QUAL = { high: { dpr: 1.6, shadow: 1024, dust: 1400, bloom: true, samples: 2 }, medium: { dpr: 1.15, shadow: 512, dust: 700, bloom: true, samples: 0 }, low: { dpr: .9, shadow: 0, dust: 300, bloom: false, samples: 0 } };
let P = QUAL[Q];
const canvas = $('fbGl');
const R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio, P.dpr));
R.setSize(innerWidth, innerHeight, false);
R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.NoToneMapping;
R.shadowMap.enabled = P.shadow > 0; R.shadowMap.type = T.PCFSoftShadowMap;
const S = new T.Scene();
S.background = new T.Color(0x05040a);
S.fog = new T.FogExp2(0x0b0916, .028);
const cam = new T.PerspectiveCamera(62, innerWidth / innerHeight, .05, 140);
const pm = new T.PMREMGenerator(R);
S.environment = pm.fromScene(new RoomEnvironment(), .04).texture;

// seeded random so the chamber is the same for every visitor
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const rr = (a, b) => a + (b - a) * rnd();
const TAU = Math.PI * 2;
function canvasTex(w, h, draw, rep, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
}
function speckle(g, w, h, n, a) { for (let i = 0; i < n; i++) { const v = rnd() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, rr(1, 3), rr(1, 3)); } }

// invented glyphs: the chamber's own script, drawn from strokes and circles
function glyph(g, x, y, s, k) {
  let sd = k * 97 + 13; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.save(); g.translate(x, y); g.beginPath();
  const n = 2 + (r() * 3 | 0);
  g.moveTo(0, -s); g.lineTo(0, s * (r() > .5 ? 1 : .4));
  for (let i = 0; i < n; i++) {
    const t = r(), yy = -s + r() * 2 * s, xx = (r() - .5) * s * 1.4;
    if (t < .35) { g.moveTo(0, yy); g.lineTo(xx, yy + (r() - .5) * s); }
    else if (t < .6) { g.moveTo(xx + s * .25, yy); g.arc(xx, yy, s * .25, 0, TAU); }
    else if (t < .8) { g.moveTo(-s * .5, yy); g.lineTo(s * .5, yy); }
    else { g.moveTo(xx, yy); g.quadraticCurveTo(xx + s * .6, yy - s * .5, xx, yy - s); }
  }
  g.stroke(); g.restore();
}
function glyphRow(g, x0, x1, y, s, k0, gap = 1.6) { let k = k0; for (let x = x0; x < x1; x += s * gap) glyph(g, x, y, s / 2, k++); }

// ---------- textures ----------
const TX = {};
TX.stone = canvasTex(512, 512, (g, w, h) => { // dark ashlar blocks with soft variation
  g.fillStyle = '#2a2730'; g.fillRect(0, 0, w, h);
  const bh = 64; for (let row = 0; row < h / bh; row++) { const off = row % 2 ? 0 : 64; for (let x = -128; x < w; x += 128) {
    const v = rr(-10, 10); g.fillStyle = `rgb(${42 + v},${39 + v},${48 + v})`; g.fillRect(x + off + 2, row * bh + 2, 124, bh - 4);
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,250,240' : '0,0,0'},${rr(.02, .05)})`; g.beginPath(); g.ellipse(x + off + rr(10, 118), row * bh + rr(8, 56), rr(8, 40), rr(4, 14), rr(0, 3), 0, TAU); g.fill(); } } }
  g.strokeStyle = 'rgba(6,5,10,.8)'; g.lineWidth = 3; for (let row = 0; row <= h / bh; row++) { g.beginPath(); g.moveTo(0, row * bh); g.lineTo(w, row * bh); g.stroke(); const off = row % 2 ? 0 : 64; for (let x = -128; x < w; x += 128) { g.beginPath(); g.moveTo(x + off, row * bh); g.lineTo(x + off, row * bh + bh); g.stroke(); } }
  speckle(g, w, h, 9000, .08);
}, [.25, .25]);
TX.stoneBump = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#303030'; g.lineWidth = 5; for (let row = 0; row <= 8; row++) { g.beginPath(); g.moveTo(0, row * 64); g.lineTo(w, row * 64); g.stroke(); const off = row % 2 ? 0 : 64; for (let x = -128; x < w; x += 128) { g.beginPath(); g.moveTo(x + off, row * 64); g.lineTo(x + off, row * 64 + 64); g.stroke(); } } speckle(g, w, h, 12000, .25); }, [.25, .25], false);
TX.trim = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3b3640'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, .1); for (let i = 0; i < 20; i++) { g.strokeStyle = `rgba(255,255,255,${rr(.02, .05)})`; g.beginPath(); g.moveTo(rnd() * w, 0); g.bezierCurveTo(rnd() * w, h / 3, rnd() * w, h / 2, rnd() * w, h); g.stroke(); } }, [.5, .5]);
TX.wood = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2a1810'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${rnd() > .5 ? '90,55,30' : '10,5,2'},${rr(.15, .35)})`; g.lineWidth = rr(1, 3); g.beginPath(); const y = rnd() * h; g.moveTo(0, y); g.bezierCurveTo(w / 3, y + rr(-8, 8), w * .6, y + rr(-8, 8), w, y + rr(-6, 6)); g.stroke(); } }, [1, 1]);
TX.floor = canvasTex(2048, 2048, (g, w, h) => { // inlaid circular floor: slate, gold rings, a star rosette and a ring of glyphs
  const c = w / 2, sc = c / 16; // 16 m radius
  g.fillStyle = '#1b1a22'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${rnd() > .6 ? '150,140,170' : '0,0,0'},${rr(.03, .09)})`; g.lineWidth = rr(.5, 2.5); g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rr(-60, 60); y += rr(-60, 60); g.lineTo(x, y); } g.stroke(); }
  // radial flagstones
  g.strokeStyle = 'rgba(5,4,8,.85)'; g.lineWidth = 3;
  for (const [r0, r1, n] of [[4.8, 7.5, 24], [7.5, 10.2, 36], [11.4, 14.2, 48], [14.2, 16, 60]]) { for (let i = 0; i < n; i++) { const a = i / n * TAU + (n % 48 ? .02 : 0); g.beginPath(); g.moveTo(c + Math.cos(a) * r0 * sc, c + Math.sin(a) * r0 * sc); g.lineTo(c + Math.cos(a) * r1 * sc, c + Math.sin(a) * r1 * sc); g.stroke(); } }
  const ring = (r, wd, col) => { g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.arc(c, c, r * sc, 0, TAU); g.stroke(); };
  for (const r of [4.8, 7.5, 10.2, 11.4, 14.2]) ring(r, 3, 'rgba(5,4,8,.9)');
  // the glyph band between 10.2 and 11.4 m
  g.fillStyle = '#121018'; g.beginPath(); g.arc(c, c, 11.4 * sc, 0, TAU); g.arc(c, c, 10.2 * sc, 0, TAU, true); g.fill();
  ring(10.25, 4, '#a98445'); ring(11.35, 4, '#a98445'); ring(14.2, 3, 'rgba(169,132,69,.6)'); ring(7.5, 5, '#8f6e38');
  g.strokeStyle = '#c9a25a'; g.lineWidth = 3.2; g.lineCap = 'round';
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; g.save(); g.translate(c + Math.cos(a) * 10.8 * sc, c + Math.sin(a) * 10.8 * sc); g.rotate(a + Math.PI / 2); glyph(g, 0, 0, 18, i + 3); g.restore(); }
  // twelve-point star between 4.8 and 7.5 m
  g.strokeStyle = 'rgba(201,162,90,.75)'; g.lineWidth = 3.5; g.beginPath();
  for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU - Math.PI / 2, r = (i % 2 ? 5.1 : 7.3) * sc; const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - Math.PI / 2; g.fillStyle = '#b89350'; g.beginPath(); g.arc(c + Math.cos(a) * 6.3 * sc, c + Math.sin(a) * 6.3 * sc, 7, 0, TAU); g.fill(); }
  // spokes toward the twelve bays
  g.strokeStyle = 'rgba(169,132,69,.45)'; g.lineWidth = 2.5; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + TAU / 24; g.beginPath(); g.moveTo(c + Math.cos(a) * 11.4 * sc, c + Math.sin(a) * 11.4 * sc); g.lineTo(c + Math.cos(a) * 15.6 * sc, c + Math.sin(a) * 15.6 * sc); g.stroke(); }
  speckle(g, w, h, 60000, .06);
});
TX.floorRough = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { const v = rr(70, 200) | 0; g.fillStyle = `rgba(${v},${v},${v},${rr(.06, .2)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rr(10, 90), rr(6, 40), rr(0, 3), 0, TAU); g.fill(); } const c = w / 2, sc = c / 16; g.strokeStyle = '#303030'; g.lineWidth = 3; for (const r of [10.25, 11.35, 7.5]) { g.beginPath(); g.arc(c, c, r * sc, 0, TAU); g.stroke(); } }, null, false);
TX.band = canvasTex(1024, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(214,176,105,1)'; g.lineWidth = 3; g.lineCap = 'round'; glyphRow(g, 24, w - 10, 32, 34, 40, 1.45); g.fillStyle = 'rgba(214,176,105,.8)'; g.fillRect(0, 2, w, 2); g.fillRect(0, h - 4, w, 2); }, [1, 1]);
TX.halo = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
TX.blob = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
TX.edge = canvasTex(4, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
TX.ringMark = canvasTex(256, 256, (g, w, h) => { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 118, 0, TAU); g.stroke(); g.lineWidth = 1.5; g.setLineDash([6, 10]); g.beginPath(); g.arc(128, 128, 104, 0, TAU); g.stroke(); });
TX.runeRing = canvasTex(1024, 1024, (g, w, h) => { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; g.save(); g.translate(512 + Math.cos(a) * 455, 512 + Math.sin(a) * 455); g.rotate(a + Math.PI / 2); glyph(g, 0, 0, 22, 200 + i); g.restore(); } g.lineWidth = 2; for (const r of [420, 490]) { g.beginPath(); g.arc(512, 512, r, 0, TAU); g.stroke(); } });
const coverDraw = (g, w, h, gold) => {
  g.fillStyle = gold ? '#000' : '#1e1015'; g.fillRect(0, 0, w, h);
  if (!gold) { for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '90,40,50' : '0,0,0'},${rr(.05, .18)})`; g.fillRect(rnd() * w, rnd() * h, rr(1, 4), rr(1, 4)); } const gr = g.createRadialGradient(w / 2, h / 2, w * .1, w / 2, h / 2, w * .75); gr.addColorStop(0, 'rgba(120,60,70,.18)'); gr.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  const col = gold ? '#fff' : '#c29a52'; g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round';
  g.lineWidth = 6; g.strokeRect(34, 34, w - 68, h - 68); g.lineWidth = 2.5; g.strokeRect(52, 52, w - 104, h - 104);
  for (const [x, y] of [[52, 52], [w - 52, 52], [52, h - 52], [w - 52, h - 52]]) { g.beginPath(); g.arc(x, y, 18, 0, TAU); g.stroke(); }
  const cx = w / 2, cy = h * .5; g.lineWidth = 4;
  for (const r of [150, 118]) { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); }
  g.lineWidth = 3; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.save(); g.translate(cx + Math.cos(a) * 134, cy + Math.sin(a) * 134); g.rotate(a + Math.PI / 2); glyph(g, 0, 0, 9, 500 + i); g.restore(); }
  g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU - Math.PI / 2, r = i % 2 ? 46 : 104; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.lineWidth = 3.5; glyphRow(g, 96, w - 90, 110, 30, 700, 1.5); glyphRow(g, 96, w - 90, h - 110, 30, 720, 1.5);
  g.lineWidth = 2.5; glyphRow(g, 120, w - 110, h - 165, 20, 740, 1.6);
};
TX.cover = canvasTex(512, 720, (g, w, h) => coverDraw(g, w, h, false));
TX.coverGold = canvasTex(512, 720, (g, w, h) => coverDraw(g, w, h, true));
TX.pages = canvasTex(64, 512, (g, w, h) => { g.fillStyle = '#d8c9a4'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(90,70,40,${rr(.05, .22)})`; g.fillRect(0, y, w, 1); } const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(60,40,20,.35)'); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,40,20,.35)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
TX.sigil = canvasTex(256, 256, (g, w, h) => { g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 110, 0, TAU); g.stroke(); g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 7; i++) { const a = i * 3 / 7 * TAU - Math.PI / 2; const x = 128 + Math.cos(a) * 92, y = 128 + Math.sin(a) * 92; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.lineWidth = 5; glyph(g, 128, 128, 30, 999); });
TX.portal = canvasTex(4, 4, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); });

// ---------- materials ----------
const M = {
  stone: new T.MeshStandardMaterial({ map: TX.stone, bumpMap: TX.stoneBump, bumpScale: .025, roughness: .9, color: 0xb4aebf }),
  trim: new T.MeshStandardMaterial({ map: TX.trim, roughness: .72, color: 0xcfc8d4 }),
  wood: new T.MeshStandardMaterial({ map: TX.wood, roughness: .62, color: 0xd8b8a0 }),
  dark: new T.MeshStandardMaterial({ color: 0x07060b, roughness: 1 }),
  brass: new T.MeshStandardMaterial({ color: 0xb08a4a, metalness: .85, roughness: .38, envMapIntensity: .8 }),
  iron: new T.MeshStandardMaterial({ color: 0x24222a, metalness: .7, roughness: .5, envMapIntensity: .5 }),
  floor: new T.MeshStandardMaterial({ map: TX.floor, roughness: .68, roughnessMap: TX.floorRough, metalness: .05, envMapIntensity: .55 }),
  book: new T.MeshStandardMaterial({ roughness: .78, metalness: 0 }),
  flame: new T.SpriteMaterial({ map: TX.halo, color: 0xffb35c, blending: T.AdditiveBlending, depthWrite: false, transparent: true }),
  haloW: new T.SpriteMaterial({ map: TX.halo, color: 0xff9a45, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .5 }),
  haloV: new T.SpriteMaterial({ map: TX.halo, color: 0x8a5cff, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .4 })
};
const anim = []; // per-frame updaters
const sprite = (mat, x, y, z, s, parent = S) => { const sp = new T.Sprite(mat); sp.position.set(x, y, z); sp.scale.setScalar(s); parent.add(sp); return sp; };
const decal = (tex, color, opacity, add) => new T.MeshBasicMaterial({ map: tex, color, opacity, transparent: true, depthWrite: false, fog: !add, blending: add ? T.AdditiveBlending : T.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const flat = (mat, w, d, x, y, z, ry = 0, parent = S) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), mat); m.rotation.set(-Math.PI / 2, ry, 0, 'YXZ'); m.position.set(x, y + .005, z); m.renderOrder = 1; parent.add(m); return m; };
const shadowBlob = (x, z, w, d, o = .55, y = 0) => flat(decal(TX.blob, 0x000000, o, false), w, d, x, y, z);
const lightPool = (x, z, s, col, o, y = 0) => flat(decal(TX.blob, col, o, true), s, s, x, y, z);
const solid = (geo, mat, x, y, z, cast = true, recv = true, parent = S) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m; };

// ---------- the chamber ----------
const RW = 16, NB = 12, HALF = Math.PI / NB, AP = RW * Math.cos(HALF), BW = 2 * RW * Math.sin(HALF), TOP = 36;
const LEDGES = [4.4, 8.8, 13.2];
const DOORS = { 0: 'north', 3: 'east', 9: 'west' }, PORTAL = 6;
const bayAngle = i => i / NB * TAU; // 0 = straight ahead from the portal (-z)
const polar = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];

// floor
const floor = new T.Mesh(new T.CircleGeometry(RW + .6, 128), M.floor); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
{ // dark band where floor meets the walls
  const g = new T.RingGeometry(RW - 2.4, RW + .6, 96, 1), pa = g.attributes.position, uv = g.attributes.uv;
  for (let k = 0; k < pa.count; k++) { const r = Math.hypot(pa.getX(k), pa.getY(k)); uv.setXY(k, .5, (r - (RW - 2.4)) / 3); }
  const m = new T.Mesh(g, decal(TX.edge, 0x000000, .65, false)); m.rotation.x = -Math.PI / 2; m.position.y = .006; m.renderOrder = 1; S.add(m);
}

// wall bays: extruded stone panels with arched niches, bookcases set into them
const bookGeo = new T.BoxGeometry(1, 1, 1);
const bookList = []; // [x,y,z,w,h,d,ry,color]
const SPINES = [0x5a1e22, 0x24304a, 0x2f3d2a, 0x4a3420, 0x3a2346, 0x6a4a22, 0x1e2a33, 0x512a3a, 0x2b2a40, 0x6b2f1f];
function niche(shape, hw, y0, y1, rise) { // a rectangle with a segmental arch, added as a hole
  const r = (hw * hw + rise * rise) / (2 * rise), cy = y1 - r, a = Math.atan2(y1 - rise - cy, hw);
  const p = new T.Path(); p.moveTo(-hw, y0); p.lineTo(hw, y0); p.lineTo(hw, y1 - rise); p.absarc(0, cy, r, a, Math.PI - a, false); p.lineTo(-hw, y0); shape.holes.push(p);
}
function fillShelves(G, hw, y0, y1, depth) { // shelves and books inside one niche, in the bay's local frame
  const shelfH = .56; let y = y0 + .08;
  while (y + shelfH < y1) {
    solid(new T.BoxGeometry(hw * 2, .05, depth), M.wood, 0, y, -depth / 2 - .02, false, true, G);
    let x = -hw + .04;
    while (x < hw - .1) {
      const bw = rr(.045, .1), bh = rr(.32, .5) * (rnd() < .06 ? .7 : 1);
      if (rnd() < .035) { x += rr(.1, .3); continue; } // a gap where a book was taken
      const lean = rnd() < .04 ? rr(-.25, .25) : 0;
      bookList.push([G, x + bw / 2, y + .025 + bh / 2, -depth + .22 + rr(0, .05), bw, bh, rr(.24, .3), lean, SPINES[rnd() * SPINES.length | 0]]);
      x += bw + .004;
    }
    y += shelfH;
  }
  const back = solid(new T.PlaneGeometry(hw * 2, y1 - y0), M.wood, 0, (y0 + y1) / 2, -depth, false, true, G); back.material = M.wood;
}
for (let i = 0; i < NB; i++) {
  const a = bayAngle(i), G = new T.Group(); const [x, z] = polar(a, AP); G.position.set(x, 0, z); G.rotation.y = -a; S.add(G);
  const isDoor = i in DOORS || i === PORTAL, hw = 3.05, sh = new T.Shape(), E = BW / 2 + .02;
  sh.moveTo(-E, 0);
  if (isDoor) { // the doorway is cut up from the floor as part of the outline, with a round arch
    sh.lineTo(-1.5, 0); sh.lineTo(-1.5, 2.6); sh.absarc(0, 2.6, 1.5, Math.PI, 0, true); sh.lineTo(1.5, 0);
  }
  sh.lineTo(E, 0); sh.lineTo(E, TOP); sh.lineTo(-E, TOP); sh.lineTo(-E, 0);
  if (!isDoor) niche(sh, hw, .12, LEDGES[0] - .2, .7);
  niche(sh, hw, LEDGES[0] + .35, LEDGES[1] - .2, .7); niche(sh, hw, LEDGES[1] + .35, LEDGES[2] - .2, .9);
  niche(sh, 1.2, 18.5, 24, 1.2); // tall blind lancet above the inscription band
  const panel = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .9, bevelEnabled: false, curveSegments: 18 }), M.stone);
  panel.position.z = -.9; panel.receiveShadow = true; panel.castShadow = false; G.add(panel);
  // niche bookcases
  if (!isDoor) fillShelves(G, hw - .05, .12, LEDGES[0] - .9, .88);
  if (!isDoor) fillShelves(G, hw - .05, LEDGES[0] + .35, LEDGES[1] - .9, .88); else solid(new T.PlaneGeometry(hw * 2, 4), M.dark, 0, 6.6, -.88, false, false, G); fillShelves(G, hw - .05, LEDGES[1] + .35, LEDGES[2] - 1.1, .88);
  // the dark inside of the upper lancet
  solid(new T.PlaneGeometry(2.4, 5.6), M.dark, 0, 21.2, -1.2, false, false, G);
  // stone ledges running along the galleries, with a brass rail
  for (const [k, ly] of LEDGES.entries()) {
    solid(new T.BoxGeometry(BW + .05, .3, 1.1), M.trim, 0, ly + .15, -.35, false, true, G);
    solid(new T.BoxGeometry(BW + .05, .08, 1.25), M.trim, 0, ly + .32, -.35, false, true, G);
    if (k < 2) { solid(new T.BoxGeometry(BW, .035, .035), M.brass, 0, ly + 1.15, .15, false, false, G); for (let px = -BW / 2 + .4; px < BW / 2; px += .55) solid(new T.BoxGeometry(.025, .82, .025), M.brass, px, ly + .74, .15, false, false, G); }
  }
  // the inscription band: the chamber's oldest words, faintly gilded
  const band = new T.Mesh(new T.PlaneGeometry(BW, .9), new T.MeshStandardMaterial({ map: TX.band, transparent: true, color: 0x7a6440, emissive: 0xd6b069, emissiveMap: TX.band, emissiveIntensity: .32, roughness: .5, metalness: .4 }));
  band.position.set(0, 15.6, .02); G.add(band);
  solid(new T.BoxGeometry(BW + .05, .22, .5), M.trim, 0, 15.0, -.1, false, true, G); solid(new T.BoxGeometry(BW + .05, .22, .5), M.trim, 0, 16.2, -.1, false, true, G);
  // pilaster at the bay's left edge (the next bay adds the other)
  const pil = new T.Group(); pil.position.set(-BW / 2, 0, 0); pil.rotation.y = HALF; G.add(pil);
  solid(new T.BoxGeometry(1.0, TOP, .9), M.trim, 0, TOP / 2, -.2, false, true, pil);
  for (let f = -1; f <= 1; f++) solid(new T.BoxGeometry(.08, TOP - 2, .06), M.dark, f * .26, TOP / 2 + 1, .26, false, false, pil);
  for (const ly of [0, ...LEDGES, 15.0]) solid(new T.BoxGeometry(1.25, .4, 1.1), M.trim, 0, ly + .2, -.12, false, true, pil);
  // a candle sconce on each pilaster, at two heights
  for (const sy of [3.1, 7.5]) {
    solid(new T.CylinderGeometry(.06, .1, .25, 10), M.brass, 0, sy - .18, .42, false, false, pil);
    solid(new T.CylinderGeometry(.045, .045, .2, 8), new T.MeshStandardMaterial({ color: 0xe9dcc0, roughness: .8 }), 0, sy, .42, false, false, pil);
    const f = sprite(M.flame, 0, sy + .2, .42, .28, pil); const h = sprite(M.haloW, 0, sy + .2, .45, 1.9, pil);
    const ph = rnd() * 9; anim.push(t => { const k = .85 + Math.sin(t * 9 + ph) * .08 + Math.sin(t * 23 + ph) * .05; f.scale.set(.2 * k, .32 * k, 1); h.material.opacity = .42; });
  }
}
{ // books, all in one instanced mesh
  const im = new T.InstancedMesh(bookGeo, M.book, bookList.length), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(), c = new T.Color();
  bookList.forEach(([G, x, y, z, w, h, d, lean, col], k) => {
    G.updateMatrixWorld(true); v.set(x, y, z).applyMatrix4(G.matrixWorld); e.set(0, G.rotation.y, lean); q.setFromEuler(e); s.set(w, h, d); m4.compose(v, q, s); im.setMatrixAt(k, m4);
    c.setHex(col).multiplyScalar(rr(.7, 1.15)); im.setColorAt(k, c);
  });
  im.castShadow = false; im.receiveShadow = true; S.add(im);
}

// doorways: dark passages behind iron grilles, each with a faint light deep inside
// the portal: a vortex of stars cut exactly to the arch, deep rings receding, a bright rim
const portalMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vUv; uniform float uT;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
    void main(){
      vec2 q=vec2((vUv.x-.5)*3.0, vUv.y*4.1);
      float d = q.y<2.6 ? 1.5-abs(q.x) : 1.5-length(q-vec2(0.,2.6)); d=min(d,q.y+.02);
      if(d<0.) discard;
      vec2 p=q-vec2(0.,2.05); float r=length(p)+.001, a=atan(p.y,p.x);
      // a spiral drawn inward forever
      float tw=a+log(r)*2.2-uT*.35;
      vec2 sp=vec2(cos(tw),sin(tw))*r;
      float arms=.5+.5*sin(a*3.+log(r)*7.-uT*1.1);
      float cloud=fbm(rot(uT*.08+1.2/r*.15)*p*2.2+vec2(uT*.05,0.));
      float neb=smoothstep(.25,1.,cloud*.8+arms*.45);
      vec3 col=vec3(.02,.015,.07);
      col+=mix(vec3(.16,.06,.5),vec3(.12,.24,.7),smoothstep(.2,1.6,r))*neb*neb*.75;
      // receding rings: the feeling of depth
      float ring=fract(log(r)*2.4+uT*.32); col+=vec3(.55,.42,1.)*smoothstep(.06,0.,abs(ring-.5)-.0)*.0+vec3(.5,.38,1.)*pow(1.-abs(ring*2.-1.),14.)*.35*smoothstep(1.8,.2,r);
      // stars, swept round the centre
      vec2 sg=rot(uT*.12/(r+.4))*p*9.; vec2 cell=floor(sg); float sh=h(cell); vec2 so=fract(sg)-.5-(vec2(h(cell+3.1),h(cell+7.7))-.5)*.6;
      float star=smoothstep(.09,0.,length(so))*step(.82,sh)*(.6+.4*sin(uT*3.+sh*40.));
      col+=vec3(.9,.88,1.)*star*1.2;
      // a warm, slowly breathing core
      col+=vec3(1.,.8,.5)*exp(-r*4.)*(.9+.25*sin(uT*1.4));
      col+=vec3(.5,.3,1.)*exp(-r*1.6)*.16;
      // rim of light along the arch, shimmering
      float sh2=fbm(vec2(a*4.+uT*.6, uT*.3));
      col+=vec3(.6,.4,1.)*smoothstep(.2,0.,d)*(.35+.6*sh2);
      col+=vec3(1.,.86,.6)*smoothstep(.035,0.,d)*1.6;
      gl_FragColor=vec4(col, smoothstep(0.,.015,d)); }` });
function buildPortalFrame(G, a) {
  // carved arch moulding around the opening
  const sh = new T.Shape(); sh.moveTo(-1.95, 0); sh.lineTo(-1.95, 2.6); sh.absarc(0, 2.6, 1.95, Math.PI, 0, true); sh.lineTo(1.95, 0); sh.lineTo(1.5, 0); sh.lineTo(1.5, 2.6); sh.absarc(0, 2.6, 1.5, 0, Math.PI, false); sh.lineTo(-1.5, 0); sh.lineTo(-1.95, 0);
  const fr = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .28, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2, curveSegments: 40 }), M.trim); fr.castShadow = fr.receiveShadow = true; G.add(fr);
  const inner = new T.Mesh(new T.TorusGeometry(1.53, .035, 8, 64, Math.PI), M.brass); inner.position.set(0, 2.6, .33); G.add(inner);
  for (const s of [-1, 1]) solid(new T.BoxGeometry(.07, 2.6, .07), M.brass, s * 1.53, 1.3, .33, false, false, G);
  // runes along the arch that light up one after another
  const runes = [];
  const path = k => { const L1 = 2.6, L2 = Math.PI * 1.72, tot = 2 * L1 + L2; let d = k * tot; if (d < L1) return [-1.72, d + .15, 0]; d -= L1; if (d < L2) { const an = Math.PI - d / 1.72; return [Math.cos(an) * 1.72, 2.6 + Math.sin(an) * 1.72, an - Math.PI / 2]; } d -= L2; return [1.72, L1 - d + .15, 0]; };
  for (let k = 0; k < 21; k++) { const [x, y, rz] = path(k / 20 * .97), tex = canvasTex(64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineCap = 'round'; glyph(g, 32, 32, 20, 3000 + k); });
    const m = new T.Mesh(new T.PlaneGeometry(.26, .26), new T.MeshBasicMaterial({ map: tex, color: 0xcaa8ff, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.position.set(x, y, .34); m.rotation.z = rz; G.add(m); runes.push(m); }
  // keystone with a sigil
  const ks = solid(new T.BoxGeometry(.6, .75, .42), M.trim, 0, 4.62, .1, true, true, G);
  const kd = new T.Mesh(new T.CircleGeometry(.2, 32), new T.MeshBasicMaterial({ map: TX.sigil, color: 0xb490ff, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); kd.position.set(0, 4.62, .32); G.add(kd);
  // a low threshold of two half-round steps
  for (const [r, y] of [[2.5, .06], [2.05, .18]]) solid(new T.CylinderGeometry(r, r, .12, 40, 1, false, -Math.PI / 2, Math.PI), M.trim, 0, y, -.05, false, true, G);
  // glowing surface, set into the opening
  const surf = new T.Mesh(new T.PlaneGeometry(3.0, 4.1), portalMat); surf.position.set(0, 0, -.35); surf.geometry.translate(0, 2.05, 0); G.add(surf);
  // motes drawn into the portal
  const N = 220, g = new T.BufferGeometry(), pa = new Float32Array(N * 3);
  for (let k = 0; k < N; k++) { pa[k * 3] = rnd() * TAU; pa[k * 3 + 1] = rr(1.6, 3.4); pa[k * 3 + 2] = rnd(); }
  g.setAttribute('position', new T.BufferAttribute(pa, 3));
  const mm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `uniform float uT, uPx; varying float vA; void main(){ float l=fract(position.z+uT*.12); float e=l*l; float an=position.x+l*4.; float rad=position.y*(1.-e);
      vec3 p=vec3(cos(an)*rad*.75, 2.05+sin(an)*rad, mix(2.4,-.3,e)); vA=sin(l*3.1416)*(.4+e); vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=uPx*24./-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.72,.6,1.)*smoothstep(.5,0.,d)*vA,1.); }' });
  const pts = new T.Points(g, mm); pts.frustumCulled = false; G.add(pts);
  // stone fragments drifting round the arch
  const frags = []; for (let k = 0; k < 7; k++) { const m = new T.Mesh(new T.DodecahedronGeometry(rr(.07, .16), 0), M.trim); m.castShadow = true; G.add(m); frags.push({ m, a: k / 7 * TAU, r: rr(2.25, 2.7), sp: rr(.08, .14), ph: rnd() * 9 }); }
  // a rune circle on the floor in front, and the light it throws
  const [fx, fz] = polar(a, AP - 2.6);
  const circ = flat(new T.MeshBasicMaterial({ map: TX.runeRing, color: 0x9a78ff, transparent: true, opacity: .45, blending: T.AdditiveBlending, depthWrite: false }), 3.6, 3.6, fx, .02, fz);
  lightPool(fx, fz, 6, 0x6a4cff, .1);
  const halo = sprite(new T.SpriteMaterial({ map: TX.halo, color: 0x8a64ff, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .3 }), 0, 2.1, .6, 6, G);
  const pl = new T.PointLight(0x8a64ff, 1.4, 11, 2); pl.position.set(0, 2.2, 1.2); G.add(pl);
  anim.push(t => {
    portalMat.uniforms.uT.value = t; mm.uniforms.uT.value = t; mm.uniforms.uPx.value = dust.uniforms.uPx.value;
    runes.forEach((m, k) => { const w = Math.pow(.5 + .5 * Math.sin(t * 1.6 - k * .45), 6); m.material.opacity = .28 + w * .72; m.scale.setScalar(1 + w * .18); });
    kd.material.opacity = .7 + Math.sin(t * 1.4) * .2;
    frags.forEach(f => { const an = f.a + t * f.sp; f.m.position.set(Math.cos(an) * f.r * .8, 2.2 + Math.sin(an) * f.r, .9 + Math.sin(t * .7 + f.ph) * .15); f.m.rotation.set(t * .3 + f.ph, t * .2, f.ph); });
    circ.rotation.y = -t * .12; circ.material.opacity = .32 + Math.sin(t * 1.4) * .08;
    pl.intensity = 1.3 + Math.sin(t * 1.4) * .2; halo.material.opacity = .26 + Math.sin(t * 1.4) * .04;
  });
}
const doors = [];
for (const i of [...Object.keys(DOORS).map(Number), PORTAL]) {
  const a = bayAngle(i), G = new T.Group(); const [x, z] = polar(a, AP); G.position.set(x, 0, z); G.rotation.y = -a; S.add(G);
  const portal = i === PORTAL;
  // tunnel
  const tun = new T.Mesh(new T.BoxGeometry(3.1, 4.2, 7), new T.MeshStandardMaterial({ map: TX.stone, color: 0x5c5866, roughness: .95, side: T.BackSide })); tun.position.set(0, 2.1, -4.4); tun.receiveShadow = true; G.add(tun);
  if (portal) buildPortalFrame(G, a);
  else {
    const glowC = i === 0 ? 0xff9a50 : i === 3 ? 0x5d7bff : 0x9a5cff;
    const far = new T.Mesh(new T.PlaneGeometry(3.0, 4.1), new T.MeshBasicMaterial({ color: glowC, transparent: true, opacity: .1, fog: false })); far.position.set(0, 2.05, -7.8); G.add(far);
    sprite(new T.SpriteMaterial({ map: TX.halo, color: glowC, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .35 }), 0, 1.8, -7.2, 4, G);
    const bars = new T.InstancedMesh(new T.CylinderGeometry(.035, .035, 4.1, 6), M.iron, 9), m4 = new T.Matrix4();
    for (let k = 0; k < 9; k++) { m4.makeTranslation(-1.28 + k * .32, 2.05, -.55); bars.setMatrixAt(k, m4); } bars.castShadow = true; G.add(bars);
    for (const by of [1.0, 2.6]) solid(new T.BoxGeometry(3.0, .08, .06), M.iron, 0, by, -.55, true, false, G);
    solid(new T.BoxGeometry(.34, .44, .12), M.brass, 0, 1.6, -.47, false, false, G);
    doors.push({ i, G, name: DOORS[i] });
  }
  // a medallion above the arch
  const med = new T.Mesh(new T.CircleGeometry(1.15, 48), new T.MeshStandardMaterial({ color: 0x2a2530, emissive: portal ? 0x9a7cff : 0xd6b069, emissiveMap: TX.sigil, emissiveIntensity: portal ? .9 : .55, roughness: .5 }));
  med.position.set(0, 6.5, -.86); G.add(med); sprite(new T.SpriteMaterial({ map: TX.halo, color: portal ? 0x8a5cff : 0xd6a860, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .22 }), 0, 6.5, -.6, 4, G);
}

// the high darkness: a dome far above with a small oculus and moonlight falling through it
const dome = new T.Mesh(new T.SphereGeometry(RW + 1.5, 48, 24, 0, TAU, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: 0x0c0b14, roughness: 1, side: T.BackSide })); dome.position.y = TOP; dome.scale.y = .6; S.add(dome);
for (let i = 0; i < NB; i++) { // ribs fading into the dark
  const a = bayAngle(i) + HALF, rib = new T.Mesh(new T.TorusGeometry(RW - .2, .25, 6, 40, Math.PI / 2), M.trim); rib.position.y = TOP; rib.rotation.set(0, -a + Math.PI / 2, 0); rib.scale.set(1, .6, 1); rib.rotateX(0); S.add(rib);
}
const oculus = new T.Mesh(new T.CircleGeometry(1.7, 40), new T.MeshBasicMaterial({ color: 0x9fb4ff, fog: false })); oculus.rotation.x = Math.PI / 2; oculus.position.y = TOP + (RW + 1.5) * .6 - .3; S.add(oculus);
const moon = new T.SpotLight(0x9fb2ff, 2.4, 80, .2, .6, 1); moon.position.set(0, oculus.position.y - .5, 0); moon.target.position.set(.6, 0, 1.2); S.add(moon, moon.target);
if (P.shadow) { moon.castShadow = true; moon.shadow.mapSize.set(P.shadow, P.shadow); moon.shadow.bias = -.0004; moon.shadow.normalBias = .03; moon.shadow.camera.near = 20; moon.shadow.camera.far = 70; moon.shadow.radius = 4; }
// soft volumetric shafts: open cones, brightest at the top, fading toward the floor
const shaftMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uC: { value: new T.Color(0x8fa4ff) }, uO: { value: .055 }, uT: { value: 0 } },
  vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv;}',
  fragmentShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform vec3 uC; uniform float uO; uniform float uT; void main(){ float f=pow(abs(dot(vN,vV)),1.8); float y=smoothstep(0.,.35,vUv.y)*mix(.35,1.,vUv.y); float fl=.85+.15*sin(uT*.6+vUv.x*18.); gl_FragColor=vec4(uC*f*y*uO*fl,1.); }' });
for (const [ox, oz, r0, r1, o] of [[0, 0, 1.5, 4.6, 1], [.7, .5, .7, 2.6, .8], [-.6, -.4, .5, 1.9, .7]]) {
  const h = oculus.position.y - .4, sh = new T.Mesh(new T.CylinderGeometry(r0, r1, h, 32, 1, true), shaftMat.clone()); sh.material.uniforms.uO.value = .05 * o; sh.position.set(ox * .5, h / 2, oz * .5); sh.rotation.z = .02; S.add(sh); anim.push(t => sh.material.uniforms.uT.value = t);
}
lightPool(.4, .9, 9.5, 0x7d8fe0, .14);

// lights: deep violet and blue ambience, warm lamps nearer the floor
S.add(new T.HemisphereLight(0x3a3a78, 0x1a1020, .55));
S.add(new T.AmbientLight(0x241c3c, .35));
const fill = new T.DirectionalLight(0x5c58b0, .35); fill.position.set(-8, 20, 10); S.add(fill);

// ---------- central platform and the sealed book ----------
const steps = [[5.0, .22], [4.2, .22], [3.4, .22]]; let sy = 0;
for (const [r, h] of steps) { const st = solid(new T.CylinderGeometry(r, r + .05, h, 64), M.trim, 0, sy + h / 2, 0, true, true); sy += h; const lip = solid(new T.TorusGeometry(r - .02, .022, 6, 96), M.brass, 0, sy - .01, 0, false, false); lip.rotation.x = Math.PI / 2; }
shadowBlob(0, 0, 12.5, 12.5, .5);
const PED_TOP = sy + 1.25;
{ const prof = [[0, 0], [.95, 0], [.95, .12], [.78, .2], [.55, .32], [.5, .9], [.56, 1.0], [.8, 1.12], [.82, 1.25], [0, 1.25]].map(([x, y]) => new T.Vector2(x, y));
  const ped = new T.Mesh(new T.LatheGeometry(prof, 48), M.trim); ped.position.y = sy; ped.castShadow = ped.receiveShadow = true; S.add(ped);
  const pr = solid(new T.TorusGeometry(.79, .03, 8, 64), M.brass, 0, PED_TOP - .02, 0, false, false); pr.rotation.x = Math.PI / 2;
  const disc = new T.Mesh(new T.CircleGeometry(.72, 48), new T.MeshStandardMaterial({ color: 0x231d33, emissive: 0x8a5cff, emissiveMap: TX.sigil, emissiveIntensity: .9, roughness: .4 })); disc.rotation.x = -Math.PI / 2; disc.position.y = PED_TOP + .004; S.add(disc);
}
const BOOK_Y = PED_TOP + 1.55;
const book = new T.Group(); book.position.set(0, BOOK_Y, 0); S.add(book);
const BWd = 1.5, BH = 2.1, BT = .5;
const OPEN = {}; // parts that move when the codex opens
TX.inner = canvasTex(512, 720, (g, w, h) => { // the first page: glyphs that glow once it is unsealed
  g.fillStyle = '#d9c9a3'; g.fillRect(0, 0, w, h);
  const gr = g.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, w * .8); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(1, 'rgba(90,60,30,.45)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#7a4e1c'; g.lineCap = 'round'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, 200, 92, 0, TAU); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(w / 2, 200, 74, 0, TAU); g.stroke();
  g.lineWidth = 4; glyph(g, w / 2, 200, 40, 1200);
  g.lineWidth = 2.4; for (let r = 0; r < 12; r++) glyphRow(g, 60, w - 50, 345 + r * 30, 17, 1300 + r * 13, 1.55);
});
TX.innerGlow = canvasTex(512, 720, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, 200, 92, 0, TAU); g.stroke(); g.lineWidth = 4; glyph(g, w / 2, 200, 40, 1200); g.lineWidth = 2.4; for (let r = 0; r < 12; r++) glyphRow(g, 60, w - 50, 345 + r * 30, 17, 1300 + r * 13, 1.55); });
{
  const coverMat = new T.MeshStandardMaterial({ map: TX.cover, emissive: 0xd8b06a, emissiveMap: TX.coverGold, emissiveIntensity: .42, roughness: .62, metalness: .15, envMapIntensity: .5 });
  const sideMat = new T.MeshStandardMaterial({ color: 0x1e1015, roughness: .7 });
  const pageSide = new T.MeshStandardMaterial({ map: TX.pages, roughness: .9 });
  solid(new T.BoxGeometry(BWd - .08, BH - .1, BT - .12), [pageSide, sideMat, pageSide, pageSide, sideMat, sideMat], .04, 0, 0, true, true, book);
  // the page revealed under the cover, and the inside of the cover itself
  const innerMat = new T.MeshStandardMaterial({ map: TX.inner, emissive: 0xffc070, emissiveMap: TX.innerGlow, emissiveIntensity: 0, roughness: .9 });
  const inner = new T.Mesh(new T.PlaneGeometry(BWd - .1, BH - .12), innerMat); inner.position.set(.04, 0, (BT - .12) / 2 + .004); book.add(inner); OPEN.innerMat = innerMat;
  // back cover, fixed
  const back = new T.Mesh(new RoundedBoxGeometry(BWd + .06, BH + .06, .07, 3, .025), [sideMat, sideMat, sideMat, sideMat, sideMat, coverMat]); back.position.z = -(BT / 2 - .03); book.add(back);
  for (const cx of [-1, 1]) for (const cy of [-1, 1]) solid(new T.BoxGeometry(.16, .16, .09), M.brass, cx * (BWd / 2 - .02), cy * (BH / 2 - .02), -(BT / 2 - .03), false, false, book);
  // front cover on a hinge at the spine
  const hinge = new T.Group(); hinge.position.set(-BWd / 2, 0, BT / 2 - .03); book.add(hinge); OPEN.hinge = hinge;
  const front = new T.Mesh(new RoundedBoxGeometry(BWd + .06, BH + .06, .07, 3, .025), [sideMat, sideMat, sideMat, sideMat, coverMat, sideMat]); front.position.x = BWd / 2; hinge.add(front);
  const lining = new T.Mesh(new T.PlaneGeometry(BWd - .06, BH - .06), new T.MeshStandardMaterial({ map: TX.inner, color: 0xb9a37c, roughness: .9 })); lining.position.set(BWd / 2, 0, -.037); lining.rotation.y = Math.PI; hinge.add(lining);
  for (const cx of [-1, 1]) for (const cy of [-1, 1]) solid(new T.BoxGeometry(.16, .16, .09), M.brass, BWd / 2 + cx * (BWd / 2 - .02), cy * (BH / 2 - .02), 0, false, false, hinge);
  const sealMat = new T.MeshStandardMaterial({ color: 0x1a1426, emissive: 0xa47cff, emissiveMap: TX.sigil, emissiveIntensity: 1.6 });
  const seal = new T.Mesh(new T.CircleGeometry(.24, 40), sealMat); seal.position.set(BWd / 2, 0, .042); hinge.add(seal); OPEN.sealMat = sealMat;
  const sealRing = new T.Mesh(new T.TorusGeometry(.26, .03, 8, 40), M.brass); sealRing.position.copy(seal.position); hinge.add(sealRing);
  // loose leaves that fan out after the cover
  OPEN.leaves = [];
  const leafMat = new T.MeshStandardMaterial({ map: TX.inner, color: 0xe8dcc0, roughness: .9, side: T.DoubleSide, emissive: 0x3a2810, emissiveIntensity: .25 });
  for (let k = 0; k < 7; k++) { const pv = new T.Group(); pv.position.set(-BWd / 2 + .03, 0, (BT - .12) / 2 + .006 + k * .002); const lf = new T.Mesh(new T.PlaneGeometry(BWd - .14, BH - .16), leafMat); lf.position.x = (BWd - .14) / 2; pv.add(lf); pv.visible = false; book.add(pv); OPEN.leaves.push(pv); }
  const spine = new T.Mesh(new T.CylinderGeometry(BT / 2 + .01, BT / 2 + .01, BH + .06, 24, 1, false, Math.PI, Math.PI), sideMat); spine.position.x = -BWd / 2 - .01; book.add(spine);
  for (let k = -2; k <= 2; k++) { const band = new T.Mesh(new T.CylinderGeometry(BT / 2 + .04, BT / 2 + .04, .07, 24, 1, false, Math.PI, Math.PI), M.brass); band.position.set(-BWd / 2 - .01, k * .38, 0); book.add(band); }
  OPEN.clasp = solid(new T.BoxGeometry(.5, .2, BT + .1), M.brass, BWd / 2 + .02, 0, 0, false, false, book);
  solid(new T.TorusGeometry(.12, .03, 8, 20), M.iron, 0, BH / 2 + .14, 0, false, false, book);
  // chains: links wrapped round the book, and four tethers down to the pedestal
  const link = new T.TorusGeometry(.055, .016, 6, 12), wrap = [], teth = [];
  const loop = (y, tilt) => { const hw = BWd / 2 + .06, hd = BT / 2 + .06, per = 2 * (2 * hw + 2 * hd), n = Math.round(per / .085);
    for (let k = 0; k < n; k++) { let d = k / n * per, x, z, ry; if (d < 2 * hw) { x = -hw + d; z = hd; ry = 0; } else if ((d -= 2 * hw) < 2 * hd) { x = hw; z = hd - d; ry = Math.PI / 2; } else if ((d -= 2 * hd) < 2 * hw) { x = hw - d; z = -hd; ry = 0; } else { d -= 2 * hw; x = -hw; z = -hd + d; ry = Math.PI / 2; }
      wrap.push([x, y + x * tilt, z, ry, k % 2 ? Math.PI / 2 : 0]); } };
  loop(.52, .12); loop(-.5, -.1);
  // (no tethers below: the codex hangs from the iron crown above)
  const build = (list) => { const mat = M.iron.clone(); mat.transparent = true; const lm = new T.InstancedMesh(link, mat, list.length), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    list.forEach(([x, y, z, ry, rot, vert], k) => { if (vert) e.set(rot, ry, 0, 'YXZ'); else e.set(Math.PI / 2, ry, rot, 'YXZ'); q.setFromEuler(e); m4.compose(new T.Vector3(x, y, z), q, new T.Vector3(1, 1, 1)); lm.setMatrixAt(k, m4); });
    lm.castShadow = true; book.add(lm); return lm; };
  OPEN.wrap = build(wrap);
}
// seven seals circling the codex: each key breaks one
const sealOrbit = new T.Group(); sealOrbit.position.set(0, BOOK_Y, 0); S.add(sealOrbit);
const SEALS = [];
for (let k = 0; k < 7; k++) { const m = new T.Mesh(new T.CircleGeometry(.17, 32), new T.MeshBasicMaterial({ map: TX.sigil, color: k === 0 ? 0x5a4a70 : 0xb08cff, transparent: true, opacity: k === 0 ? .5 : .9, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
  const a = k / 7 * TAU; m.position.set(Math.sin(a) * 1.55, Math.cos(a * 2) * .25, Math.cos(a) * 1.55); m.lookAt(0, m.position.y, 0); sealOrbit.add(m); SEALS.push({ m, base: m.material.opacity, burst: false }); }
// a pillar of light that rises out of the open book
const beam = new T.Mesh(new T.CylinderGeometry(.55, 1.15, 34, 32, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uO: { value: 0 }, uT: { value: 0 } },
  vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv;}',
  fragmentShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uO, uT; void main(){ float f=pow(abs(dot(vN,vV)),1.5); float y=(1.-vUv.y); float fade=smoothstep(0.,.08,y)*pow(1.-y,.6); float fl=.8+.2*sin(uT*3.+vUv.x*25.+y*12.); vec3 c=mix(vec3(1.,.82,.5),vec3(.6,.45,1.),y); gl_FragColor=vec4(c*f*fade*fl*uO,1.); }' }));
beam.position.y = BOOK_Y + 17; S.add(beam);
// sparks thrown off by breaking seals
const SPARK_N = 160, sparkGeo = new T.BufferGeometry(), sparkPos = new Float32Array(SPARK_N * 3), sparkVel = new Float32Array(SPARK_N * 3), sparkLife = new Float32Array(SPARK_N);
sparkGeo.setAttribute('position', new T.BufferAttribute(sparkPos, 3)); sparkGeo.setAttribute('aL', new T.BufferAttribute(sparkLife, 1));
const sparkMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uPx: { value: 1 } },
  vertexShader: 'attribute float aL; uniform float uPx; varying float vL; void main(){ vL=aL; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=uPx*30.*aL/-mv.z; gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'varying float vL; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(mix(vec3(.7,.55,1.),vec3(1.,.85,.55),vL)*smoothstep(.5,0.,d)*vL,1.); }' });
const sparks = new T.Points(sparkGeo, sparkMat); sparks.frustumCulled = false; S.add(sparks); let sparkI = 0;
function burst(p, n = 22) { for (let k = 0; k < n; k++) { const i = sparkI++ % SPARK_N; sparkPos.set([p.x, p.y, p.z], i * 3); const v = new T.Vector3(rr(-1, 1), rr(-.4, 1.2), rr(-1, 1)).normalize().multiplyScalar(rr(.8, 2.6)); sparkVel.set([v.x, v.y, v.z], i * 3); sparkLife[i] = 1; } }
book.traverse(o => { if (o.isMesh) o.castShadow = true; });
const bookLight = new T.PointLight(0x8f63ff, 2.6, 7.5, 2); bookLight.position.set(0, BOOK_Y - .2, 0); S.add(bookLight);
const bookHalo = sprite(M.haloV, 0, BOOK_Y, 0, 6.5);
const runeMat = new T.MeshBasicMaterial({ map: TX.runeRing, color: 0x9d7cff, transparent: true, opacity: .45, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
const runes = [[2.0, .35, .08], [2.5, -.25, -.05]].map(([s, tx, sp]) => { const m = new T.Mesh(new T.PlaneGeometry(s * 2, s * 2), runeMat.clone()); m.position.set(0, BOOK_Y, 0); m.rotation.x = Math.PI / 2 + tx; S.add(m); return { m, sp, tx }; });
runes[1].m.material.opacity = .28;
lightPool(0, 0, 8, 0x7a4cff, .1, sy);

// magical motes rising around the book
const motes = (() => { const n = 260, g = new T.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n);
  for (let k = 0; k < n; k++) { p[k * 3] = rnd(); p[k * 3 + 1] = rnd(); p[k * 3 + 2] = rnd(); s[k] = rr(.5, 1.6); }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aS', new T.BufferAttribute(s, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uY: { value: BOOK_Y }, uPx: { value: 1 } },
    vertexShader: `attribute float aS; uniform float uT, uY, uPx; varying float vA; void main(){ float ph=position.x*6.283, r=1.0+position.z*1.6; float life=fract(position.y+uT*.06*aS);
      vec3 p=vec3(cos(ph+uT*.35*aS)*r, uY-1.6+life*4.2, sin(ph+uT*.35*aS)*r); vA=sin(life*3.1416)*.9; vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=aS*uPx*26./-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.65,.5,1.)*smoothstep(.5,0.,d)*vA,1.); }' });
  const pts = new T.Points(g, m); pts.frustumCulled = false; S.add(pts); return m; })();

// dust drifting through the whole chamber, caught by the moonlight
const dust = (() => { const n = P.dust, g = new T.BufferGeometry(), p = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * (RW - 1); p[k * 3] = Math.cos(a) * r; p[k * 3 + 1] = rr(.2, 22); p[k * 3 + 2] = Math.sin(a) * r; }
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `uniform float uT, uPx; varying float vA; void main(){ vec3 p=position; p.x+=sin(uT*.07+p.y*.5)*.6; p.z+=cos(uT*.05+p.x*.4)*.6; p.y+=sin(uT*.1+p.x)*.4;
      float shaft=smoothstep(5.,1.,length(p.xz)); vA=.16+shaft*.5; vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=uPx*14./-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.9,.78)*smoothstep(.5,0.,d)*vA,1.); }' });
  const pts = new T.Points(g, m); pts.frustumCulled = false; S.add(pts); return m; })();

// ---------- golden lamps around the platform ----------
const lampLights = [];
for (let k = 0; k < 6; k++) {
  const a = k / 6 * TAU + TAU / 12, [x, z] = polar(a, 7.3), G = new T.Group(); G.position.set(x, 0, z); S.add(G);
  solid(new T.CylinderGeometry(.32, .42, .16, 16), M.iron, 0, .08, 0, true, true, G);
  solid(new T.CylinderGeometry(.045, .06, 2.2, 10), M.brass, 0, 1.2, 0, true, false, G);
  for (let r = 0; r < 3; r++) { const o = solid(new T.SphereGeometry(.08, 10, 8), M.brass, 0, .5 + r * .7, 0, false, false, G); }
  // lantern cage
  const cage = new T.Group(); cage.position.y = 2.55; G.add(cage);
  solid(new T.CylinderGeometry(.24, .2, .06, 8), M.brass, 0, -.32, 0, false, false, cage); solid(new T.ConeGeometry(.28, .3, 8), M.brass, 0, .45, 0, true, false, cage);
  for (let s = 0; s < 6; s++) { const b = solid(new T.BoxGeometry(.018, .62, .018), M.brass, Math.cos(s / 6 * TAU) * .22, 0, Math.sin(s / 6 * TAU) * .22, false, false, cage); }
  const glass = new T.Mesh(new T.CylinderGeometry(.2, .2, .58, 12, 1, true), new T.MeshBasicMaterial({ color: 0xc98a48, transparent: true, opacity: .55, depthWrite: false })); cage.add(glass);
  const fl = sprite(M.flame, 0, -.02, 0, .34, cage); const hl = sprite(M.haloW, 0, 0, 0, 2.6, cage);
  const ph = k * 1.7; anim.push(t => { const f = .9 + Math.sin(t * 8 + ph) * .07 + Math.sin(t * 19 + ph) * .04; fl.scale.set(.26 * f, .4 * f, 1); });
  if (k % 2 === 0) { const L = new T.PointLight(0xffa255, 1.5, 12, 2); L.position.set(x, 2.55, z); S.add(L); lampLights.push([L, ph]); }
  lightPool(x, z, 7, 0xff9040, .16); shadowBlob(x, z, 1.4, 1.4, .6);
}

// ---------- floating books high in the dark ----------
const flyers = [];
const flyPages = new T.MeshStandardMaterial({ map: TX.pages, color: 0xbfae8c, roughness: .9 });
for (let k = 0; k < 34; k++) {
  const w = rr(.5, .85), cm = new T.MeshStandardMaterial({ color: SPINES[k % SPINES.length], roughness: .7 }), m = new T.Mesh(new T.BoxGeometry(1, 1, 1), [flyPages, cm, flyPages, flyPages, cm, cm]); m.scale.set(w, w * 1.35, w * .25);
  const o = { m, r: rr(5.5, 13), a: rnd() * TAU, y: rr(6, 24), sp: rr(.012, .035) * (rnd() > .5 ? 1 : -1), bob: rnd() * 9, rx: rr(-.5, .5), rz: rr(-.4, .4) };
  m.castShadow = false; S.add(m); flyers.push(o);
}
// three open books that drift low: hidden stories
const pageMat = new T.MeshStandardMaterial({ map: TX.pages, color: 0xf2e6c8, roughness: .85, emissive: 0x3a2a10, emissiveIntensity: .3, side: T.DoubleSide });
const stories = [[2, 11.6, 2.4, 'The Cartographer of Silence'], [5, 11.2, 3.0, 'Letters Never Sent'], [10.6, 11.4, 2.7, 'The Ninth Librarian']].map(([bay, r, y, title], k) => {
  const a = bayAngle(bay) + (k === 2 ? 0 : HALF * .2), [x, z] = polar(a, r), G = new T.Group(); G.position.set(x, y, z); G.rotation.set(-.55, -a, 0, 'YXZ'); G.scale.setScalar(1.35); S.add(G);
  for (const s of [-1, 1]) { const half = new T.Group(); half.rotation.y = s * .32; G.add(half); const cv = new T.Mesh(new T.BoxGeometry(.5, .66, .02), new T.MeshStandardMaterial({ color: SPINES[(k * 3 + 2) % SPINES.length], roughness: .7 })); cv.position.x = s * .25; half.add(cv); const pg = new T.Mesh(new T.BoxGeometry(.46, .62, .05), pageMat); pg.position.set(s * .24, 0, .035); half.add(pg); }
  const h = sprite(new T.SpriteMaterial({ map: TX.halo, color: 0xffcf80, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .35 }), 0, 0, .1, 2.2, G);
  return { G, x, z, y, a, title, h, ph: k * 2.1 };
});

// ---------- ancient symbols: three standing stones ----------
const steles = [[1.5, 12.2], [6.9, 12.4], [11, 9.6]].map(([b, r], k) => {
  const a = bayAngle(b), [x, z] = polar(a, r), G = new T.Group(); G.position.set(x, 0, z); G.rotation.y = -a; S.add(G);
  const sh = new T.Shape(); sh.moveTo(-.55, 0); sh.lineTo(.55, 0); sh.lineTo(.5, 1.9); sh.quadraticCurveTo(0, 2.35, -.5, 1.9); sh.lineTo(-.55, 0);
  const st = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .28, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), M.trim); st.position.z = -.14; st.castShadow = st.receiveShadow = true; G.add(st);
  const tex = canvasTex(256, 512, (g, w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round'; glyph(g, 128, 150, 70, 900 + k * 7); g.lineWidth = 4; for (let row = 0; row < 4; row++) glyphRow(g, 40, 230, 300 + row * 52, 30, 920 + k * 20 + row * 5, 1.5); });
  const face = new T.Mesh(new T.PlaneGeometry(.92, 1.84), new T.MeshStandardMaterial({ color: 0x0, transparent: true, alphaMap: tex, emissive: 0xc9a25a, emissiveMap: tex, emissiveIntensity: .8, roughness: .6 })); face.position.set(0, 1.0, .175); G.add(face);
  shadowBlob(x, z, 1.9, 1.3, .55);
  return { G, x, z, face, k };
});

// ---------- the Oracle: an orb of slow light inside a brass armillary ----------
const oracle = (() => {
  const a = bayAngle(4) - HALF * .3, [x, z] = polar(a, 11.3), G = new T.Group(); G.position.set(x, 0, z); S.add(G);
  const prof = [[0, 0], [.7, 0], [.7, .15], [.42, .3], [.3, 1.0], [.5, 1.15], [.52, 1.25], [0, 1.25]].map(([a, b]) => new T.Vector2(a, b));
  const pl = new T.Mesh(new T.LatheGeometry(prof, 32), M.trim); pl.castShadow = pl.receiveShadow = true; G.add(pl);
  const orbM = new T.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){vN=normalize(normalMatrix*normal); vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vN; varying vec3 vP; uniform float uT; void main(){ float f=1.-abs(vN.z); float s=sin(vP.y*9.+uT*1.3+sin(vP.x*7.+uT)*1.5)*.5+.5; vec3 c=mix(vec3(.12,.18,.55),vec3(.55,.75,1.),s*.6)+vec3(.6,.5,1.)*pow(f,2.)*.9; gl_FragColor=vec4(c*.5,1.); }` });
  const orb = new T.Mesh(new T.SphereGeometry(.34, 40, 24), orbM); orb.position.y = 1.85; G.add(orb);
  const rings = [0, 1, 2].map(k => { const r = new T.Mesh(new T.TorusGeometry(.58 + k * .07, .014, 8, 64), M.brass); r.position.y = 1.85; G.add(r); return r; });
  const arm = solid(new T.CylinderGeometry(.02, .02, .45, 8), M.brass, 0, 1.4, 0, false, false, G);
  sprite(new T.SpriteMaterial({ map: TX.halo, color: 0x6f8cff, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .45 }), 0, 1.85, 0, 2.6, G);
  const L = new T.PointLight(0x6f8cff, 1.3, 7, 2); L.position.set(x, 1.9, z); S.add(L);
  shadowBlob(x, z, 2.2, 2.2, .6); lightPool(x, z, 4.5, 0x5a70e0, .14);
  return { G, x, z, orb, orbM, rings };
})();

const STAIR = { cx: 1e4, cz: 1e4, y: 0, yS: 0, on: false, WALK: 1e9 }; // the room has no stair of its own
// ---------- chains from the darkness above ----------
const BIG_LINK = new T.TorusGeometry(.3, .075, 8, 16); BIG_LINK.scale(1, 1.45, 1);
const crown = new T.Group(); S.add(crown); // an iron crown hangs over the codex, held by four great chains
const CROWN_Y = BOOK_Y + 3.6;
solid(new T.TorusGeometry(.7, .09, 10, 40), M.iron, 0, 0, 0, true, false, crown).rotation.x = Math.PI / 2;
for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; solid(new T.ConeGeometry(.07, .32, 6), M.iron, Math.sin(a) * .7, .2, Math.cos(a) * .7, false, false, crown); }
const crownDrop = []; // the short chain from the crown down to the book's top ring
const linkMat = M.iron.clone(); linkMat.transparent = true;
for (let k = 0; k < 7; k++) { const m = new T.Mesh(new T.TorusGeometry(.12, .03, 6, 12), linkMat); m.scale.y = 1.4; m.position.set(0, -.25 - k * .33, 0); m.rotation.y = k % 2 ? Math.PI / 2 : 0; crown.add(m); crownDrop.push(m); }
const bigChains = new T.InstancedMesh(BIG_LINK, M.iron, 4 * 44); bigChains.castShadow = true; S.add(bigChains);
const CHAIN_ANCHORS = [0, 1, 2, 3].map(k => { const [x, z] = polar(k / 4 * TAU + TAU / 8, RW - .8); return new T.Vector3(x, TOP - 1, z); });
for (const a of CHAIN_ANCHORS) { const m = solid(new T.BoxGeometry(1.2, .9, .8), M.iron, a.x, a.y, a.z, false, false); m.lookAt(0, a.y, 0); }
function layoutChains(cy, sway) {
  const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1), up = new T.Vector3(0, 1, 0); let i = 0;
  CHAIN_ANCHORS.forEach((A, k) => { const B = new T.Vector3(Math.sin(k / 4 * TAU + TAU / 8) * .7 + sway, cy, -Math.cos(k / 4 * TAU + TAU / 8) * .7); const L = A.distanceTo(B), n = 44;
    for (let j = 0; j < n; j++) { const t = (j + .5) / n; v.lerpVectors(A, B, t); v.y -= Math.sin(t * Math.PI) * L * .045; // a slight sag
      const t2 = Math.min(1, t + .01), v2 = new T.Vector3().lerpVectors(A, B, t2); v2.y -= Math.sin(t2 * Math.PI) * L * .045; const dir = v2.sub(v).normalize();
      q.setFromUnitVectors(up, dir); if (j % 2) q.multiply(new T.Quaternion().setFromAxisAngle(up, Math.PI / 2)); m4.compose(v, q, one); bigChains.setMatrixAt(i++, m4); } });
  bigChains.instanceMatrix.needsUpdate = true; bigChains.computeBoundingSphere();
}
layoutChains(CROWN_Y, 0); crown.position.set(0, CROWN_Y, 0);
// iron cages hanging on long chains, each holding a cold blue flame
const cages = [1, 5, 9].map((b, k) => { const a = bayAngle(b) + HALF, [x, z] = polar(a, 9.2), y = 9.5 + k * 1.6, P = new T.Group(); P.position.set(x, 34, z); S.add(P);
  const ch = new T.InstancedMesh(BIG_LINK, M.iron, 40), m4 = new T.Matrix4(), len = 34 - y - .9;
  for (let j = 0; j < 40; j++) { const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), j % 2 ? Math.PI / 2 : 0); m4.compose(new T.Vector3(0, -(j + .5) / 40 * len, 0), q, new T.Vector3(.45, .45, .45)); ch.setMatrixAt(j, m4); } P.add(ch);
  const cage = new T.Group(); cage.position.y = -len - .7; P.add(cage);
  for (let s = 0; s < 8; s++) solid(new T.CylinderGeometry(.018, .018, 1.3, 6), M.iron, Math.cos(s / 8 * TAU) * .42, 0, Math.sin(s / 8 * TAU) * .42, false, false, cage);
  solid(new T.ConeGeometry(.5, .45, 8), M.iron, 0, .85, 0, true, false, cage); solid(new T.CylinderGeometry(.46, .3, .12, 8), M.iron, 0, -.66, 0, true, false, cage);
  const fl = sprite(new T.SpriteMaterial({ map: TX.halo, color: 0x9ec0ff, blending: T.AdditiveBlending, depthWrite: false, transparent: true }), 0, -.2, 0, .5, cage);
  sprite(new T.SpriteMaterial({ map: TX.halo, color: 0x6f8cff, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .35 }), 0, -.2, 0, 3.2, cage);
  return { P, fl, ph: k * 2.3 }; });

// ---------- mystical details ----------
// floating candles with pale, cold flames
const candleMat = new T.MeshStandardMaterial({ color: 0xe8e0d0, roughness: .8, emissive: 0x2a2440, emissiveIntensity: .4 });
const candleFlame = new T.SpriteMaterial({ map: TX.halo, color: 0xcfd8ff, blending: T.AdditiveBlending, depthWrite: false, transparent: true });
const candleHalo = new T.SpriteMaterial({ map: TX.halo, color: 0x8d9cff, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .22 });
const candles = [];
for (let k = 0; k < 30; k++) { const a = rnd() * TAU, r = rr(6, 12.5), G = new T.Group(), h = rr(.25, .5); G.position.set(Math.sin(a) * r, rr(5.5, 12), -Math.cos(a) * r);
  if (Math.hypot(G.position.x - STAIR.cx, G.position.z - STAIR.cz) < 3) continue;
  solid(new T.CylinderGeometry(.05, .055, h, 10), candleMat, 0, -h / 2, 0, false, false, G);
  const f = sprite(candleFlame, 0, .07, 0, .16, G); sprite(candleHalo, 0, .07, 0, 1.1, G); S.add(G); candles.push({ G, f, y: G.position.y, ph: rnd() * 9 }); }
// a constellation drawn in gold on the dark dome, slowly turning
const sky = new T.Group(); sky.position.y = TOP; S.add(sky);
{ const stars = [], lines = [];
  const onDome = (az, el) => new T.Vector3(Math.cos(el) * Math.sin(az) * (RW + .8), Math.sin(el) * (RW + .8) * .6, Math.cos(el) * Math.cos(az) * (RW + .8));
  for (let k = 0; k < 160; k++) stars.push(onDome(rnd() * TAU, rr(.15, 1.35)));
  for (let c = 0; c < 9; c++) { const az = c / 9 * TAU + rr(-.2, .2), el = rr(.4, 1.0); let prev = onDome(az, el); stars.push(prev);
    for (let j = 0; j < 4 + (rnd() * 3 | 0); j++) { const p = onDome(az + rr(-.35, .35), el + rr(-.22, .22)); lines.push(prev, p); stars.push(p); prev = p; } }
  const sg = new T.BufferGeometry().setFromPoints(stars);
  sky.add(new T.Points(sg, new T.PointsMaterial({ color: 0xe8d6a8, size: .16, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false, fog: false })));
  sky.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(lines), new T.LineBasicMaterial({ color: 0xb8975a, transparent: true, opacity: .32, blending: T.AdditiveBlending, depthWrite: false, fog: false }))); }
// the floor's ring of glyphs wakes in a slow wave
const runeWave = (() => { const tex = canvasTex(2048, 2048, (g, w, h) => { const c = w / 2, sc = c / 16; g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.lineCap = 'round';
    for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; g.save(); g.translate(c + Math.cos(a) * 10.8 * sc, c + Math.sin(a) * 10.8 * sc); g.rotate(a + Math.PI / 2); glyph(g, 0, 0, 18, i + 3); g.restore(); } });
  const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { tMap: { value: tex }, uT: { value: 0 }, uBoost: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D tMap; uniform float uT, uBoost; varying vec2 vUv; void main(){ float m=texture2D(tMap,vUv).r; vec2 p=vUv-.5; float a=atan(p.y,p.x); float w=pow(.5+.5*sin(a*2.-uT*.7),8.); float k=m*(w*.85+.06+uBoost); gl_FragColor=vec4(vec3(.62,.48,1.)*k*.9,1.); }' });
  const m = new T.Mesh(new T.CircleGeometry(RW + .6, 128), mat); m.rotation.x = -Math.PI / 2; m.position.y = .008; m.renderOrder = 2; S.add(m); return mat; })();

// ---------- interaction points ----------
const ringMat = c => new T.MeshBasicMaterial({ map: TX.ringMark, color: c, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false });
const HOT = [];
const addHot = (o) => { o.mark = flat(ringMat(o.col || 0xd4a857), o.ring * 2, o.ring * 2, o.x, o.fy || 0, o.z); HOT.push(o); };
addHot({ id: 'book', x: 0, z: 0, fy: sy, y: BOOK_Y, range: 7.2, ring: 3.3, col: 0x9d7cff, t: 'Open the Sealed Codex', s: 'Break the seals' });
stories.forEach((s, k) => addHot({ id: 'story' + k, x: s.x, z: s.z, y: s.y, range: 3.6, ring: .9, t: 'Read a hidden story', s: s.title, story: s }));
steles.forEach((s, k) => addHot({ id: 'sym' + k, x: s.x, z: s.z, y: 1.3, range: 3.4, ring: 1.1, t: 'Study the symbols', s: ['The first word', 'The keeper’s mark', 'The broken circle'][k] }));
addHot({ id: 'oracle', x: oracle.x, z: oracle.z, y: 1.9, range: 3.8, ring: 1.3, col: 0x7d95ff, t: 'Speak with the Oracle', s: 'A voice that knows every shelf' });
doors.forEach(d => { const [x, z] = polar(bayAngle(d.i), AP - 1.2); addHot({ id: 'door' + d.i, x, z, y: 3, range: 4.2, ring: 1.8, t: 'A sealed passage', s: { north: 'The Ember Stair', east: 'The Drowned Stacks', west: 'The Hall of Echoes' }[d.name], door: d }); });
{ const [x, z] = polar(bayAngle(PORTAL), AP - 1.2); addHot({ id: 'portal', x, z, y: 3, range: 4.2, ring: 1.8, col: 0x9d7cff, t: 'Return to the library', s: 'Down the endless stair' }); }

const PANELS = {
  book: () => `<div class="k">CENTRAL OBJECT</div><h2>The Sealed Codex</h2><p>Older than the library that holds it. Seven seals keep it shut; each key found in Infinite Library breaks one.</p>
    <div class="seals">${[1, 2, 3, 4, 5, 6, 7].map(n => `<i class="${n === 1 ? 'b' : ''}">${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][n - 1]}</i>`).join('')}</div>
    <dl><dt>Seals broken</dt><dd>1 of 7</dd><dt>Contents</dt><dd>The Forbidden archive</dd><dt>Bound in</dt><dd>dark leather, gold-tooled</dd></dl>
    <div class="row"><button class="btn pri" id="fbOpenBook">${OPENING.target ? 'Seal it again' : 'Break the seals'}</button></div><p style="font-size:13px;color:var(--txt2);margin:10px 0 0;font-style:italic">In the full version the seals break one by one as keys are found.</p>`,
  story: h => `<div class="k">FLOATING BOOK</div><h2>${h.s}</h2><p>A hidden story drifts here, waiting for a reader. Later this opens a short story found nowhere else in the library.</p><div class="row"><button class="btn pri" disabled>Read · coming soon</button></div>`,
  sym: h => `<div class="k">ANCIENT SYMBOLS</div><h2>${h.s}</h2><p>Glyphs cut before the first shelf was built. Each stone keeps one clue to the library’s history; three together point to a seal.</p><dl><dt>Clue</dt><dd>${h.id === 'sym0' ? 'found' : 'undeciphered'}</dd></dl>`,
  oracle: () => `<div class="k">THE ORACLE</div><h2>The Oracle</h2><p>A mysterious AI keeper who answers in riddles and knows every book on every shelf. In the full version you will be able to ask it anything.</p><div class="row"><button class="btn pri" disabled>Ask the Oracle · coming soon</button></div>`,
  door: h => `<div class="k">SECRET DOOR</div><h2>${h.s}</h2><p>The grille is cold and locked. Beyond it, a passage to a part of the library no one has mapped yet.</p><dl><dt>Status</dt><dd>sealed · future location</dd></dl>`,
  portal: () => `<div class="k">PORTAL</div><h2>Down the endless stair</h2><p>The way you came in, from the top of the staircase in the Grand Hall.</p><div class="row"><button class="btn pri" id="fbGoBack">Back to the library</button></div>`
};

// ---------- post-processing ----------
const finalShader = { uniforms: { tDiffuse: { value: null }, uExposure: { value: .86 }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uExposure; uniform float uTime; varying vec2 vUv;
    vec3 RRT(vec3 v){ vec3 a=v*(v+0.0245786)-0.000090537; vec3 b=v*(0.983729*v+0.4329510)+0.238081; return a/b; }
    vec3 aces(vec3 c){ const mat3 I=mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777));
      const mat3 O=mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602));
      c*=uExposure/0.6; c=I*c; c=RRT(c); c=O*c; return clamp(c,0.,1.); }
    vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-0.055, step(vec3(0.0031308),c)); }
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; c=aces(c);
      float l=dot(c,vec3(.299,.587,.114));
      c+=vec3(.002,-.002,.012)*(1.-smoothstep(0.,.15,l)) + vec3(.014,.005,-.012)*smoothstep(.35,.9,l);
      c=srgb(max(c,0.)); c=mix(c, c*c*(3.-2.*c), .14);
      vec2 d=vUv-.5; c*=1.-smoothstep(.1,.6,dot(d,d)*1.7)*.42;
      c+=(hash(vUv*vec2(1731.,977.)+fract(uTime))-.5)*.02;
      gl_FragColor=vec4(c,1.); }` };
let composer, finalPass, bloom;
function buildPost() {
  const size = R.getDrawingBufferSize(new T.Vector2());
  composer = new EffectComposer(R, new T.WebGLRenderTarget(size.x, size.y, { type: T.HalfFloatType, samples: P.samples }));
  composer.addPass(new RenderPass(S, cam));
  bloom = new UnrealBloomPass(new T.Vector2(size.x / 2, size.y / 2), .42, .5, .82); bloom.enabled = P.bloom; composer.addPass(bloom);
  finalPass = new ShaderPass(finalShader); composer.addPass(finalPass);
}
buildPost();

// ---------- walking ----------
const EYE = 1.68;
const player = { x: 0, z: 12.4, yaw: 0, pitch: .62, vx: 0, vz: 0 };
const keys = {}; let joy = { x: 0, y: 0 }, intro = 1, introT = 0, introFrom = { pitch: .95, z: 13.2 };
addEventListener('keydown', e => { if (!api.active || (window.Lore && Lore.reading)) return; if (e.target.closest && e.target.closest('input,textarea')) return; keys[e.code] = true; if (e.code === 'KeyE' || e.code === 'Enter') act(); if (e.code === 'Escape') closePanel(); });
addEventListener('keyup', e => { keys[e.code] = false; });
let drag = null;
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  const k = (coarse ? .006 : .0042); player.yaw -= dx * k; player.pitch = Math.max(-1.2, Math.min(1.3, player.pitch - dy * k)); intro = 0; hideHint(); });
canvas.addEventListener('pointerup', e => { if (drag && drag.moved < 6) clickAt(e.clientX, e.clientY); drag = null; });
const joyEl = $('fbJoy'), knob = joyEl.firstElementChild; let jid = null;
joyEl.addEventListener('pointerdown', e => { jid = e.pointerId; joyEl.setPointerCapture(jid); moveJoy(e); });
joyEl.addEventListener('pointermove', e => { if (e.pointerId === jid) moveJoy(e); });
const endJoy = () => { jid = null; joy = { x: 0, y: 0 }; knob.style.transform = ''; };
joyEl.addEventListener('pointerup', endJoy); joyEl.addEventListener('pointercancel', endJoy);
function moveJoy(e) { const r = joyEl.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy = { x, y: -y }; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; intro = 0; hideHint(); }
let hintGone = false; const hideHint = () => { if (!hintGone) { hintGone = true; setTimeout(() => $('fbHint').style.opacity = 0, 2500); } };

function collide(nx, nz) {
  let r = Math.hypot(nx, nz);
  if (r > RW - 1.6) { const k = (RW - 1.6) / r; nx *= k; nz *= k; r = RW - 1.6; }
  if (r < 5.4) { const k = 5.4 / Math.max(r, .001); nx *= k; nz *= k; } // the platform's lowest step
  for (const o of [...steles, oracle]) { const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz); if (d < 1.1) { nx = o.x + dx / d * 1.1; nz = o.z + dz / d * 1.1; } }
  return [nx, nz];
}

// ---------- interaction ----------
let near = null, panelFor = null;
const prompt = $('fbPrompt'), v3 = new T.Vector3();
function act() { if (!near) return; if (near.id === 'book') toggleOpen(); openPanel(near); }
prompt.addEventListener('click', act);
function clickAt(x, y) { // tapping an object within reach also opens it
  if (!near) return; v3.set(near.x, near.y, near.z).project(cam); const sx = (v3.x * .5 + .5) * innerWidth, sy2 = (-v3.y * .5 + .5) * innerHeight;
  if (Math.hypot(sx - x, sy2 - y) < 160) act();
}
// pages of the Library's story kept in this room (lore.js): shown the first time, then kept in the Chronicles
const LORE_AT = { sym0: 'f1', sym1: 'f3', story0: 'v2', book: 'f2' };
const lorePending = new Set();
function loreFor(h) { const f = LORE_AT[h.id]; if (!f || !window.Lore || Lore.found(f) || lorePending.has(f)) return; lorePending.add(f); setTimeout(() => { lorePending.delete(f); if (api && api.active && !Lore.found(f)) Lore.discover(f); }, h.id === 'book' ? 2600 : 350); }
function openPanel(h) { loreFor(h); panelFor = h; const key = h.id.replace(/\d+$/, ''); $('fbPBody').innerHTML = PANELS[key](h); $('fbPanel').classList.add('on'); const gb = $('fbGoBack'); if (gb) gb.onclick = goBack; const ob = $('fbOpenBook'); if (ob) ob.onclick = () => { toggleOpen(); openPanel(h); }; if (h.id === 'book') HOT[0].t = OPENING.target ? 'Seal the Codex again' : 'Open the Sealed Codex'; }
function closePanel() { panelFor = null; $('fbPanel').classList.remove('on'); }
$('fbClose').onclick = closePanel;
function goBack() { closePanel(); const v = $('fbVeil'); $('fbVS').textContent = 'down the endless stair…'; v.classList.remove('off'); setTimeout(() => api.stop(), 900); }
$('fbBack').onclick = goBack;

// ---------- opening the codex (demo) ----------
const OPENING = { p: 0, target: 0, face: 0, prev: 0 };
function toggleOpen() { OPENING.target = OPENING.target ? 0 : 1; if (OPENING.target) OPENING.face = Math.atan2(player.x, player.z); }
const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a))), smooth = u => u * u * (3 - 2 * u);
const _wp = new T.Vector3();
function updateOpening(dt, t) {
  const O = OPENING, dir = O.target > O.p ? 1 : -1; if (O.p !== O.target) O.p = Math.min(1, Math.max(0, O.p + dir * dt / (dir > 0 ? 9 : 3.5)));
  const p = O.p, rise = smooth(seg(p, 0, .08));
  // the book stops drifting, turns to the reader and lifts a little
  const idleY = Math.sin(t * .12) * .5; let fy = O.face; while (fy - idleY > Math.PI) fy -= TAU; while (fy - idleY < -Math.PI) fy += TAU;
  book.rotation.y = idleY + (fy - idleY) * rise; book.position.y = BOOK_Y + Math.sin(t * .8) * .07 * (1 - rise) + rise * .35; book.rotation.z = Math.sin(t * .5) * .025 * (1 - rise);
  sealOrbit.position.y = book.position.y; sealOrbit.rotation.y = t * .25 + p * 3;
  SEALS.forEach((S7, k) => { const b = k === 0 ? seg(p, 0, .02) : smooth(seg(p, .08 + k * .04, .12 + k * .04)); S7.m.scale.setScalar(1 + b * 1.6); S7.m.material.opacity = S7.base * (1 - b);
    if (b > 0 && !S7.burst && dir > 0 && k > 0) { S7.burst = true; S7.m.getWorldPosition(_wp); burst(_wp); } if (b === 0) S7.burst = false; });
  const free = smooth(seg(p, .36, .48));
  OPEN.clasp.scale.setScalar(Math.max(.001, 1 - free)); OPEN.sealMat.emissiveIntensity = 1.6 * (1 - free) + .2;
  OPEN.wrap.material.opacity = 1 - free; OPEN.wrap.scale.setScalar(1 + free * .5); OPEN.wrap.visible = free < .99;
  linkMat.opacity = 1 - free; crownDrop.forEach(m => m.visible = free < .99);
  const up = smooth(seg(p, .4, .75)); const cy = CROWN_Y + up * 7; crown.position.y = cy; crown.rotation.y = t * .05 + up * 2; if (O.p !== O.prev || t < .1) layoutChains(cy, 0);
  OPEN.hinge.rotation.y = -2.75 * smooth(seg(p, .45, .64));
  OPEN.leaves.forEach((lv, k) => { const u = smooth(seg(p, .5 + k * .03, .62 + k * .03)); lv.visible = p > .44; lv.rotation.y = -u * (2.6 - k * .33) + Math.sin(t * 2 + k) * .03 * u; });
  const glow = smooth(seg(p, .55, .85));
  OPEN.innerMat.emissiveIntensity = glow * 1.1; beam.material.uniforms.uO.value = glow * .5; beam.material.uniforms.uT.value = t;
  bookLight.intensity = (2.3 + Math.sin(t * 1.3) * .3) * (1 + glow * .8); bookLight.color.setHex(0x8f63ff).lerp(new T.Color(0xffc27a), glow * .45);
  bookHalo.material.opacity = .34 + Math.sin(t * 1.3) * .05 + glow * .12;
  runes.forEach(r => { r.m.rotation.z = t * r.sp * (1 + glow * 3); r.m.position.y = book.position.y; r.m.scale.setScalar(1 + glow * .35); });
  runeWave.uniforms.uBoost.value = glow * .5; motes.uniforms.uT.value = t * (1 + glow * .6);
  O.prev = O.p;
}

// ---------- loop ----------
let last = performance.now(), fpsAcc = 0, fpsN = 0, checked = 0;
function resize() { R.setPixelRatio(Math.min(devicePixelRatio, P.dpr)); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); const s = R.getDrawingBufferSize(new T.Vector2()); composer.setSize(innerWidth, innerHeight); dust.uniforms.uPx.value = motes.uniforms.uPx.value = sparkMat.uniforms.uPx.value = s.y / 900; }
addEventListener('resize', () => { if (api.active) resize(); }); resize();
function frame(now) {
  if (!api.active) return; api.raf = requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000;
  // adaptive quality: after a few seconds, step down if frames are slow
  fpsAcc += dt; fpsN++; if (fpsAcc > 3 && checked < 2) { const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; checked++;
    if (fps < 34 && Q !== 'low') { Q = Q === 'high' ? 'medium' : 'low'; P = QUAL[Q]; bloom.enabled = P.bloom; resize(); } }
  // intro: the camera lowers its gaze from the darkness to the book
  if (intro) { introT = Math.min(1, introT + dt / 4.5); const e = introT * introT * (3 - 2 * introT); player.pitch = introFrom.pitch + (.08 - introFrom.pitch) * e; player.z = introFrom.z + (12.4 - introFrom.z) * e; if (introT >= 1) intro = 0; }
  // walking
  let fx = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + joy.y, sx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
  if (keys.ArrowLeft) player.yaw += dt * 1.6; if (keys.ArrowRight) player.yaw -= dt * 1.6;
  if (fx || sx) { intro = 0; hideHint(); }
  const sp = keys.ShiftLeft ? 5.2 : 3.2, fwx = -Math.sin(player.yaw), fwz = -Math.cos(player.yaw);
  player.vx += ((fwx * fx + Math.cos(player.yaw) * sx) * sp - player.vx) * Math.min(1, dt * 8);
  player.vz += ((fwz * fx - Math.sin(player.yaw) * sx) * sp - player.vz) * Math.min(1, dt * 8);
  [player.x, player.z] = collide(player.x + player.vx * dt, player.z + player.vz * dt);
  const bobY = Math.sin(t * 7) * Math.min(.03, Math.hypot(player.vx, player.vz) * .008);
  STAIR.yS = (STAIR.yS ?? 0) + (STAIR.y - (STAIR.yS ?? 0)) * Math.min(1, dt * 10); cam.position.set(player.x, EYE + bobY + STAIR.yS, player.z); cam.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  // animate the chamber
  updateOpening(dt, t); runeWave.uniforms.uT.value = t;
  for (let i = 0; i < SPARK_N; i++) if (sparkLife[i] > 0) { sparkLife[i] = Math.max(0, sparkLife[i] - dt * .8); sparkVel[i * 3 + 1] -= dt * 1.2; for (let a = 0; a < 3; a++) sparkPos[i * 3 + a] += sparkVel[i * 3 + a] * dt; }
  sparkGeo.attributes.position.needsUpdate = sparkGeo.attributes.aL.needsUpdate = true;
  cages.forEach(c => { c.P.rotation.set(Math.sin(t * .35 + c.ph) * .012, 0, Math.cos(t * .3 + c.ph) * .012); c.fl.scale.setScalar(.45 + Math.sin(t * 7 + c.ph) * .05); });
  candles.forEach(c => { c.G.position.y = c.y + Math.sin(t * .5 + c.ph) * .25; c.f.scale.set(.11 + Math.sin(t * 9 + c.ph) * .015, .17, 1); });
  sky.rotation.y = t * .006; crownDrop.forEach((m, k) => m.rotation.z = Math.sin(t * .8 + k) * .05);
  dust.uniforms.uT.value = t; oracle.orbM.uniforms.uT.value = t; finalPass.uniforms.uTime.value = t;
  oracle.rings.forEach((r, k) => { r.rotation.set(t * (.2 + k * .07), t * (.3 - k * .1), k * .9); });
  flyers.forEach(o => { o.a += o.sp * dt * 3; o.m.position.set(Math.cos(o.a) * o.r, o.y + Math.sin(t * .4 + o.bob) * .5, Math.sin(o.a) * o.r); o.m.rotation.set(o.rx + Math.sin(t * .3 + o.bob) * .2, -o.a, o.rz); });
  stories.forEach(s => { s.G.position.y = s.y + Math.sin(t * .9 + s.ph) * .12; s.G.rotation.z = Math.sin(t * .6 + s.ph) * .06; });
  lampLights.forEach(([L, ph]) => L.intensity = 1.5 * (.92 + Math.sin(t * 8 + ph) * .05 + Math.sin(t * 19 + ph) * .03));
  anim.forEach(f => f(t));
  // nearest interaction point in front of the player
  let best = null, bd = 1e9;
  const high = STAIR.yS > 1.5;
  if (high) for (const h of HOT) h.mark.material.opacity *= .9;
  for (const h of (high ? [] : HOT)) { const dx = h.x - player.x, dz = h.z - player.z, d = Math.hypot(dx, dz); const facing = (dx * fwx + dz * fwz) / (d || 1);
    const ok = d < h.range && facing > .35; const w = ok ? 1 : 0; h.mark.material.opacity += ((ok ? .55 : d < h.range * 2 ? .12 : 0) + Math.sin(t * 2.4) * (ok ? .12 : 0) - h.mark.material.opacity) * Math.min(1, dt * 5);
    if (ok && d < bd) { bd = d; best = h; } }
  near = best;
  if (near && !panelFor) { v3.set(near.x, near.y + .55, near.z).project(cam); const px = (v3.x * .5 + .5) * innerWidth, py = (-v3.y * .5 + .5) * innerHeight;
    if (v3.z < 1) { prompt.style.left = Math.max(120, Math.min(innerWidth - 120, px)) + 'px'; prompt.style.top = Math.max(110, Math.min(innerHeight - 40, py)) + 'px'; $('fbPT').textContent = near.t; $('fbPS').textContent = near.s; prompt.classList.add('on'); } else prompt.classList.remove('on');
    prompt.querySelector('kbd').textContent = coarse ? '•' : 'E';
  } else prompt.classList.remove('on');
  if (panelFor && Math.hypot(panelFor.x - player.x, panelFor.z - player.z) > panelFor.range + 2) closePanel();
  composer.render();
}
const api = { active: false, raf: 0,
  start() { // arrive through the portal: facing the codex, eyes lowering from the dark
    clearTimeout(this.loreT); if (window.Lore && !Lore.found('v3')) this.loreT = setTimeout(() => { if (this.active && !Lore.reading) Lore.discover('v3'); }, 6500); // a seal wakes for the visitor
    Object.assign(player, { x: 0, z: 12.4, yaw: 0, pitch: .95, vx: 0, vz: 0 }); intro = 1; introT = 0; for (const k in keys) keys[k] = false; closePanel();
    OPENING.p = OPENING.target = 0; HOT[0].t = 'Open the Sealed Codex'; hintGone = false; $('fbHint').style.opacity = 1;
    root.classList.remove('fb-off'); $('fbVS').textContent = 'stepping through the portal…'; $('fbVeil').classList.remove('off');
    this.active = true; resize(); last = performance.now(); this.raf = requestAnimationFrame(t => { last = t; frame(t); setTimeout(() => $('fbVeil').classList.add('off'), 350); });
  },
  stop() { clearTimeout(this.loreT); if (window.Lore) Lore.close(); this.active = false; cancelAnimationFrame(this.raf); root.classList.add('fb-off'); const cb = onLeave; onLeave = null; cb && cb(); },
  _F: { player, S, cam, R, HOT, openPanel, OPENING, toggleOpen, collide, set intro(v) { intro = v; } } };
return api;
  }
  window.Forbidden = {
    open(opts = {}) { try { if (!api) api = build(opts); } catch (e) { console.error('The Forbidden could not be built', e); opts.onClose && opts.onClose(); return false; } onLeave = opts.onClose || null; api.start(); return true; },
    close() { if (api && api.active) api.stop(); },
    get active() { return !!(api && api.active); },
    get _F() { return api && api._F; }
  };
})();
