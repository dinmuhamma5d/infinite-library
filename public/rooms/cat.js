// Infinite Library — a simple low-poly cat for the reading rooms (prototype).
// window.makeCat(THREE, { spots, coat }) returns { group, tick(t, dt), poke(), hit }.
//   spots: named places the cat likes, each { x, y, z, heading, pose, floor? , route? }.
//   The cat walks between floor spots along their route points and jumps up to raised spots.
// Poses: 'sleep' (curled, breathing), 'sit' (tail sways, sometimes washes), 'walk', 'loaf'.
// Everything here is a placeholder shape: swap the meshes for a modelled cat later,
// keeping the same group names (body, head, legs, tail) and the animation keeps working.
(function () {
  'use strict';
  window.makeCat = function (T, opts = {}) {
    const coat = new T.MeshStandardMaterial({ color: opts.coat || 0xc4762f, roughness: .85 });
    const light = new T.MeshStandardMaterial({ color: opts.chest || 0xf0dcc0, roughness: .9 });
    const dark = new T.MeshStandardMaterial({ color: 0x1b1410, roughness: .4 });
    const pink = new T.MeshStandardMaterial({ color: 0xd98b8b, roughness: .7 });
    const eyeMat = new T.MeshStandardMaterial({ color: 0x9bbf3a, roughness: .2, emissive: 0x2a3a08, emissiveIntensity: .6 });
    const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };

    // ---- body parts (all sizes in metres; the cat is about 45 cm long) ----
    const root = new T.Group(); root.name = 'cat';
    const hips = new T.Group(); hips.position.set(0, .15, -.12); root.add(hips);            // pivot for sitting up
    const body = mesh(new T.SphereGeometry(.1, 18, 12), coat, hips, 0, .02, .13); body.scale.set(1, .82, 2.05);
    mesh(new T.SphereGeometry(.07, 14, 10), light, hips, 0, -.01, .25).scale.set(1, .9, 1.4); // pale chest
    const neck = new T.Group(); neck.position.set(0, .07, .3); hips.add(neck);
    const head = new T.Group(); head.position.set(0, .07, .04); neck.add(head);
    mesh(new T.SphereGeometry(.075, 18, 12), coat, head).scale.set(1.05, .92, 1);
    mesh(new T.SphereGeometry(.036, 12, 8), light, head, 0, -.025, .058).scale.set(1.2, .8, 1); // muzzle
    mesh(new T.SphereGeometry(.009, 8, 6), pink, head, 0, -.008, .09);                         // nose
    const ears = [];
    for (const s of [-1, 1]) {
      const ear = mesh(new T.ConeGeometry(.032, .07, 4), coat, head, s * .045, .07, -.005); ear.rotation.set(-.15, Math.PI / 4, s * -.32); ears.push(ear);
      const eye = mesh(new T.SphereGeometry(.013, 10, 8), eyeMat, head, s * .03, .012, .062); eye.scale.set(1, 1, .5);
      mesh(new T.SphereGeometry(.006, 6, 4), dark, eye, 0, 0, .012).scale.set(.5, 1.6, .6); // pupil
    }
    const legGeo = new T.CylinderGeometry(.018, .015, .15, 8); legGeo.translate(0, -.075, 0);
    const pawGeo = new T.SphereGeometry(.022, 8, 6);
    const legs = [];
    for (const [x, z, front] of [[-.05, .25, 1], [.05, .25, 1], [-.055, 0, 0], [.055, 0, 0]]) {
      const pivot = new T.Group(); pivot.position.set(x, 0, z); hips.add(pivot);
      mesh(legGeo, coat, pivot); const paw = mesh(pawGeo, light, pivot, 0, -.15, .008); paw.scale.set(1, .6, 1.3);
      legs.push({ pivot, front, phase: (front ? 0 : Math.PI) + (x < 0 ? 0 : Math.PI) });
    }
    const tail = []; let prev = hips;
    for (let i = 0; i < 9; i++) {
      const seg = new T.Group(); seg.position.set(0, i ? 0 : .05, i ? -.045 : -.06); prev.add(seg);
      const g = new T.CylinderGeometry(.017 - i * .0011, .019 - i * .0011, .05, 7); g.rotateX(Math.PI / 2); g.translate(0, 0, -.022);
      mesh(g, i > 6 ? light : coat, seg); tail.push(seg); prev = seg;
    }
    // invisible, generous hit box so the cat is easy to tap
    const hit = new T.Mesh(new T.BoxGeometry(.34, .34, .62), new T.MeshBasicMaterial({ visible: false })); hit.position.set(0, .16, .05); root.add(hit);

    // ---- behaviour ----
    const spots = opts.spots || { rug: { x: 0, y: 0, z: 0, heading: 0, pose: 'sleep' } };
    const names = Object.keys(spots);
    let at = opts.start || names[0];
    const S = { pose: spots[at].pose, poseK: 0, mode: 'rest', until: 6 + Math.random() * 6, path: [], seg: 0, segT: 0, jump: null, look: 0, petUntil: 0, groom: 0, t: 0 };
    const pos = new T.Vector3(spots[at].x, spots[at].y || 0, spots[at].z); let heading = spots[at].heading || 0;
    root.position.copy(pos); root.rotation.y = heading;

    // Routes list waypoints from a shared hub out to the spot: leave along a.route reversed, arrive along b.route.
    function plan(to) {
      const a = spots[at], b = spots[to], pts = [];
      if (a.y > .05) pts.push({ x: a.down[0], y: 0, z: a.down[1], jump: true });              // hop down first
      // shared leading waypoints are walked once: go back only to where the two routes part
      const ra = a.route || [], rb = b.route || []; let k = 0;
      while (k < ra.length && k < rb.length && ra[k][0] === rb[k][0] && ra[k][1] === rb[k][1]) k++;
      for (const p of ra.slice(Math.max(0, k - 1)).reverse()) pts.push({ x: p[0], y: 0, z: p[1] });
      for (const p of rb.slice(k)) pts.push({ x: p[0], y: 0, z: p[1] });
      if (b.y > .05) { pts.push({ x: b.up[0], y: 0, z: b.up[1] }); pts.push({ x: b.x, y: b.y, z: b.z, jump: true }); }
      else pts.push({ x: b.x, y: 0, z: b.z });
      S.path = pts.filter((p, i) => !i || p.jump || Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) > .05);
      S.seg = 0; S.segT = 0; S.target = to; S.mode = 'walk'; S.pose = 'walk'; S.from = null;
    }
    const ease = k => k * k * (3 - 2 * k);
    const turnTo = (h, k) => { let d = h - heading; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; heading += d * k; };

    function tick(t, dt) {
      S.t = t; let changed = false;
      if (S.mode === 'rest' && t > S.until && t > S.petUntil) {               // pick somewhere new
        const choices = names.filter(n => n !== at); plan(choices[Math.floor(Math.random() * choices.length)]);
      }
      if (S.mode === 'walk') {
        changed = true;
        const p = S.path[S.seg], from = S.from || (S.from = pos.clone());
        const d = Math.hypot(p.x - from.x, p.z - from.z) + Math.abs(p.y - from.y);
        const dur = p.jump ? .65 : Math.max(.25, d / .7); // walking speed 0.7 m/s
        S.segT += dt / dur; const k = Math.min(1, S.segT);
        if (p.jump) {                                                          // parabolic hop
          const e = ease(k); pos.set(from.x + (p.x - from.x) * e, from.y + (p.y - from.y) * e + Math.sin(k * Math.PI) * .35, from.z + (p.z - from.z) * e);
        } else pos.set(from.x + (p.x - from.x) * k, p.y, from.z + (p.z - from.z) * k);
        if (d > .01) turnTo(Math.atan2(p.x - from.x, p.z - from.z), Math.min(1, dt * 8));
        if (k >= 1) {
          S.seg++; S.segT = 0; S.from = null;
          if (S.seg >= S.path.length) {                                       // arrived
            at = S.target; const sp = spots[at]; S.mode = 'rest'; S.pose = sp.pose; S.until = t + 10 + Math.random() * 14; S.settle = sp.heading;
          }
        }
      }
      if (S.mode === 'rest' && S.settle != null) { turnTo(S.settle, Math.min(1, dt * 3)); if (Math.abs(S.settle - heading) < .01) S.settle = null; changed = true; }
      root.position.copy(pos); root.rotation.y = heading;

      // pose blend: sit (0..1) and sleep (0..1)
      const petting = t < S.petUntil, wantSit = S.pose === 'sit' || petting ? 1 : 0, wantSleep = petting ? 0 : S.pose === 'sleep' ? 1 : S.pose === 'loaf' ? .7 : 0;
      S.sit = (S.sit ?? wantSit) + (wantSit - (S.sit ?? wantSit)) * Math.min(1, dt * 3);
      S.sleep = (S.sleep ?? wantSleep) + (wantSleep - (S.sleep ?? wantSleep)) * Math.min(1, dt * 2);
      const walking = S.mode === 'walk' && !(S.path[S.seg] || {}).jump;
      hips.rotation.x = -.62 * S.sit; hips.position.y = .15 - .04 * S.sit - .085 * S.sleep;
      body.scale.y = .82 * (1 + Math.sin(t * (S.sleep > .5 ? 2.2 : 3.4)) * (S.sleep > .5 ? .05 : .02)); // breathing
      for (const L of legs) {
        const swing = walking ? Math.sin(t * 11 + L.phase) * .55 : 0;
        L.pivot.rotation.x = swing + (L.front ? .62 * S.sit : -1.35 * S.sit) - (L.front ? 1.4 : -1.4) * S.sleep;
        L.pivot.scale.y = 1 - .45 * S.sleep;
      }
      if (walking) hips.position.y += Math.abs(Math.sin(t * 11)) * .008;
      // head: look around, groom, tuck in while asleep, look at the reader when petted
      if (S.mode === 'rest' && S.pose === 'sit' && !petting && Math.random() < dt * .12) S.groom = t + 2.2;
      const grooming = t < S.groom;
      const lookY = petting ? S.look : Math.sin(t * .4) * .35 * (1 - S.sleep);
      neck.rotation.x = .62 * S.sit + (grooming ? .9 + Math.sin(t * 9) * .12 : 0) + .55 * S.sleep;
      neck.rotation.y = lookY + (grooming ? .5 : 0) + .9 * S.sleep;
      neck.position.y = .07 - .05 * S.sleep;
      ears.forEach((e, i) => { e.rotation.z = (i ? -.32 : .32) * -1 + (Math.sin(t * 7 + i) > .985 ? .3 : 0); });
      // tail: lazy sway, curled around the body while asleep, upright while walking
      tail.forEach((s, i) => {
        s.rotation.y = Math.sin(t * (petting ? 5 : 1.6) - i * .5) * (.18 + .06 * i) * (1 - S.sleep) + .32 * S.sleep;
        s.rotation.x = (walking ? -.32 : .14) * (i < 3 ? 1 : .4) + .25 * S.sit * (i === 0);
      });
      return changed || S.sleep < .99 || true;                               // always gently animated
    }

    // tapping the cat: it stops, looks at the camera and purrs
    function poke(camPos) {
      S.petUntil = S.t + 4; S.groom = 0;
      if (S.mode === 'walk') { /* finish the walk, then react */ }
      else S.until = Math.max(S.until, S.t + 6);
      if (camPos) { const local = root.worldToLocal(camPos.clone()); S.look = Math.max(-1.1, Math.min(1.1, Math.atan2(local.x, local.z))); }
      purr();
    }
    let ctx = null;
    function purr() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        ctx = ctx || new AC(); const c = ctx, now = c.currentTime, len = 2.4;
        const buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) { const tt = i / c.sampleRate; d[i] = (Math.random() * 2 - 1) * (.55 + .45 * Math.sin(tt * 2 * Math.PI * 25)) * (.6 + .4 * Math.sin(tt * 2 * Math.PI * .9)); }
        const src = c.createBufferSource(); src.buffer = buf;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
        const g = c.createGain(); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(.22, now + .25); g.gain.setValueAtTime(.22, now + len - .5); g.gain.linearRampToValueAtTime(0, now + len);
        src.connect(lp); lp.connect(g); g.connect(c.destination); src.start(now);
      } catch (_) {}
    }
    return { group: root, tick, poke, hit, get state() { return { at, mode: S.mode, pose: S.pose, petting: S.t < S.petUntil, pos: pos.clone() }; }, goTo: n => spots[n] && plan(n) };
  };
})();
