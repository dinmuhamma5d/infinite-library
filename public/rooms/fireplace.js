// Infinite Library — Fireplace Lounge (prototype room for the Reading Room).
// Registered as window.RoomKinds.fireplace and built on demand by room.js.
//
// The room shares its shell with the reading study: walls, floor, ceiling, the window
// (with weather and time of day outside), the reading desk, lamp, chair and bookcases.
// This file only adds what makes it a lounge and hides what it replaces.
// Coordinates: the window wall is z = -3, the right wall x = +4, the left wall x = -4,
// the back wall z = +5, floor y = 0, ceiling y = 3.6. One unit = one metre.
//
// To edit the room: change the blocks below (HEARTH, SEATING, RUG & TABLE, DECOR, CAT).
(function () {
  'use strict';
  window.RoomKinds = window.RoomKinds || {};
  window.RoomKinds.fireplace = {
    name: 'Fireplace lounge',
    note: 'Fireside tea',
    // Wall and panel tint while this room is shown (the study restores its own).
    tint: { wall: 0xe0ccaa, panel: 0xa18770, floor: 0xffdbac },
    // Extra brightness for the fire light; it is the main light of this room.
    fire: { boost: 1.32, distance: 10, pos: [3.18, .72, .2] },
    // Where walking mode starts in this room (clear of furniture), and the direction to face (yaw, radians).
    walkStart: { pos: [-1.65, 1.52, 1.18], yaw: 1.37, fov: 54 },
    // Camera overrides for some views: [camera position, look-at point, field of view].
    cams: { sitting: { wide: [[-2.3, 1.85, 2.75], [2.3, .75, -.35], 56] }, standing: { wide: [[-2.3, 1.85, 2.75], [2.3, .75, -.35], 56] } },

    build(ctx) {
      const { T, M, add, box, tex, rr, flameMaterial } = ctx;
      const G = new T.Group(); G.name = 'fireplace-lounge';
      const stone = new T.MeshStandardMaterial({ color: 0xe0c7aa, roughness: .92, map: M.stone.map || null });
      const soot = new T.MeshBasicMaterial({ color: 0x080504 });
      const fabric = new T.MeshStandardMaterial({ color: 0x7e2830, roughness: .95, normalMap: M.velvet.normalMap || null });
      const wood = new T.MeshStandardMaterial({color:0x875338,roughness:.62}), brass = M.brass;
      const soft = (w,h,d,r) => new T.RoundedBoxGeometry(w,h,d,ctx.R.q==='low'?1:2,r);
      const trim = new T.MeshStandardMaterial({color:0xd6a55e,roughness:.45,metalness:.3});
      const pillow = new T.MeshStandardMaterial({color:0x27615c,roughness:.95});

      // ---------- HEARTH: a large stone fireplace on the right wall ----------
      const hearth = new T.Group(); hearth.position.set(3.98, 0, .2); hearth.rotation.y = -Math.PI / 2; G.add(hearth);
      const surround = new T.Group(); hearth.add(surround);
      add(surround, box(2.7, 1.45, .55), stone, 0, .725, .27);                // surround
      add(hearth, box(1.25, .92, .12), soot, 0, .5, .5, 0, 0, 0, false);    // firebox opening
      add(surround, box(2.95, .1, .95), stone, 0, .05, .5);                   // hearth slab on the floor
      add(surround, box(3.05, .12, .7), wood, 0, 1.51, .32);                  // mantel shelf
      add(hearth, box(2.35, 2.04, .48), stone, 0, 2.58, .2);                // chimney breast up to the ceiling
      add(surround, box(1.5, .05, .05), brass, 0, .97, .56);                  // brass trim over the opening
      for (let i = 0; i < 4; i++) {                                         // logs
        const log = add(hearth, new T.CylinderGeometry(.065, .07, .78, 8), new T.MeshStandardMaterial({ color: 0x3a2416, roughness: .9 }), rr(-.18, .18), .14 + i * .05, .5 + rr(-.08, .08), 0, 0, Math.PI / 2 + rr(-.35, .35));
        log.castShadow = false;
      }
      const flames = add(hearth, new T.PlaneGeometry(1.19, .95), flameMaterial(), 0, .58, .74, 0, 0, 0, false);
      const glow = add(hearth, new T.PlaneGeometry(1.4, .5), new T.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: .28, blending: T.AdditiveBlending, depthWrite: false }), 0, .12, .99, -Math.PI / 2, 0, 0, false);
      for (const side of [-1,1]) {
        add(surround,box(.24,1.24,.14),stone,side*.97,.74,.57);
        for(const y of [.18,1.29]) add(surround,box(.36,.12,.21),stone,side*.97,y,.57);
        add(surround,box(.042,.91,.052),trim,side*.645,.55,.57);
      }
      add(surround,box(2.93,.032,.71),trim,0,1.44,.32);
      // Moonlit mountain print
      add(hearth, box(1.35, .9, .05), brass, 0, 2.45, .46);
      add(hearth, new T.PlaneGeometry(1.2, .76), new T.MeshStandardMaterial({ roughness: .8, map: tex(256, 160, g => {
        const gr = g.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, '#2b3448'); gr.addColorStop(.55, '#7a6a52'); gr.addColorStop(1, '#2a2418');
        g.fillStyle = gr; g.fillRect(0, 0, 256, 160); g.fillStyle = '#e9d9a8'; g.beginPath(); g.arc(190, 40, 14, 0, 7); g.fill();
        for(let j=0;j<4;j++){
          g.fillStyle=['#927868','#63545a','#373943','#192829'][j];
          g.beginPath();g.moveTo(0,160);
          for(let x=0;x<=256;x++) g.lineTo(x,78+j*19+Math.sin(x*.038+j*2)*18+Math.sin(x*.12+j)*5+rr(-2,2));
          g.lineTo(256,160);g.fill();
        }
      }) }), 0, 2.45, .49, 0, 0, 0, false);
      // candles on the mantel
      const candles = [];
      for (const x of [-1.25, -1.05, 1.1]) {
        add(hearth, new T.CylinderGeometry(.03, .03, .2 + (x > 0 ? .06 : 0), 12), new T.MeshStandardMaterial({ color: 0xf1e6cf, roughness: .6 }), x, 1.67 + (x > 0 ? .03 : 0), .42);
        candles.push(add(hearth, new T.SphereGeometry(.018, 8, 6), new T.MeshBasicMaterial({ color: 0xffc56a }), x, 1.8 + (x > 0 ? .06 : 0), .42, 0, 0, 0, false));
      }
      // log basket beside the fire
      const basket = new T.Group(); basket.position.set(1.75, 0, .75); hearth.add(basket);
      add(basket, new T.CylinderGeometry(.26, .22, .34, 14, 1, true), new T.MeshStandardMaterial({ color: 0x5a4028, roughness: .9, side: T.DoubleSide }), 0, .17, 0);
      for (let i = 0; i < 5; i++) add(basket, new T.CylinderGeometry(.05, .05, .5, 7), new T.MeshStandardMaterial({ color: 0x6b4a30, roughness: .9 }), rr(-.1, .1), .3 + rr(0, .06), rr(-.1, .1), rr(-.4, .4), 0, Math.PI / 2 + rr(-.3, .3));

      // ---------- SEATING: two wing armchairs facing the fire ----------
      function armchair(x, z, ry) {
        const c = new T.Group(); c.position.set(x, 0, z); c.rotation.y = ry; G.add(c);
        add(c,soft(.89,.23,.82,.07),fabric,0,.25,0);
        add(c,soft(.75,.19,.72,.085),fabric,0,.425,.055);
        add(c,soft(.91,.96,.26,.12),fabric,0,.79,-.315,-.12);
        add(c,soft(.72,.71,.21,.1),fabric,0,.875,-.205,-.12);
        add(c,soft(.46,.38,.18,.085),pillow,.055,.68,.035,-.29,.08,.15);
        for(const side of [-1,1]){
          add(c,soft(.175,.38,.81,.08),fabric,side*.425,.48,.01);
          add(c,soft(.208,.19,.84,.09),fabric,side*.425,.65,.015);
          add(c,soft(.16,.62,.39,.078),fabric,side*.395,.89,-.235,-.14);
          for(const z of [-.3,.3]) add(c,new T.CylinderGeometry(.048,.034,.16,10),wood,side*.34,.08,z);
          for(const y of [.91,1.075]) add(c,new T.SphereGeometry(.017,8,6),trim,side*.145,y,-.1-(y-.88)*.12);
        }
        return c;
      }
      // Keep clear: the standing reader at the lectern (x 1.8–2.9, z -2.4…-0.4) and the desk by the window.
      const left = armchair(1.21, -.48, .13);     // faces the fire
      const right = armchair(1.9, 1.96, 3.84);     // angled toward the fire

      // ---------- RUG & TABLE ----------
      add(G,new T.PlaneGeometry(3.5,3.3),new T.MeshStandardMaterial({roughness:1,map:ctx.R.tx.rug}),1.53,.008,.79,-Math.PI/2,0,0,false);
      const table = new T.Group(); table.position.set(1.02, 0, 1.34); G.add(table);
      add(table, new T.CylinderGeometry(.34, .34, .04, 28), wood, 0, .48, 0);
      add(table, new T.CylinderGeometry(.04, .05, .46, 10), wood, 0, .24, 0);
      add(table, new T.CylinderGeometry(.2, .22, .03, 20), wood, 0, .015, 0);
      add(table,new T.TorusGeometry(.336,.006,6,36),trim,0,.49,0,Math.PI/2);
      // a teapot and two cups
      const china = new T.MeshStandardMaterial({ color: 0xf3efe6, roughness: .3 });
      add(table, new T.SphereGeometry(.08, 16, 12), china, -.08, .56, -.04).scale.set(1, .8, 1);
      add(table, new T.CylinderGeometry(.012, .02, .08, 8), china, .01, .57, -.04, 0, 0, -1);
      add(table,new T.TorusGeometry(.046,.009,6,20),china,-.156,.568,-.04);
      add(table,new T.CylinderGeometry(.042,.052,.014,20),trim,-.08,.618,-.04);
      add(table,new T.SphereGeometry(.014,10,8),trim,-.08,.636,-.04);
      for (const [x, z] of [[.15, .1], [.12, -.16]]) add(table, new T.CylinderGeometry(.035, .028, .06, 14), china, x, .53, z);

      // Keep the lightweight set visible until all three meshes are available.
      if (ctx.R.q !== 'low' && window.THREE_ADDONS?.GLTFLoader) {
        new window.THREE_ADDONS.GLTFLoader().load('/assets/models/lounge.glb?v=1', ({scene}) => {
          const chair = scene.getObjectByName('Wingback');
          const service = scene.getObjectByName('TeaService');
          const portal = scene.getObjectByName('Mantel');
          if (!chair || !service || !portal) return;
          scene.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
          for (const [group, model] of [[left,chair],[right,chair.clone()],[table,service],[surround,portal]]) {
            group.clear();
            group.add(model);
          }
          ctx.R.sun.shadow.needsUpdate = ctx.R.lampLight.shadow.needsUpdate = true;
          ctx.R.dirty = true;
        }, undefined, e => console.warn('Using lightweight lounge furniture',e));
      }

      // ---------- DECOR: a standing candelabrum in the corner ----------
      const cand = new T.Group(); cand.position.set(3.45, 0, 2.35); G.add(cand);
      add(cand, new T.CylinderGeometry(.14, .18, .04, 16), brass, 0, .02, 0); add(cand, new T.CylinderGeometry(.02, .02, 1.5, 8), brass, 0, .77, 0);
      for (const a of [0, 2.1, 4.2]) { const x = Math.sin(a) * .14, z = Math.cos(a) * .14; add(cand, new T.CylinderGeometry(.012,.012,.22,8), brass,x/2,1.44,z/2,0,a-Math.PI/2,-.7); add(cand, new T.CylinderGeometry(.044,.026,.034,12),brass,x,1.525,z); add(cand, new T.CylinderGeometry(.022, .022, .14, 10), new T.MeshStandardMaterial({ color: 0xf1e6cf }), x, 1.6, z); candles.push(add(cand, new T.SphereGeometry(.016, 8, 6), new T.MeshBasicMaterial({ color: 0xffc56a }), x, 1.69, z, 0, 0, 0, false)); }

      // ---------- CAT: sleeps on the rug, sits by the fire, visits the window sill ----------
      let cat = null;
      if (window.makeCat) {
        cat = window.makeCat(T, {
          start: 'rug',
          spots: {
            // route: waypoints from the hub (open floor at 0.45, -0.25) out to the spot
            rug:    { x: 2.35, y: 0, z: .45, heading: -2.4, pose: 'sleep', route: [[.45, -.25], [.51,.29], [1.63,.46]] },
            hearth: { x: 2.75, y: 0, z: 1.1, heading: Math.PI / 2, pose: 'sit', route: [[.45, -.25], [.51,.29], [1.63,.46], [2.45, -.05]] },
            sill:   { x: -1.05, y: 1.01, z: -2.86, heading: Math.PI, pose: 'sit', route: [[.45, -.25], [-1.45, .55]], up: [-1.45, -1.9], down: [-1.45, -1.9] },
            corner: { x: -.9, y: 0, z: 1.6, heading: .6, pose: 'loaf', route: [[.45, -.25]] }
          }
        });
        G.add(cat.group);
      }

      // per-frame: flicker the candles and the hearth glow; animate the cat.
      // Return true when the room changed and needs a full redraw.
      function tick(t, dt) {
        const f = .85 + Math.sin(t * 13) * .08 + Math.sin(t * 7.3) * .07;
        for (const c of candles) c.scale.setScalar(f);
        glow.material.opacity = ctx.R.fire ? .13 + .06 * f : 0;
        if (cat) cat.tick(t,Math.min(.08,dt));
        return true;
      }
      // where the reader can't walk (x, z in metres), besides the shared furniture
      function block(x, z) {
        if (Math.hypot(x - 1.21, z + .48) < .6 || Math.hypot(x - 1.9, z - 1.96) < .6) return true;     // armchairs
        if (Math.hypot(x - 1.02, z - 1.34) < .42) return true;                                          // tea table
        if (x > 2.9 && Math.abs(z - .2) < 1.5) return true;                                           // hearth slab
        return false;
      }
      // ASK THE LIBRARIAN: an antique bookstand beside the hearth, turned toward the armchairs
      const ask = window.AskObjects && AskObjects.build('fireplace', T);
      if (ask) {
        ask.group.position.set(2.75, 0, -2.4); ask.group.rotation.y = -.75; G.add(ask.group); ask.block = .5;
        const hit = new T.Mesh(new T.BoxGeometry(.8, 1.4, .6), new T.MeshBasicMaterial({ visible: false })); hit.position.y = .7; ask.group.add(hit); ask.hit = hit;
      }
      return { group: G, flames, fireplace: hearth, tick, block, cat, ask, pick: cat ? [cat.hit] : [], onPick: (o, camPos) => cat && cat.poke(camPos) };
    }
  };
})();
