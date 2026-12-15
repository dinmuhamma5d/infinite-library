// Ask the Librarian: one unique interactive object per room, built from primitives in the style of each room.
// Every builder returns { group, anchor, radius, label, animate? }: the group's front faces +Z and stands on y = 0,
// `anchor` is where the floating ASK button hangs (local coordinates), `radius` is how close the reader must come.
(function () {
  let T = null, MAT = null;
  const mats = () => {
    if (MAT) return MAT;
    const S = (color, roughness = .6, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });
    MAT = {
      dark: S(0x3a2416, .62), wood: S(0x7a4e2e, .55), light: S(0xa87a4e, .5), brass: S(0xc9a25a, .3, .85), iron: S(0x2b2b30, .5, .6),
      paper: S(0xf0e4c8, .9), red: S(0x6a1e1a, .7), green: S(0x1e3a2a, .7), blue: S(0x1e2a4a, .7), stone: S(0x8e877a, .85), marble: S(0xd8d2c6, .35),
      slate: S(0x26302c, .9), clay: S(0x7a4a32, .6), cream: S(0xe9d8bf, .45), coral: S(0xe07a5f, .7), black: S(0x141012, .55), white: S(0xf4efe6, .6),
      flame: new T.MeshBasicMaterial({ color: 0xffb04a }), amber: new T.MeshBasicMaterial({ color: 0xffb347 }), pearl: S(0xfff8ee, .2, .1, { emissive: 0x8a8478, emissiveIntensity: .5 })
    };
    return MAT;
  };
  const mesh = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const box = (p, w, h, d, mat, x, y, z, rx, ry, rz) => mesh(p, new T.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
  const cyl = (p, rt, rb, h, mat, x, y, z, rx, ry, rz, seg = 16) => mesh(p, new T.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, rx, ry, rz);
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const texMat = (tex, rough = .85, extra = {}) => new T.MeshStandardMaterial({ map: tex, roughness: rough, ...extra });
  // a printed page: lines of "text"
  const pageTex = (seed = 1, illum = false) => canvasTex(256, 352, (g, w, h) => {
    g.fillStyle = '#f2e7cf'; g.fillRect(0, 0, w, h);
    let s = seed; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    if (illum) { g.strokeStyle = '#c9a03a'; g.lineWidth = 7; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = '#2a4a9a'; g.fillRect(24, 30, 62, 62); g.fillStyle = '#d4a52a'; g.font = 'bold 54px Georgia'; g.fillText('A', 36, 82); }
    g.fillStyle = 'rgba(40,30,20,.55)';
    for (let y = illum ? 104 : 30; y < h - 26; y += 12) { const x0 = illum && y < 100 ? 96 : 24; g.fillRect(x0, y, (w - 24 - x0) * (.72 + r() * .28), 3); }
  });
  function openBook(p, w, d, y, coverMat, seed) {
    const g = new T.Group(); g.position.y = y; p.add(g);
    box(g, w + .02, .012, d + .02, coverMat, 0, .006, 0);
    for (const s of [-1, 1]) mesh(g, new T.BoxGeometry(w / 2, .018, d), [mats().paper, mats().paper, texMat(pageTex(seed + (s > 0 ? 7 : 0))), mats().paper, mats().paper, mats().paper], s * w / 4, .02, 0, 0, 0, -s * .05);
    return g;
  }
  const label = (text, w, h, bg = '#1c120a', fg = '#e6c886', font = 'Cinzel, Georgia, serif') => canvasTex(512, Math.round(512 * h / w), (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, H - 16);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = Math.round(H * .42); g.font = `600 ${fs}px ${font}`;
    while (g.measureText(text).width > W - 50 && fs > 10) { fs -= 2; g.font = `600 ${fs}px ${font}`; }
    g.fillText(text, W / 2, H / 2 + 2);
  });
  const flame = (p, x, y, z, s = 1) => { const f = mesh(p, new T.ConeGeometry(.018 * s, .06 * s, 10), mats().flame, x, y, z); f.castShadow = false; return f; };
  const bell = (p, x, y, z) => { const M = mats(); cyl(p, .06, .07, .02, M.brass, x, y + .01, z); mesh(p, new T.SphereGeometry(.055, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.brass, x, y + .02, z); cyl(p, .008, .008, .03, M.brass, x, y + .085, z); };
  const legs = (p, w, d, h, mat, t = .05) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(p, t, h, t, mat, sx * (w / 2 - t), h / 2, sz * (d / 2 - t)); };
  const bookRow = (p, n, x0, y, z, seed = 3) => { const cols = [0x6a1e1a, 0x1e3a2a, 0x1e2a4a, 0x5a3a1a, 0x3a1e3a, 0x7a5a1a]; let x = x0, s = seed; for (let k = 0; k < n; k++) { s = (s * 7 + 3) % 17; const h = .16 + (s % 5) * .015, w = .035 + (s % 3) * .01; box(p, w, h, .13, new T.MeshStandardMaterial({ color: cols[s % cols.length], roughness: .7 }), x + w / 2, y + h / 2, z); x += w + .004; } return x; };

  const B = {
    // Grand Hall: the librarian's service set on the existing round desk
    hall(o) {
      const M = mats(), g = new T.Group();
      box(g, .78, .008, .5, M.green, 0, .004, .02);
      openBook(g, .52, .36, .008, M.red, 11);
      bell(g, .46, 0, .1);
      cyl(g, .035, .04, .05, M.black, -.46, .025, .12); mesh(g, new T.PlaneGeometry(.025, .2), M.white, -.44, .13, .12, 0, 0, -.35);
      const sign = new T.Group(); sign.position.set(-.05, 0, -.2); g.add(sign);
      mesh(sign, new T.PlaneGeometry(.46, .13), texMat(label('ASK THE LIBRARIAN', .46, .13), .6), 0, .12, 0, -.2);
      box(sign, .5, .17, .012, M.brass, 0, .12, -.008, -.2);
      return { group: g, anchor: new T.Vector3(0, .62, 0), radius: 7, label: 'The librarian’s desk' };
    },
    // Science: research desk with a star chart and a brass telescope
    science() {
      const M = mats(), g = new T.Group();
      box(g, 1.3, .06, .7, M.dark, 0, .76, 0); legs(g, 1.3, .7, .76, M.dark);
      const chart = canvasTex(512, 320, (c, w, h) => { c.fillStyle = '#1a2440'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9a25a'; c.lineWidth = 3; c.strokeRect(10, 10, w - 20, h - 20); c.beginPath(); c.arc(w / 2, h / 2, 120, 0, 7); c.stroke(); let s = 5; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; c.fillStyle = '#f4e8c0'; const pts = []; for (let k = 0; k < 90; k++) { const x = 20 + r() * (w - 40), y = 20 + r() * (h - 40), z = r() * 2.6 + .6; c.fillRect(x, y, z, z); if (k < 9) pts.push([x, y]); } c.strokeStyle = 'rgba(244,232,192,.6)'; c.lineWidth = 1.5; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); });
      mesh(g, new T.PlaneGeometry(.95, .58), texMat(chart, .8), -.1, .795, 0, -Math.PI / 2);
      cyl(g, .02, .02, .14, M.brass, .45, .86, -.2); // a small brass weight on the chart
      const tri = new T.Group(); tri.position.set(1.0, 0, -.05); g.add(tri);
      for (let k = 0; k < 3; k++) { const a = k * 2.094; const leg = cyl(tri, .015, .018, 1.3, M.wood, Math.sin(a) * .22, .62, Math.cos(a) * .22); leg.rotation.set(Math.cos(a) * -.18, 0, Math.sin(a) * .18); }
      const tube = new T.Group(); tube.position.set(0, 1.27, 0); tube.rotation.set(-.75, .4, 0); tri.add(tube);
      cyl(tube, .045, .062, 1.05, M.brass, 0, .1, 0); cyl(tube, .02, .02, .1, M.brass, 0, -.47, 0); for (const y of [-.2, .3]) mesh(tube, new T.TorusGeometry(.058, .008, 6, 20), M.dark, 0, y, 0, Math.PI / 2);
      return { group: g, anchor: new T.Vector3(.3, 1.75, 0), radius: 7, label: 'The research desk' };
    },
    // Computer Science: card-catalogue engine with drawers, gears and an amber dial
    cs() {
      const M = mats(), g = new T.Group();
      box(g, .95, 1.0, .5, M.wood, 0, .5, 0);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { box(g, .2, .2, .02, M.light, -.33 + c * .22, .17 + r * .22, .26); cyl(g, .012, .012, .03, M.brass, -.33 + c * .22, .17 + r * .22, .28, Math.PI / 2); }
      box(g, 1.0, .04, .55, M.dark, 0, 1.02, 0);
      for (let k = 0; k < 3; k++) {
        const r = .11 - k * .02, w = cyl(g, r, r, .025, M.brass, -.28 + k * .18, 1.16, -.08, Math.PI / 2, 0, 0, 20); w.userData.spin = (k % 2 ? -1 : 1) * (.6 + k * .2);
        const n = 12 - k * 2; for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; box(w, .022, .025, .03, M.brass, Math.cos(a) * (r + .008), 0, Math.sin(a) * (r + .008), 0, -a, 0); }
        cyl(w, .02, .02, .04, M.dark, 0, 0, 0);
      }
      const dial = mesh(g, new T.CircleGeometry(.07, 24), M.amber, .3, 1.15, .01); dial.castShadow = false; mesh(g, new T.TorusGeometry(.075, .01, 6, 24), M.brass, .3, 1.15, .012);
      box(g, .16, .06, .09, M.paper, .3, 1.07, .14, 0, .2);
      return { group: g, anchor: new T.Vector3(0, 1.7, 0), radius: 7, label: 'The catalogue engine', animate: t => g.children.forEach(m => { if (m.userData.spin) m.rotation.y = t * m.userData.spin; }) };
    },
    // History: map table with a parchment chart and brass dividers
    history() {
      const M = mats(), g = new T.Group();
      box(g, 1.45, .06, .92, M.wood, 0, .8, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, .045, .035, .8, M.dark, sx * .62, .4, sz * .38);
      const map = canvasTex(512, 320, (c, w, h) => { c.fillStyle = '#d9c39a'; c.fillRect(0, 0, w, h); c.fillStyle = '#b89a66'; let s = 9; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let k = 0; k < 7; k++) { c.beginPath(); const cx = 40 + r() * (w - 80), cy = 40 + r() * (h - 80); for (let a = 0; a < 6.3; a += .5) { const rr = 25 + r() * 45; c.lineTo(cx + Math.cos(a) * rr * 1.4, cy + Math.sin(a) * rr); } c.fill(); } c.strokeStyle = '#6a4a26'; c.lineWidth = 2; c.beginPath(); c.arc(w - 70, h - 70, 38, 0, 7); c.stroke(); for (let a = 0; a < 4; a++) { c.beginPath(); c.moveTo(w - 70, h - 70); c.lineTo(w - 70 + Math.cos(a * 1.571) * 50, h - 70 + Math.sin(a * 1.571) * 50); c.stroke(); } c.strokeStyle = 'rgba(90,60,30,.35)'; for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } });
      mesh(g, new T.PlaneGeometry(1.15, .72), texMat(map, .9), 0, .835, 0, -Math.PI / 2);
      for (const s of [-1, 1]) cyl(g, .035, .035, .78, M.paper, s * .6, .865, 0, Math.PI / 2);
      for (const s of [-1, 1]) box(g, .012, .006, .34, M.brass, .25 + s * .05, .84, .05, 0, s * .15);
      return { group: g, anchor: new T.Vector3(0, 1.65, 0), radius: 7, label: 'The map table' };
    },
    // Philosophy: marble plinth with an oil lamp and an open codex
    philosophy() {
      const M = mats(), g = new T.Group();
      box(g, .6, 1.0, .6, M.marble, 0, .5, 0); box(g, .72, .06, .72, M.marble, 0, 1.03, 0); box(g, .72, .08, .72, M.marble, 0, .04, 0);
      const top = new T.Group(); top.position.set(-.06, 1.1, 0); top.rotation.x = .32; g.add(top);
      box(top, .5, .03, .38, M.dark, 0, 0, 0); openBook(top, .44, .3, .015, M.green, 21);
      const lamp = new T.Group(); lamp.position.set(.26, 1.06, .18); g.add(lamp);
      const body = mesh(lamp, new T.SphereGeometry(.06, 16, 10), M.brass, 0, .04, 0); body.scale.set(1.4, .55, 1); cyl(lamp, .012, .015, .05, M.brass, .07, .05, 0, 0, 0, 1.2); flame(lamp, .1, .1, 0, 1.2);
      return { group: g, anchor: new T.Vector3(0, 1.8, 0), radius: 7, label: 'The philosopher’s plinth' };
    },
    // Literature: writing bureau with manuscripts, inkwell, quill and a candle
    literature() {
      const M = mats(), g = new T.Group();
      box(g, 1.05, .78, .56, M.wood, 0, .39, 0); for (let k = 0; k < 3; k++) { box(g, .3, .14, .02, M.light, -.34 + k * .34, .58, .285); cyl(g, .01, .01, .02, M.brass, -.34 + k * .34, .58, .3, Math.PI / 2); }
      box(g, 1.05, .38, .2, M.dark, 0, .97, -.18); box(g, 1.0, .02, .18, M.wood, 0, .98, -.17); bookRow(g, 9, -.46, .99, -.18, 5);
      for (let k = 0; k < 4; k++) box(g, .3, .004, .4, M.paper, -.18 + k * .02, .785 + k * .005, .08, 0, .12 - k * .08);
      cyl(g, .035, .04, .05, M.black, .3, .805, .1); mesh(g, new T.PlaneGeometry(.025, .22), M.white, .32, .93, .1, 0, 0, -.4);
      cyl(g, .025, .025, .14, M.cream, .42, .85, -.02); flame(g, .42, .95, -.02);
      return { group: g, anchor: new T.Vector3(0, 1.65, 0), radius: 7, label: 'The writer’s bureau' };
    },
    // Mathematics: slate easel with geometry and a brass compass
    math() {
      const M = mats(), g = new T.Group();
      for (const s of [-1, 1]) box(g, .05, 1.9, .05, M.wood, s * .45, .93, .05, -.08, 0, s * -.04);
      box(g, .05, 1.85, .05, M.wood, 0, .9, -.32, .3);
      const board = canvasTex(512, 384, (c, w, h) => { c.fillStyle = '#26302c'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(240,236,220,.85)'; c.fillStyle = 'rgba(240,236,220,.85)'; c.lineWidth = 3; c.beginPath(); c.arc(150, 170, 90, 0, 7); c.stroke(); c.beginPath(); c.moveTo(150, 80); c.lineTo(150, 260); c.moveTo(60, 170); c.lineTo(240, 170); c.stroke(); c.beginPath(); c.moveTo(300, 280); c.lineTo(460, 280); c.lineTo(300, 120); c.closePath(); c.stroke(); c.font = '34px Georgia'; c.fillText('a² + b² = c²', 290, 60); c.fillText('π r²', 120, 330); c.fillText('e^{iπ} + 1 = 0', 300, 340); });
      mesh(g, new T.PlaneGeometry(1.0, .75), texMat(board, .95), 0, 1.3, .09, -.08);
      box(g, 1.04, .025, .07, M.dark, 0, .9, .12);
      for (const s of [-1, 1]) box(g, .008, .008, .2, M.brass, .3 + s * .02, .92, .12, 0, s * .2, 0);
      return { group: g, anchor: new T.Vector3(0, 2.05, 0), radius: 7, label: 'The mathematician’s easel' };
    },
    // Art: tall stand with an illuminated manuscript and pots of pigment
    art() {
      const M = mats(), g = new T.Group();
      for (const a of [0, Math.PI / 2]) box(g, .7, .05, .08, M.dark, 0, .025, 0, 0, a);
      cyl(g, .045, .06, 1.15, M.wood, 0, .6, 0);
      const top = new T.Group(); top.position.set(0, 1.22, 0); top.rotation.x = .5; g.add(top);
      box(top, .6, .03, .44, M.dark, 0, 0, 0); openBook(top, .54, .38, .015, M.blue, 33).children.forEach((m, i) => { if (i) m.material[2] = texMat(pageTex(33 + i, true)); });
      box(g, .36, .02, .16, M.wood, .38, .95, 0); [0xd4a52a, 0x2a4a9a, 0xc0392b].forEach((c, k) => cyl(g, .025, .025, .04, new T.MeshStandardMaterial({ color: c, roughness: .4 }), .28 + k * .09, .98, 0));
      return { group: g, anchor: new T.Vector3(0, 1.95, 0), radius: 7, label: 'The illuminator’s stand' };
    },
    // Personal Library: your own small writing desk with a name plate
    personal(o = {}) {
      const M = mats(), g = new T.Group();
      box(g, 1.15, .05, .62, M.wood, 0, .74, 0); legs(g, 1.15, .62, .74, M.dark);
      box(g, .3, .015, .22, M.green, -.25, .772, 0);
      const lamp = new T.Group(); lamp.position.set(.4, .765, -.15); g.add(lamp);
      cyl(lamp, .07, .08, .02, M.brass, 0, .01, 0); cyl(lamp, .01, .01, .36, M.brass, 0, .19, 0); mesh(lamp, new T.CylinderGeometry(.06, .13, .12, 18, 1, true), new T.MeshStandardMaterial({ color: 0x1e5a3a, roughness: .4, side: T.DoubleSide }), 0, .4, 0);
      bell(g, .1, .765, .12);
      const plate = mesh(g, new T.PlaneGeometry(.42, .09), texMat(label(o.name || 'YOUR DESK', .42, .09, '#2a1a0e', '#e6c886')), -.05, .83, .25, -.35);
      box(g, .46, .11, .03, M.brass, -.05, .82, .235, -.35);
      return { group: g, anchor: new T.Vector3(0, 1.55, 0), radius: 7, label: 'Your librarian desk', setName(name) { plate.material.map.dispose(); plate.material.map = label(name || 'YOUR DESK', .42, .09, '#2a1a0e', '#e6c886'); plate.material.needsUpdate = true; } };
    },
    // Forbidden Archives: a sealed, chained book under a slow red sigil
    forbidden() {
      const M = mats(), g = new T.Group();
      cyl(g, .3, .4, .95, M.stone, 0, .475, 0, 0, 0, 0, 8); cyl(g, .38, .34, .08, M.stone, 0, .99, 0, 0, 0, 0, 8);
      box(g, .44, .13, .33, M.black, 0, 1.1, 0); box(g, .4, .11, .3, new T.MeshStandardMaterial({ color: 0x9a8f78, roughness: .9 }), .015, 1.1, 0);
      for (const z of [-.08, .08]) box(g, .47, .14, .03, M.iron, 0, 1.1, z);
      box(g, .06, .08, .06, M.iron, .2, 1.1, 0);
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const t = k / 5; mesh(g, new T.TorusGeometry(.03, .007, 5, 10), M.iron, s * (.24 + t * .08), 1.08 - t * .55 - Math.sin(t * 3.1) * .04, s * .02, 0, k % 2 ? Math.PI / 2 : 0, 0); }
      const rune = canvasTex(256, 256, (c, w, h) => { c.strokeStyle = '#ff4a3a'; c.lineWidth = 5; c.beginPath(); c.arc(128, 128, 110, 0, 7); c.stroke(); c.beginPath(); c.arc(128, 128, 84, 0, 7); c.stroke(); c.font = '30px serif'; c.fillStyle = '#ff6a4a'; c.textAlign = 'center'; for (let k = 0; k < 8; k++) { c.save(); c.translate(128, 128); c.rotate(k * .785); c.fillText('ᚱᛟᛞᚨᛊᛗ'[k % 6], 0, -92); c.restore(); } c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 2.094 * 1.25; c.lineTo(128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70); } c.closePath(); c.stroke(); });
      const sig = mesh(g, new T.PlaneGeometry(.62, .62), new T.MeshBasicMaterial({ map: rune, transparent: true, opacity: .85, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), 0, 1.42, 0, -Math.PI / 2); sig.castShadow = false;
      return { group: g, anchor: new T.Vector3(0, 1.95, 0), radius: 7, label: 'The sealed book', animate: t => { sig.rotation.z = t * .25; sig.material.opacity = .65 + Math.sin(t * 1.7) * .2; } };
    },

    // ---- reading-room objects (room scale, the reader walks right up to them) ----
    // Study: a turned wooden lectern holding a large open book
    study() {
      const M = mats(), g = new T.Group();
      for (let k = 0; k < 3; k++) { const a = k * 2.094; box(g, .05, .04, .36, M.dark, Math.sin(a) * .13, .02, Math.cos(a) * .13, 0, a); }
      cyl(g, .035, .055, 1.0, M.wood, 0, .52, 0); mesh(g, new T.TorusGeometry(.05, .012, 6, 18), M.brass, 0, .3, 0, Math.PI / 2);
      const top = new T.Group(); top.position.set(0, 1.07, 0); top.rotation.x = .42; g.add(top);
      box(top, .56, .03, .42, M.wood, 0, 0, 0); box(top, .56, .04, .02, M.wood, 0, .02, .2); openBook(top, .5, .34, .015, M.red, 41);
      mesh(top, new T.PlaneGeometry(.018, .2), new T.MeshStandardMaterial({ color: 0x8a1a1a, side: T.DoubleSide }), .02, -.05, .19, 0, 0, 0);
      return { group: g, anchor: new T.Vector3(0, 1.55, 0), radius: 2.5, label: 'The reading lectern' };
    },
    // Hearth study: a two-tier book trolley with a service bell
    hearth() {
      const M = mats(), g = new T.Group();
      for (const y of [.22, .62]) box(g, .8, .03, .4, M.wood, 0, y, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(g, .018, .018, .66, M.dark, sx * .37, .41, sz * .17); cyl(g, .045, .045, .025, M.brass, sx * .33, .05, sz * .17, 0, 0, Math.PI / 2, 14); }
      box(g, .82, .02, .02, M.brass, 0, .75, .19); bookRow(g, 14, -.38, .235, 0, 2); bookRow(g, 8, -.38, .635, 0, 9); bell(g, .28, .635, .05);
      return { group: g, anchor: new T.Vector3(0, 1.25, 0), radius: 2.4, label: 'The book trolley' };
    },
    // Tea room: low table with a teapot, two cups and a book, and a cushion
    tea() {
      const M = mats(), g = new T.Group();
      box(g, .8, .045, .55, M.light, 0, .32, 0); legs(g, .8, .55, .3, M.wood, .045);
      box(g, .55, .06, .55, new T.MeshStandardMaterial({ color: 0x8a3a2a, roughness: .95 }), 0, .03, .55);
      const pot = new T.Group(); pot.position.set(-.15, .345, -.05); g.add(pot);
      const body = mesh(pot, new T.SphereGeometry(.08, 18, 12), M.clay, 0, .07, 0); body.scale.y = .85;
      cyl(pot, .012, .02, .1, M.clay, .1, .09, 0, 0, 0, -.9); mesh(pot, new T.TorusGeometry(.05, .01, 6, 16, Math.PI), M.clay, -.08, .1, 0, 0, 0, Math.PI / 2);
      cyl(pot, .035, .045, .02, M.clay, 0, .14, 0); mesh(pot, new T.SphereGeometry(.012, 8, 6), M.clay, 0, .16, 0);
      for (const x of [.08, .2]) cyl(g, .03, .025, .045, M.cream, x, .365, .1);
      box(g, .2, .035, .28, M.green, .18, .36, -.1, 0, .25);
      return { group: g, anchor: new T.Vector3(0, .95, 0), radius: 2.4, label: 'The tea table' };
    },
    // Alpine lodge: an explorer's chest with a map, a lantern and coiled rope
    alpine() {
      const M = mats(), g = new T.Group();
      box(g, .8, .42, .45, M.wood, 0, .21, 0); box(g, .82, .08, .47, M.dark, 0, .46, 0);
      for (const x of [-.3, .3]) box(g, .04, .5, .47, M.iron, x, .25, 0);
      const map = canvasTex(256, 200, (c, w, h) => { c.fillStyle = '#e2d2ac'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7a5a36'; c.lineWidth = 2; for (let k = 0; k < 8; k++) { c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, 30 + k * 20 + Math.sin(x * .05 + k) * 10); c.stroke(); } c.fillStyle = '#b03a2a'; c.beginPath(); c.moveTo(170, 60); c.lineTo(185, 90); c.lineTo(155, 90); c.fill(); });
      mesh(g, new T.PlaneGeometry(.36, .28), texMat(map, .9), -.12, .505, .02, -Math.PI / 2, 0, .2);
      const lan = new T.Group(); lan.position.set(.24, .5, -.05); g.add(lan);
      cyl(lan, .055, .06, .02, M.iron, 0, .01, 0); const glass = cyl(lan, .045, .045, .12, new T.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffa040, emissiveIntensity: .8, roughness: .2 }), 0, .08, 0); glass.castShadow = false;
      cyl(lan, .05, .055, .03, M.iron, 0, .155, 0); mesh(lan, new T.TorusGeometry(.03, .006, 6, 14), M.iron, 0, .19, 0);
      for (let k = 0; k < 3; k++) mesh(g, new T.TorusGeometry(.13 - k * .01, .014, 6, 24), new T.MeshStandardMaterial({ color: 0xb89a62, roughness: .9 }), .52, .015 + k * .028, .15, Math.PI / 2);
      return { group: g, anchor: new T.Vector3(0, 1.05, 0), radius: 2.4, label: 'The explorer’s chest' };
    },
    // Reef: an ancient pedestal with coral and a seashell holding a pearl
    reef() {
      const M = mats(), g = new T.Group();
      cyl(g, .22, .32, .85, new T.MeshStandardMaterial({ color: 0x6a8a86, roughness: .9 }), 0, .425, 0, 0, 0, 0, 7); cyl(g, .3, .26, .08, new T.MeshStandardMaterial({ color: 0x5a7a76, roughness: .9 }), 0, .89, 0, 0, 0, 0, 7);
      [[.18, .2, .12, 0xe07a5f], [-.2, .45, -.1, 0xf2a65a], [.12, .7, -.18, 0xd9607a]].forEach(([x, y, z, c]) => { const k = mesh(g, new T.ConeGeometry(.04, .16, 6), new T.MeshStandardMaterial({ color: c, roughness: .8 }), x * 1.5, y, z * 1.6); k.rotation.z = x > 0 ? -.8 : .8; });
      [[-.12, .95, .14, 0xff8a6a], [.16, .93, -.1, 0xf6b26b], [-.2, .6, .02, 0xe86a8a]].forEach(([x, y, z, c], k) => { for (let j = 0; j < 3; j++) { const br = mesh(g, new T.CylinderGeometry(.008, .016, .12 - j * .02, 6), new T.MeshStandardMaterial({ color: c, roughness: .8 }), x + (j - 1) * .025, y + .05, z); br.rotation.z = (j - 1) * .5; } });
      // scallop valves: a ribbed fan, cupped, the lower one lying open and the upper one hinged up at the back
      const ribs = canvasTex(256, 256, (c, w, h) => { const gr = c.createRadialGradient(128, 230, 10, 128, 230, 230); gr.addColorStop(0, '#f6d7c0'); gr.addColorStop(1, '#e9a98a'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(150,80,60,.45)'; c.lineWidth = 5; for (let k = 0; k <= 14; k++) { const a = Math.PI * (.12 + k / 14 * .76); c.beginPath(); c.moveTo(128, 236); c.lineTo(128 + Math.cos(a) * 240, 236 - Math.sin(a) * 240); c.stroke(); } });
      const valve = () => { const geo = new T.CircleGeometry(.16, 36, Math.PI * .12, Math.PI * .76), pa = geo.attributes.position, uv = geo.attributes.uv; for (let k = 0; k < pa.count; k++) { const x = pa.getX(k), y = pa.getY(k), rr = Math.hypot(x, y); pa.setZ(k, -rr * rr * 1.6 - Math.abs(Math.sin(Math.atan2(y, x) * 15)) * .006 * rr / .16); uv.setXY(k, .5 + x / .34, .08 + y / .34); } geo.computeVertexNormals(); return new T.Mesh(geo, new T.MeshStandardMaterial({ map: ribs, roughness: .5, side: T.DoubleSide })); };
      const shell = new T.Group(); shell.position.set(0, .935, .02); shell.scale.setScalar(1.7); g.add(shell);
      const low = valve(); low.rotation.x = -Math.PI / 2; low.position.z = .09; shell.add(low); low.castShadow = true;
      const up = valve(); up.rotation.x = -Math.PI / 2 - 1.05; up.position.set(0, .0, -.075); up.scale.y = -1; up.rotation.order = 'XYZ'; shell.add(up); up.castShadow = true;
      mesh(shell, new T.SphereGeometry(.03, 18, 14), M.pearl, 0, .03, .02);
      return { group: g, anchor: new T.Vector3(0, 1.45, 0), radius: 2.4, label: 'The seashell pedestal' };
    },
    // Fireplace lounge: a tiered antique bookstand with an open book on top
    fireplace() {
      const M = mats(), g = new T.Group();
      for (const s of [-1, 1]) box(g, .04, 1.05, .42, M.dark, s * .3, .52, 0);
      for (const [y, z] of [[.18, .06], [.5, -.02]]) { box(g, .6, .025, .3, M.wood, 0, y, z, -.08); bookRow(g, 10, -.27, y + .01, z, 4 + Math.round(y * 10)); }
      const top = new T.Group(); top.position.set(0, 1.07, 0); top.rotation.x = .38; g.add(top);
      box(top, .66, .03, .44, M.wood, 0, 0, 0); box(top, .66, .04, .02, M.brass, 0, .02, .21); openBook(top, .56, .36, .015, M.red, 51);
      return { group: g, anchor: new T.Vector3(0, 1.55, 0), radius: 2.5, label: 'The fireside bookstand' };
    },
    // Custom rooms: a librarian desk in the room's own wood colour with its name on a plate
    custom(o = {}) {
      const M = mats(), g = new T.Group(), wood = new T.MeshStandardMaterial({ color: o.color != null ? o.color : 0x5e3c26, roughness: .5 });
      box(g, 1.0, .05, .55, wood, 0, .74, 0); for (const sx of [-1, 1]) box(g, .3, .72, .5, wood, sx * .34, .36, 0);
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { box(g, .26, .2, .015, M.dark, sx * .34, .15 + k * .22, .255); cyl(g, .01, .01, .02, M.brass, sx * .34, .15 + k * .22, .27, Math.PI / 2); }
      openBook(g, .4, .28, .765, M.green, 61); bell(g, .36, .765, .1);
      const plate = mesh(g, new T.PlaneGeometry(.5, .085), texMat(label((o.name || 'My room').toUpperCase().slice(0, 28), .5, .085, '#20140c', '#e6c886')), -.02, .7, .28);
      box(g, .54, .1, .01, M.brass, -.02, .7, .274);
      return { group: g, anchor: new T.Vector3(0, 1.4, 0), radius: 2.5, label: 'Your room’s librarian desk' };
    }
  };

  window.AskObjects = {
    ROOM_LABELS: { hall: 'Grand Hall', science: 'Science', cs: 'Computer Science', history: 'History', philosophy: 'Philosophy', literature: 'Literature', math: 'Mathematics', art: 'Art', personal: 'Personal Library', forbidden: 'Forbidden Archives', study: 'Reading Study', hearth: 'Hearth Study', tea: 'Tea Room', alpine: 'Alpine Study', reef: 'Underwater Study', fireplace: 'Fireplace Lounge', custom: 'Your room' },
    build(id, THREE, opts) {
      T = THREE; const b = B[id]; if (!b) return null;
      const r = b(opts || {}); r.id = id; r.group.userData.askId = id;
      r.group.traverse(o => { if (o.isMesh) o.userData.askId = id; });
      return r;
    }
  };
})();
