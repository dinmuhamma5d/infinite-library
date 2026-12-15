// Infinite Library — rooms that readers design themselves.
// window.CustomRoom.make(cfg, name) returns a room kind (same shape as rooms/fireplace.js) built from cfg.
// window.CustomRoom.OPTIONS describes every choice for the builder UI; DEFAULTS is a new room.
//
// Furniture goes into fixed, tested places so it never blocks the reading desk, the lectern or the window:
//   hearth on the right wall · seating and rug in front of it · table between the chairs ·
//   lamp in the far right corner · extra bookcase on the right wall near the back · globe on the left.
// Each piece is a small function below (hearth, armchair, sofa, rug, table, ...): replace one with a
// modelled version and the rest keeps working.
(function () {
  'use strict';
  const OPTIONS = {
    wall:    { label: 'Walls', type: 'color', choices: { cream: 0xe8d8bc, sage: 0xa9b59a, rose: 0xc99a90, blue: 0x8fa3b8, ochre: 0xc9a066, charcoal: 0x5c5853 } },
    panel:   { label: 'Wood panelling', type: 'color', choices: { walnut: 0x5e3c26, oak: 0x9a7048, ebony: 0x2b211b, white: 0xd9d2c4 } },
    floor:   { label: 'Floor', type: 'color', choices: { honey: 0xd8c0a8, dark: 0x8a6a52, ash: 0xc8c4bc, red: 0xb07a62 } },
    hearth:  { label: 'Fireplace', type: 'choice', choices: { none: 'None', stone: 'Stone', brick: 'Brick' } },
    seating: { label: 'Seating', type: 'choice', choices: { none: 'None', one: 'Armchair', two: 'Two armchairs', sofa: 'Sofa' } },
    fabric:  { label: 'Upholstery', type: 'color', choices: { wine: 0x6e2a24, emerald: 0x2c5a44, navy: 0x2b3a5e, mustard: 0xa8782a, grey: 0x6a6662 } },
    rug:     { label: 'Rug', type: 'choice', choices: { none: 'None', round: 'Round', long: 'Rectangular' } },
    rugColor:{ label: 'Rug colour', type: 'color', choices: { crimson: 0x4a1c1a, indigo: 0x1e2a4a, olive: 0x3a4a22, sand: 0x8a6a42 } },
    table:   { label: 'Tea table', type: 'bool' },
    light:   { label: 'Corner light', type: 'choice', choices: { none: 'None', candles: 'Candelabrum', lamp: 'Floor lamp' } },
    shelf:   { label: 'Extra bookcase', type: 'bool' },
    curio:   { label: 'Ornament', type: 'choice', choices: { none:'None', Atlas:'Sphere', Lantern:'Lantern', Vase:'Blossom', Alps:'Snow globe', Shell:'Pearl' } },
    globe:   { label: 'Globe', type: 'bool' },
    art:     { label: 'Paintings', type: 'bool' },
    cat:     { label: 'Cat', type: 'choice', choices: { none: 'None', ginger: 'Ginger', grey: 'Grey', black: 'Black', white: 'White' } }
  };
  const DEFAULTS = { curio:'Atlas', wall: 'cream', panel: 'walnut', floor: 'honey', hearth: 'stone', seating: 'two', fabric: 'emerald', rug: 'round', rugColor: 'indigo', table: true, light: 'lamp', shelf: false, globe: true, art: true, cat: 'grey' };
  const CAT_COATS = { ginger: [0xc4762f, 0xf0dcc0], grey: [0x7c7c80, 0xd8d6d2], black: [0x1f1c1c, 0x3a3434], white: [0xeeeae2, 0xffffff] };
  const val = (k, v) => OPTIONS[k].choices[v];
  const HEARTH = [3.98, .2]; // right wall, centred on the room

  function make(cfgIn, name) {
    const cfg = { ...DEFAULTS, ...(cfgIn || {}) };
    const fireOn = cfg.hearth !== 'none';
    return {
      name: name || 'My room', note: '', custom: true, cfg,
      tint: { wall: val('wall', cfg.wall), panel: val('panel', cfg.panel), floor: val('floor', cfg.floor) },
      fire: fireOn ? { boost: 1.6, distance: 10, pos: [3.18, .72, .2] } : { boost: 0, pos: [3.18, .72, .2] },
      walkStart: { pos: [-.6, 1.58, 2.2], yaw: 1.06 },
      cams: { sitting: { wide: [[-2.3, 1.85, 2.75], [2.3, .75, -.35], 56] }, standing: { wide: [[-2.3, 1.85, 2.75], [2.3, .75, -.35], 56] } },
      build(ctx) { return build(ctx, cfg, name); }
    };
  }

  function build(ctx, cfg, name) {
    const { T, M, add, box, tex, rr, flameMaterial } = ctx;
    const G = new T.Group(); G.name = 'custom-room';
    const fabric = new T.MeshStandardMaterial({ color: val('fabric', cfg.fabric), roughness: .95, normalMap: M.velvet.normalMap || null });
    const wood = M.dark, brass = M.brass, blocks = [], candles = [];
    let flames = null, glow = null, hearthGroup = null;

    // ---------- HEARTH ----------
    if (cfg.hearth !== 'none') {
      const brick = cfg.hearth === 'brick';
      const stone = new T.MeshStandardMaterial({ color: brick ? 0xa0584a : 0x8d8174, roughness: .92, map: M.stone.map || null });
      const soot = new T.MeshBasicMaterial({ color: 0x080504 });
      const h = hearthGroup = new T.Group(); h.position.set(HEARTH[0], 0, HEARTH[1]); h.rotation.y = -Math.PI / 2; G.add(h);
      add(h, box(2.5, 1.4, .55), stone, 0, .7, .27); add(h, box(1.2, .9, .12), soot, 0, .48, .5, 0, 0, 0, false);
      add(h, box(2.8, .1, .9), stone, 0, .05, .48); add(h, box(2.9, .12, .66), wood, 0, 1.46, .32); add(h, box(2.2, 2.08, .46), stone, 0, 2.56, .2);
      for (let i = 0; i < 3; i++) add(h, new T.CylinderGeometry(.065, .07, .74, 8), new T.MeshStandardMaterial({ color: 0x3a2416, roughness: .9 }), rr(-.16, .16), .14 + i * .05, .5, 0, 0, Math.PI / 2 + rr(-.35, .35)).castShadow = false;
      flames = add(h, new T.PlaneGeometry(1, .74), flameMaterial(), 0, .48, .6, 0, 0, 0, false);
      glow = add(h, new T.PlaneGeometry(1.3, .5), new T.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: .26, blending: T.AdditiveBlending, depthWrite: false }), 0, .12, .96, -Math.PI / 2, 0, 0, false);
      for (const x of [-1.1, 1.05]) { add(h, new T.CylinderGeometry(.03, .03, .22, 12), new T.MeshStandardMaterial({ color: 0xf1e6cf }), x, 1.63, .42); candles.push(add(h, new T.SphereGeometry(.018, 8, 6), new T.MeshBasicMaterial({ color: 0xffc56a }), x, 1.77, .42, 0, 0, 0, false)); }
      blocks.push((x, z) => x > 2.9 && Math.abs(z - .2) < 1.45);
    }

    // ---------- PAINTINGS ----------
    if (cfg.art) {
      const scene = (seed, sky, hill) => tex(256, 160, g => { const gr = g.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, sky); gr.addColorStop(1, '#2a2418'); g.fillStyle = gr; g.fillRect(0, 0, 256, 160); g.fillStyle = hill; g.beginPath(); g.moveTo(0, 120); for (let x = 0; x <= 256; x += 16) g.lineTo(x, 100 + Math.sin(x * .03 + seed) * 18); g.lineTo(256, 160); g.lineTo(0, 160); g.fill(); });
      const frame = (x, y, z, ry, w, h, map) => { const f = new T.Group(); f.position.set(x, y, z); f.rotation.y = ry; G.add(f); add(f, box(w + .12, h + .12, .05), brass, 0, 0, 0); add(f, new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: .8 }), 0, 0, .03, 0, 0, 0, false); };
      if (cfg.hearth !== 'none') frame(3.95 - .46, 2.45, .2, -Math.PI / 2, 1.2, .76, scene(1, '#2b3448', '#1e2418'));
      else frame(3.97, 2.1, .2, -Math.PI / 2, 1.5, .95, scene(1, '#6a7a9a', '#3a4a2a'));
      frame(3.97, 2.05, 2.7, -Math.PI / 2, .7, .9, scene(4, '#8a6a52', '#4a2a1a'));
    }

    // ---------- SEATING (faces the fire, or the room's centre without one) ----------
    const face = (x, z) => Math.atan2(3.3 - x, .2 - z);
    function armchair(x, z) {
      const c = new T.Group(); c.position.set(x, 0, z); c.rotation.y = face(x, z); G.add(c);
      add(c, box(.8, .18, .78), fabric, 0, .42, 0); add(c, box(.82, .3, .8), fabric, 0, .2, 0); add(c, box(.82, .92, .2), fabric, 0, .88, -.32, -.1);
      for (const s of [-1, 1]) { add(c, box(.16, .3, .74), fabric, s * .41, .58, .02); add(c, box(.1, .5, .3), fabric, s * .39, 1.05, -.24); for (const zz of [-.3, .3]) add(c, new T.CylinderGeometry(.025, .02, .12, 8), wood, s * .34, .06, zz); }
      blocks.push((px, pz) => Math.hypot(px - x, pz - z) < .6);
    }
    function sofa(x, z) {
      const c = new T.Group(); c.position.set(x, 0, z); c.rotation.y = face(x, z); G.add(c);
      add(c, box(1.9, .3, .85), fabric, 0, .22, 0); add(c, box(1.8, .16, .75), fabric, 0, .45, .03); add(c, box(1.9, .7, .2), fabric, 0, .75, -.34, -.08);
      for (const s of [-1, 1]) { add(c, box(.18, .52, .85), fabric, s * .95, .4, 0); add(c, box(.5, .14, .12), fabric, s * .45, .62, -.18, -.3); for (const zz of [-.32, .32]) add(c, new T.CylinderGeometry(.025, .02, .1, 8), wood, s * .85, .05, zz); }
      blocks.push((px, pz) => Math.hypot(px - x, pz - z) < 1.05);
    }
    if (cfg.seating === 'one') armchair(1.1, .35);
    if (cfg.seating === 'two') { armchair(1.1, .35); armchair(1.55, 1.7); }
    if (cfg.seating === 'sofa') sofa(1.25, 1.55);

    // ---------- RUG & TABLE ----------
    if (cfg.rug !== 'none') {
      const c = '#' + val('rugColor', cfg.rugColor).toString(16).padStart(6, '0');
      const map = tex(256, 256, g => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#c9a25a'; g.lineWidth = 8;
        if (cfg.rug === 'round') { for (const r of [120, 90, 40]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } } else { g.strokeRect(14, 14, 228, 228); g.strokeRect(44, 44, 168, 168); } });
      const geo = cfg.rug === 'round' ? new T.CircleGeometry(1.2, 48) : new T.PlaneGeometry(2.4, 1.7);
      add(G, geo, new T.MeshStandardMaterial({ map, roughness: 1 }), 2.25, .008, .65, -Math.PI / 2, 0, cfg.rug === 'long' ? Math.PI / 2 : 0, false);
    }
    if (cfg.table) {
      const t = new T.Group(); t.position.set(.7, 0, cfg.seating === 'sofa' ? .6 : 1.25); G.add(t);
      add(t, new T.CylinderGeometry(.34, .34, .04, 28), wood, 0, .48, 0); add(t, new T.CylinderGeometry(.04, .05, .46, 10), wood, 0, .24, 0); add(t, new T.CylinderGeometry(.2, .22, .03, 20), wood, 0, .015, 0);
      const china = new T.MeshStandardMaterial({ color: 0xf3efe6, roughness: .3 });
      add(t, new T.SphereGeometry(.08, 16, 12), china, -.08, .56, -.04).scale.set(1, .8, 1);
      for (const [x, z] of [[.15, .1], [.12, -.16]]) add(t, new T.CylinderGeometry(.035, .028, .06, 14), china, x, .53, z);
      const tp = t.position; blocks.push((x, z) => Math.hypot(x - tp.x, z - tp.z) < .42);
    }

    // ---------- CORNER LIGHT (far right corner) ----------
    let lampLight = null;
    if (cfg.light === 'candles') {
      const cand = new T.Group(); cand.position.set(3.45, 0, 3.9); G.add(cand);
      add(cand, new T.CylinderGeometry(.14, .18, .04, 16), brass, 0, .02, 0); add(cand, new T.CylinderGeometry(.02, .02, 1.5, 8), brass, 0, .77, 0);
      for (const a of [0, 2.1, 4.2]) { const x = Math.sin(a) * .14, z = Math.cos(a) * .14; add(cand, new T.CylinderGeometry(.022, .022, .14, 10), new T.MeshStandardMaterial({ color: 0xf1e6cf }), x, 1.6, z); candles.push(add(cand, new T.SphereGeometry(.016, 8, 6), new T.MeshBasicMaterial({ color: 0xffc56a }), x, 1.69, z, 0, 0, 0, false)); }
      lampLight = new T.PointLight(0xffb86a, .7, 5, 1.8); lampLight.position.set(3.45, 1.75, 3.9); G.add(lampLight);
    } else if (cfg.light === 'lamp') {
      const lp = new T.Group(); lp.position.set(3.45, 0, 3.9); G.add(lp);
      add(lp, new T.CylinderGeometry(.16, .2, .04, 20), brass, 0, .02, 0); add(lp, new T.CylinderGeometry(.018, .018, 1.55, 8), brass, 0, .8, 0);
      add(lp, new T.CylinderGeometry(.2, .3, .3, 24, 1, true), new T.MeshStandardMaterial({ color: 0xf0e2c4, roughness: .7, emissive: 0xffd9a0, emissiveIntensity: .5, side: T.DoubleSide }), 0, 1.62, 0);
      lampLight = new T.PointLight(0xffd39a, .9, 6, 1.6); lampLight.position.set(3.45, 1.55, 3.9); G.add(lampLight);
    }
    if (cfg.light !== 'none') blocks.push((x, z) => Math.hypot(x - 3.45, z - 3.9) < .35);

    // ---------- EXTRA BOOKCASE (right wall, near the back) & GLOBE ----------
    if (cfg.shelf && window.Bindings) {
      const sh = new T.Group(); sh.position.set(3.78, 0, 2.95); sh.rotation.y = -Math.PI / 2; G.add(sh);
      add(sh, box(1.4, 2.2, .4), wood, 0, 1.1, 0);
      const books = Bindings.fill(sh, 1.25, 2, 4, 1, .32, .08, Math.random, false); books.position.set(0, .12, -.02);
      blocks.push((x, z) => x > 3.35 && Math.abs(z - 2.95) < .8);
    }
    if (cfg.globe) {
      const gl = new T.Group(); gl.position.set(-2.7, 0, 1.9); G.add(gl);
      add(gl, new T.CylinderGeometry(.18, .22, .05, 16), wood, 0, .03, 0); add(gl, new T.CylinderGeometry(.03, .04, .62, 8), wood, 0, .34, 0);
      const map = tex(256, 128, g => { g.fillStyle = '#c9b48a'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#6a7a4a'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rr(0, 256), rr(20, 108), rr(12, 34), rr(8, 22), rr(0, 3), 0, 7); g.fill(); } g.strokeStyle = 'rgba(80,60,30,.4)'; for (let y = 16; y < 128; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } });
      const ball = add(gl, new T.SphereGeometry(.24, 28, 18), new T.MeshStandardMaterial({ map, roughness: .6 }), 0, .9, 0); ball.rotation.z = .4;
      add(gl, new T.TorusGeometry(.27, .012, 6, 40, Math.PI * 1.4), brass, 0, .9, 0, 0, 0, .4);
      blocks.push((x, z) => Math.hypot(x + 2.7, z - 1.9) < .35);
    }

    // ---------- CAT ----------
    let cat = null;
    if (cfg.cat !== 'none' && window.makeCat) {
      const [coat, chest] = CAT_COATS[cfg.cat] || CAT_COATS.grey;
      const hub = [.45, -.25];
      const spots = {
        rest: cfg.rug !== 'none' ? { x: 2.35, y: 0, z: .6, heading: -2.4, pose: 'sleep', route: [hub, [1.75, -.45]] } : { x: 2.2, y: 0, z: -.3, heading: -2.4, pose: 'sleep', route: [hub, [1.75, -.45]] },
        sill: { x: -1.05, y: 1.01, z: -2.86, heading: Math.PI, pose: 'sit', route: [hub, [-1.45, .55]], up: [-1.45, -1.9], down: [-1.45, -1.9] },
        corner: { x: -.9, y: 0, z: 1.6, heading: .6, pose: 'loaf', route: [hub] }
      };
      if (cfg.hearth !== 'none') spots.hearth = { x: 2.75, y: 0, z: 1.1, heading: Math.PI / 2, pose: 'sit', route: [hub, [1.75, -.45], [2.45, -.05]] };
      cat = window.makeCat(T, { start: 'rest', coat, chest, spots });
      G.add(cat.group);
    }

    function tick(t, dt) {
      const f = .85 + Math.sin(t * 13) * .08 + Math.sin(t * 7.3) * .07;
      for (const c of candles) c.scale.setScalar(f);
      if (glow) glow.material.opacity = .19 + .08 * f;
      if (lampLight && cfg.light === 'candles') lampLight.intensity = .6 + .12 * f;
      if (cat) cat.tick(t,Math.min(.08,dt));
      return !!(cat || candles.length || flames);
    }
    // ASK THE LIBRARIAN: a librarian desk in this room's own panelling wood, with the room's name on its plate
    const ask = window.AskObjects && AskObjects.build('custom', T, { color: val('panel', cfg.panel), name: name || 'My room' });
    if (ask) {
      ask.group.position.set(-2.5, 0, .9); ask.group.rotation.y = 1.4; G.add(ask.group); ask.block = .6;
      const hit = new T.Mesh(new T.BoxGeometry(1.05, 1.4, .7), new T.MeshBasicMaterial({ visible: false })); hit.position.y = .7; ask.group.add(hit); ask.hit = hit;
    }
    return { group: G, flames, fireplace: hearthGroup, tick, block: (x, z) => blocks.some(b => b(x, z)), cat, ask, pick: cat ? [cat.hit] : [], onPick: (o, camPos) => cat && cat.poke(camPos) };
  }

  window.CustomRoom = { make, OPTIONS, DEFAULTS };
})();
