// Infinite Library — Immersive Reading Room: a 3D study with a window onto ten landscapes under ten kinds of weather.
// Two scenes share one camera: the world outside is drawn first, then the room, whose window is a real opening.
(function () {
  'use strict';
  const T = window.THREE;
  if (!T) return;

  // ---------- utilities ----------
  let seed = 3;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rnd();
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const C = h => new T.Color(h);
  function tex(w, h, draw, rep, srgb = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
  }
  function grain(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,240,220'},${rr(0, a)})`; g.fillRect(rnd() * w, rnd() * h, rr(1, 3), rr(1, 3)); } }
  const GLSL_NOISE = () => `
    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float hash3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
    float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<${R.q==='low'?3:5};i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }`;

  // ---------- weather presets ----------
  // oc = overcast, cloud = coverage, fog = outdoor fog density, precip = particle type, glass = rain on the window
  const WEATHER = {
    sunny:   { name: 'Sunny',        oc: 0,   cloud: .22, dark: .05, fog: .0016, precip: null,     rate: 0,   wind: .25, glass: 0,  frost: 0,  sound: { wind: .25, forest: .4 }, foliage: 'summer' },
    rainy:   { name: 'Rainy',        oc: .82, cloud: .92, dark: .55, fog: .011,  precip: 'rain',   rate: 1,   wind: .35, glass: 1,  frost: 0,  sound: { rain: .85, wind: .2 }, foliage: 'summer' },
    snowy:   { name: 'Snowy',        oc: .62, cloud: .85, dark: .15, fog: .013,  precip: 'snow',   rate: 1,   wind: .3,  glass: 0,  frost: .8, snow: 1, sound: { storm: .35, wind: .2 }, foliage: 'winter' },
    storm:   { name: 'Thunderstorm', oc: 1,   cloud: 1,   dark: .9,  fog: .009,  precip: 'rain',   rate: 1.5, wind: 1,   glass: 1.3, frost: 0, lightning: true, sound: { rain: 1, wind: .6, thunder: 1 }, foliage: 'summer' },
    foggy:   { name: 'Foggy',        oc: .55, cloud: .5,  dark: .1,  fog: .055,  precip: null,     rate: 0,   wind: .05, glass: .15, frost: 0, sound: { wind: .15 }, foliage: 'summer' },
    sunset:  { name: 'Sunset',       oc: 0,   cloud: .38, dark: .05, fog: .003,  precip: null,     rate: 0,   wind: .2,  glass: 0,  frost: 0,  time: 17.72, sunAz: -.55, sound: { wind: .2, forest: .2 }, foliage: 'summer' },
    night:   { name: 'Starry Night', oc: 0,   cloud: .05, dark: .1,  fog: .0018, precip: null,     rate: 0,   wind: .08, glass: 0,  frost: 0,  time: 23.4, stars: 1, sound: { insects: .55, wind: .1 }, foliage: 'summer' },
    spring:  { name: 'Spring',       oc: .08, cloud: .3,  dark: .05, fog: .0025, precip: 'petals', rate: .7,  wind: .45, glass: 0,  frost: 0,  sound: { forest: .7, wind: .2 }, foliage: 'spring' },
    autumn:  { name: 'Autumn',       oc: .28, cloud: .45, dark: .2,  fog: .006,  precip: 'leaves', rate: .8,  wind: .7,  glass: 0,  frost: 0,  sound: { wind: .45, forest: .2 }, foliage: 'autumn' },
    breeze:  { name: 'Ocean Breeze', oc: .04, cloud: .35, dark: .04, fog: .0028, precip: null,     rate: 0,   wind: 1.4, glass: 0,  frost: 0,  birds: true, sound: { wind: .45, waves: .6 }, foliage: 'summer' }
  };
  const FOLIAGE = { summer: [0x3d6b2e, 0x557d36], spring: [0x6aa84f, 0xf2b8cf], autumn: [0xc8642a, 0xe0a030], winter: [0x6f7a6c, 0xdfe6ea] };

  // ---------- shared state ----------
  const R = {
    photo: true, kind: 'study', kinds: {}, kindDef: null, fireBoost: 1, on: false, q: 'high', mode: 'sitting', layout: 'eye', weatherId: 'sunny', sceneryId: 'mountains', time: 14, userTime: 14, intensity: 1, light: 1, lamp: true, fire: true,
    cur: null, tgt: null, sceneries: {}, foliageMats: [], snowMats: [], ridges: [], animated: [], t0: performance.now(), flash: 0, nextBolt: 4, cb: {}, camT: null
  };

  // ---------- materials for the sky and water ----------
  function skyMaterial() {
    return new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false,
      uniforms: { uTop: { value: C(0x2f6fbf) }, uHor: { value: C(0xa9cfe8) }, uGround: { value: C(0x55604a) }, uSunDir: { value: new T.Vector3(0, .5, -1).normalize() }, uSunCol: { value: C(0xfff2dd) }, uSunAmt: { value: 1 }, uMoonDir: { value: new T.Vector3(.3, .5, -1).normalize() }, uMoonAmt: { value: 0 }, uCloud: { value: .3 }, uCloudCol: { value: C(0xffffff) }, uCloudDark: { value: C(0x8a929c) }, uStars: { value: 0 }, uTime: { value: 0 }, uFlash: { value: 0 }, uWind: { value: .3 }, uSpace: { value: 0 } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: GLSL_NOISE() + `
        uniform vec3 uTop,uHor,uGround,uSunDir,uSunCol,uMoonDir,uCloudCol,uCloudDark; uniform float uSunAmt,uMoonAmt,uCloud,uStars,uTime,uFlash,uWind,uSpace; varying vec3 vDir;
        void main(){ vec3 d=normalize(vDir); float h=d.y;
          vec3 col=mix(uHor,uTop,pow(clamp(h,0.,1.),.55));
          col=mix(col,uGround,smoothstep(0.,-.12,h));
          float sd=max(dot(d,uSunDir),0.);
          col+=uSunCol*(pow(sd,900.)*8.+pow(sd,14.)*.45+pow(sd,3.)*.12)*uSunAmt;
          vec3 sp=d*160.; vec3 si=floor(sp); vec3 sf=fract(sp)-.5; float r=hash3(si);
          float star=step(.982,r)*smoothstep(.16,0.,length(sf))*(.55+.45*sin(uTime*1.7+r*80.));
          col+=vec3(.9,.93,1.)*star*uStars*smoothstep(-.02,.15,h)*(1.+uSpace);
          float md=dot(d,uMoonDir); col+=vec3(.95,.95,.9)*smoothstep(.99935,.9996,md)*uMoonAmt+vec3(.35,.42,.6)*pow(max(md,0.),40.)*.35*uMoonAmt;
          if(uSpace>.5){ float neb=fbm(d.xy*2.5+d.z)*fbm(d.yz*3.1+4.); col+=vec3(.35,.12,.45)*pow(neb,2.)*1.6+vec3(.05,.15,.3)*pow(fbm(d.xz*4.),3.)*1.4; }
          if(h>0.&&uCloud>0.){ vec2 uv=d.xz/(h+.14)*.9+vec2(uTime*.012*uWind,uTime*.004*uWind);
            float n=fbm(uv*1.4); float n2=fbm(uv*3.1+7.);
            float cov=smoothstep(1.-uCloud*.95,1.-uCloud*.95+.28,n*.8+n2*.3);
            vec3 cc=mix(uCloudCol,uCloudDark,clamp(n2*1.3-.2,0.,1.));
            cc+=uSunCol*pow(sd,5.)*.45*uSunAmt*(1.-n2);
            col=mix(col,cc,cov*smoothstep(0.,.1,h)); }
          col+=vec3(.8,.85,1.)*uFlash*(.35+.65*clamp(h,0.,1.));
          gl_FragColor=vec4(col,1.); }`
    });
  }
  function waterMaterial(deep, calm) {
    return new T.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uDeep: { value: C(deep) }, uSky: { value: C(0x9fc4dd) }, uSunDir: { value: new T.Vector3(0, .5, -1) }, uSunCol: { value: C(0xffffff) }, uSunAmt: { value: 1 }, uFogCol: { value: C(0xaabbcc) }, uFogDen: { value: .002 }, uCalm: { value: calm }, uWind: { value: .3 } },
      vertexShader: GLSL_NOISE() + `uniform float uTime,uCalm,uWind; varying vec3 vW; varying float vDist;
        void main(){ vec3 p=position; vec4 w=modelMatrix*vec4(p,1.); float a=(1.-uCalm)*(.15+uWind*.25);
          w.y+=sin(w.x*.08+uTime*.9)*a+sin(w.z*.13+uTime*1.3)*a*.6+(noise(w.xz*.05+uTime*.1)-.5)*a;
          vW=w.xyz; vec4 mv=viewMatrix*w; vDist=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: GLSL_NOISE() + `uniform float uTime,uSunAmt,uFogDen,uCalm,uWind; uniform vec3 uDeep,uSky,uSunDir,uSunCol,uFogCol; varying vec3 vW; varying float vDist;
        void main(){ vec2 q=vW.xz*.15; float s=(1.-uCalm*.7)*(.6+uWind*.6);
          float e=.4; float n0=fbm(q+uTime*.05*s), nx=fbm(q+vec2(e,0.)+uTime*.05*s), nz=fbm(q+vec2(0.,e)+uTime*.05*s);
          vec3 nrm=normalize(vec3((n0-nx)*2.2*s,1.,(n0-nz)*2.2*s));
          vec3 v=normalize(cameraPosition-vW); float fr=pow(1.-max(dot(nrm,v),0.),3.);
          vec3 col=mix(uDeep,uSky,.25+.75*fr);
          vec3 rf=reflect(-v,nrm); col+=uSunCol*pow(max(dot(rf,uSunDir),0.),180.)*3.*uSunAmt+uSunCol*pow(max(dot(rf,uSunDir),0.),18.)*.25*uSunAmt;
          float fog=1.-exp(-uFogDen*uFogDen*vDist*vDist); col=mix(col,uFogCol,fog);
          gl_FragColor=vec4(col,1.); }`
    });
  }

  // ---------- builders: helpers for the outside world ----------
  function mergeBoxes(list, uvScale) { // list of {w,h,d,x,y,z,ry}
    const pos = [], nor = [], uv = [], idx = []; let off = 0; const m = new T.Matrix4(), nm = new T.Matrix3();
    for (const b of list) {
      const g = new T.BoxGeometry(b.w, b.h, b.d);
      const u = g.attributes.uv, p0 = g.attributes.position;
      for (let i = 0; i < u.count; i++) { const face = Math.floor(i / 4); const sx = face < 2 ? b.d : b.w; u.setXY(i, u.getX(i) * sx / uvScale, u.getY(i) * (face === 2 || face === 3 ? b.d : b.h) / uvScale); }
      m.makeRotationY(b.ry || 0).setPosition(b.x, b.y, b.z); g.applyMatrix4(m);
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...u.array);
      for (const i of g.index.array) idx.push(i + off); off += p0.count;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  }
  // a mountain ridge seen from the window: a vertical strip whose top edge follows a noise profile
  function ridge(group, { z, width = 900, x = 0, base = -10, height, rough = 1, seg = 160, rock, snowLine = 1e9, snowCol = 0xeef2f6, sharp = 1.3, phase = 0 }) {
    const g = new T.PlaneGeometry(width, 1, seg, 10); const p = g.attributes.position;
    const prof = xx => { let v = 0, a = 1, f = .004 * rough; for (let o = 0; o < 5; o++) { v += a * Math.abs(Math.sin(xx * f + phase * (o + 1) + o * 1.7) * Math.cos(xx * f * .7 + o)); a *= .5; f *= 2.1; } return Math.pow(v / 1.6, sharp); };
    const tops = [];
    for (let i = 0; i < p.count; i++) { const xx = p.getX(i) + x, v = p.getY(i) + .5, top = base + height * prof(xx); const y = (base - 60) + (top - base + 60) * Math.pow(v, .8); p.setY(i, y); p.setZ(i, (1 - v) * rough * 6 * Math.sin(xx * .05)); }
    g.computeVertexNormals();
    const mat = new T.MeshLambertMaterial({ vertexColors: true, fog: true });
    const mesh = new T.Mesh(g, mat); mesh.position.set(x, 0, z); group.add(mesh);
    const r = { mesh, rock: C(rock), snowCol: C(snowCol), baseLine: snowLine, base, height };
    paintRidge(r, 0); R.ridges.push(r); return mesh;
  }
  function paintRidge(r, snowCover) {
    const p = r.mesh.geometry.attributes.position, col = new Float32Array(p.count * 3);
    const line = lerp(r.baseLine, r.base + r.height * .15, snowCover);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i); const c = r.rock.clone();
      c.multiplyScalar(.62 + .38 * smooth(r.base - 60, r.base + r.height * .6, y));
      if (y > line) c.lerp(r.snowCol, smooth(line, line + r.height * .1, y));
      col.set([c.r, c.g, c.b], i * 3);
    }
    r.mesh.geometry.setAttribute('color', new T.BufferAttribute(col, 3));
  }
  function ground(group, color, y = -3, size = 1600) {
    const m = new T.MeshLambertMaterial({ color }); const g = new T.Mesh(new T.PlaneGeometry(size, size), m); g.rotation.x = -Math.PI / 2; g.position.set(0, y, -size / 2 + 20); group.add(g); R.snowMats.push({ mat: m, base: C(color), snow: C(0xe9eef2), max: .95 }); return g;
  }
  function foliageMat(kind) { const m = new T.MeshLambertMaterial({ color: FOLIAGE.summer[kind] }); R.foliageMats.push({ mat: m, kind }); return m; }
  const PINE_GEO = new T.ConeGeometry(1, 1, 7), TRUNK_GEO = new T.CylinderGeometry(.12, .16, 1, 6), CROWN_GEO = new T.IcosahedronGeometry(1, 1);
  function pines(group, pts, mat) {
    const trunk = new T.MeshLambertMaterial({ color: 0x3b2a1e });
    const n = pts.length, cone = new T.InstancedMesh(PINE_GEO, mat, n * 2), tr = new T.InstancedMesh(TRUNK_GEO, trunk, n), m = new T.Matrix4();
    pts.forEach(([x, y, z, s], i) => {
      m.compose(new T.Vector3(x, y + s * 1.5, z), new T.Quaternion(), new T.Vector3(s * .9, s * 2.6, s * .9)); cone.setMatrixAt(i * 2, m);
      m.compose(new T.Vector3(x, y + s * 2.7, z), new T.Quaternion(), new T.Vector3(s * .62, s * 1.8, s * .62)); cone.setMatrixAt(i * 2 + 1, m);
      m.compose(new T.Vector3(x, y + s * .4, z), new T.Quaternion(), new T.Vector3(s, s * .8, s)); tr.setMatrixAt(i, m);
    });
    group.add(cone, tr); return cone;
  }
  function trees(group, pts, mat) {
    const trunk = new T.MeshLambertMaterial({ color: 0x4a3626 });
    const n = pts.length, cr = new T.InstancedMesh(CROWN_GEO, mat, n * 3), tr = new T.InstancedMesh(TRUNK_GEO, trunk, n), m = new T.Matrix4(), q = new T.Quaternion();
    pts.forEach(([x, y, z, s], i) => {
      for (let k = 0; k < 3; k++) { m.compose(new T.Vector3(x + (k - 1) * s * .55, y + s * (2.1 + (k % 2) * .5), z + ((k * 7) % 3 - 1) * s * .3), q, new T.Vector3(s * 1.05, s * .9, s * 1.05)); cr.setMatrixAt(i * 3 + k, m); }
      m.compose(new T.Vector3(x, y + s * .9, z), q, new T.Vector3(s * 1.3, s * 1.8, s * 1.3)); tr.setMatrixAt(i, m);
    });
    group.add(cr, tr);
  }
  const scatter = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  function box(group, w, h, d, x, y, z, color, ry = 0, mat) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat || new T.MeshLambertMaterial({ color })); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); return m; }
  function roof(group, w, h, d, x, y, z, color, ry = 0) { const g = new T.CylinderGeometry(.01, 1, 1, 4, 1); g.rotateY(Math.PI / 4); const m = new T.Mesh(g, new T.MeshLambertMaterial({ color })); m.scale.set(w * .72, h, d * .72); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); R.snowMats.push({ mat: m.material, base: C(color), snow: C(0xf2f5f7), max: .85 }); return m; }
  function gable(group, w, h, d, x, y, z, color, ry = 0) {
    const s = new T.Shape(); s.moveTo(-w / 2 - .3, 0); s.lineTo(0, h); s.lineTo(w / 2 + .3, 0); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: d + .4, bevelEnabled: false }); g.translate(0, 0, -(d + .4) / 2);
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ color })); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); R.snowMats.push({ mat: m.material, base: C(color), snow: C(0xf2f5f7), max: .85 }); return m;
  }
  function windowsTexture(lit) {
    return tex(128, 128, (g, w, h) => {
      g.fillStyle = lit ? '#000' : '#4a5260'; g.fillRect(0, 0, w, h);
      for (let y = 6; y < h; y += 16) for (let x = 6; x < w; x += 16) {
        if (lit) { g.fillStyle = rnd() < .45 ? `hsl(${rr(35, 50)},${rr(60, 90)}%,${rr(55, 75)}%)` : '#000'; }
        else g.fillStyle = `hsl(210,${rr(10, 25)}%,${rr(22, 40)}%)`;
        g.fillRect(x, y, 8, 10);
      }
    }, [1, 1]);
  }

  // ---------- the ten window sceneries ----------
  const SCENERY = {
    mountains: { name: 'Mountain Panorama', build(G) {
      ground(G, 0x5f7a3c); ridge(G, { z: -520, height: 260, base: 20, rock: 0x6f7b8c, snowLine: 210, rough: .8, phase: 1 });
      ridge(G, { z: -330, height: 160, base: -5, rock: 0x5a6650, snowLine: 150, rough: 1.2, phase: 2 }); ridge(G, { z: -160, height: 55, base: -6, rock: 0x4c6a34, rough: 1.8, sharp: 1, phase: 3 });
      pines(G, scatter(70, () => [rr(-120, 120), -3, rr(-150, -40), rr(1.8, 3.6)]), foliageMat(0));
      trees(G, scatter(18, () => [rr(-60, 60), -3, rr(-60, -18), rr(1.4, 2.4)]), foliageMat(1));
    } },
    ocean: { name: 'Ocean View', water: true, build(G) {
      const w = new T.Mesh(new T.PlaneGeometry(3000, 3000, 160, 160), waterMaterial(0x0b3a52, 0)); w.rotation.x = -Math.PI / 2; w.position.set(0, -4, -1500); G.add(w); R.water.push(w);
      const sand = new T.Mesh(new T.PlaneGeometry(400, 40), new T.MeshLambertMaterial({ color: 0xd9c39a })); sand.rotation.x = -Math.PI / 2; sand.position.set(0, -3.6, -18); G.add(sand); R.snowMats.push({ mat: sand.material, base: C(0xd9c39a), snow: C(0xeef1f3), max: .7 });
      ridge(G, { z: -900, x: 0, width: 500, height: 40, base: -6, rock: 0x4b5d63, rough: 2, phase: 4 }).position.x = -520;
      for (let i = 0; i < 9; i++) { const r = new T.Mesh(new T.DodecahedronGeometry(rr(1.5, 4), 0), new T.MeshLambertMaterial({ color: 0x5b5650 })); r.position.set(rr(-40, 40), -4, rr(-40, -24)); r.rotation.set(rnd(), rnd(), rnd()); G.add(r); }
      const cliff = ridge(G, { z: -70, x: 0, width: 120, height: 26, base: -5, rock: 0x6b6152, rough: 3, phase: 6 }); cliff.position.x = 95;
      const lh = new T.Group(); lh.position.set(62, 14, -70); G.add(lh);
      for (let k = 0; k < 4; k++) { const c = new T.Mesh(new T.CylinderGeometry(1.4 - k * .1, 1.5 - k * .1, 3, 16), new T.MeshLambertMaterial({ color: k % 2 ? 0xb03a2e : 0xf2efe8 })); c.position.y = k * 3; lh.add(c); }
      const lamp = new T.Mesh(new T.SphereGeometry(.9, 12, 10), new T.MeshBasicMaterial({ color: 0xfff2c0 })); lamp.position.y = 12.6; lh.add(lamp);
      const beam = new T.Mesh(new T.ConeGeometry(6, 90, 16, 1, true), new T.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: .08, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); beam.geometry.translate(0, -45, 0); beam.rotation.z = Math.PI / 2; const piv = new T.Group(); piv.position.y = 12.6; piv.add(beam); lh.add(piv);
      R.animated.push((t, env) => { piv.rotation.y = t * .5; beam.visible = env.night > .25; beam.material.opacity = .1 * env.night; lamp.material.color.setScalar(.5 + env.night * .8); });
    } },
    japanese: { name: 'Japanese Garden', water: true, build(G) {
      ground(G, 0x4f6b35); ridge(G, { z: -420, height: 120, base: 0, rock: 0x4a5a48, rough: .9, sharp: 1, phase: 7 }); ridge(G, { z: -200, height: 45, base: -4, rock: 0x3e5a32, rough: 1.4, phase: 8 });
      const pond = new T.Mesh(new T.CircleGeometry(22, 48), waterMaterial(0x24423a, .85)); pond.rotation.x = -Math.PI / 2; pond.scale.set(1.4, 1, 1); pond.position.set(6, -2.95, -42); G.add(pond); R.water.push(pond);
      const red = new T.MeshLambertMaterial({ color: 0xb8322a });
      const br = new T.Mesh(new T.TorusGeometry(7, .45, 8, 24, Math.PI), red); br.position.set(4, -3, -40); G.add(br);
      const deck = new T.Mesh(new T.TorusGeometry(7, .9, 3, 24, Math.PI), new T.MeshLambertMaterial({ color: 0x6b4a30 })); deck.scale.set(1, 1, 1.6); deck.position.set(4, -2.6, -40); G.add(deck);
      const torii = new T.Group(); torii.position.set(-26, -3, -70); G.add(torii);
      for (const s of [-1, 1]) { const c = new T.Mesh(new T.CylinderGeometry(.5, .6, 11, 10), red); c.position.set(s * 5, 5.5, 0); torii.add(c); }
      box(torii, 14, .9, 1, 0, 10.8, 0, 0, 0, red); box(torii, 12, .6, .7, 0, 8.8, 0, 0, 0, red); box(torii, 16, .6, 1.4, 0, 11.6, 0, 0x2a1a14);
      const pg = new T.Group(); pg.position.set(38, -3, -110); G.add(pg);
      for (let k = 0; k < 5; k++) { const s = 9 - k * 1.3; box(pg, s * .7, 3, s * .7, 0, k * 4 + 1.5, 0, 0x8a3b2a); const rf = roof(pg, s * 1.5, 1.6, s * 1.5, 0, k * 4 + 3.6, 0, 0x2d3236); rf.scale.y = .9; }
      const sp = new T.Mesh(new T.CylinderGeometry(.15, .3, 6, 6), new T.MeshLambertMaterial({ color: 0x8a6a2a })); sp.position.y = 23; pg.add(sp);
      for (let i = 0; i < 4; i++) { const l = new T.Group(); l.position.set(rr(-16, 22), -3, rr(-30, -55)); G.add(l); box(l, 1.2, .4, 1.2, 0, .2, 0, 0x8a8a82); box(l, .5, 1.6, .5, 0, 1.2, 0, 0x8a8a82); box(l, 1.4, 1, 1.4, 0, 2.4, 0, 0x9a978e); const cap = roof(l, 2.4, .8, 2.4, 0, 3.3, 0, 0x7a7870); cap.scale.y = .6; }
      trees(G, scatter(9, () => [rr(-45, 45), -3, rr(-65, -28), rr(2.2, 3.2)]), foliageMat(1));
      trees(G, scatter(8, () => [rr(-60, 60), -3, rr(-90, -60), rr(2, 3)]), foliageMat(0));
      const bamboo = new T.InstancedMesh(new T.CylinderGeometry(.18, .2, 1, 6), foliageMat(0), 70), m = new T.Matrix4();
      for (let i = 0; i < 70; i++) { const h = rr(9, 16); m.compose(new T.Vector3(rr(-70, -40), -3 + h / 2, rr(-50, -25)), new T.Quaternion().setFromEuler(new T.Euler(rr(-.05, .05), 0, rr(-.06, .06))), new T.Vector3(1, h, 1)); bamboo.setMatrixAt(i, m); }
      G.add(bamboo);
    } },
    cabin: { name: 'Forest Cabin', build(G) {
      ground(G, 0x3f5530); ridge(G, { z: -380, height: 140, base: 5, rock: 0x4d5a56, snowLine: 120, rough: .9, phase: 9 });
      const pm = foliageMat(0);
      pines(G, scatter(320, () => { let x = rr(-180, 180), z = rr(-240, -30); if (z > -70 && Math.abs(x - 8) < 26) x += 40 * Math.sign(x - 8 || 1); return [x, -3, z, rr(2.2, 4.6) * (z > -60 ? .8 : 1)]; }), pm);
      const cab = new T.Group(); cab.position.set(8, -3, -46); cab.rotation.y = -.5; G.add(cab);
      const logs = new T.MeshLambertMaterial({ map: tex(64, 64, (g, w, h) => { for (let y = 0; y < h; y += 8) { g.fillStyle = `hsl(25,${rr(30, 40)}%,${rr(22, 32)}%)`; g.fillRect(0, y, w, 7); g.fillStyle = '#1a120a'; g.fillRect(0, y + 7, w, 1); } }, [3, 2]) });
      box(cab, 10, 5, 7, 0, 2.5, 0, 0, 0, logs); gable(cab, 10, 3.4, 7, 0, 5, 0, 0x3a2a22, Math.PI / 2);
      const win = new T.Mesh(new T.PlaneGeometry(1.6, 1.3), new T.MeshBasicMaterial({ color: 0xffc070 })); win.position.set(0, 2.6, 3.52); cab.add(win);
      box(cab, 1, 4, 1, 3, 6.5, -1, 0x6a5a50);
      const smoke = new T.Group(); smoke.position.set(3, 8.6, -1); cab.add(smoke);
      const sm = scatter(10, () => new T.Mesh(new T.SphereGeometry(.7, 8, 6), new T.MeshLambertMaterial({ color: 0xbfc4c8, transparent: true, opacity: .4, depthWrite: false })));
      sm.forEach(s => smoke.add(s));
      R.animated.push((t, env) => { win.material.color.setRGB(1, .75, .42).multiplyScalar(.45 + env.night * .9); sm.forEach((s, i) => { const k = (t * .12 + i / 10) % 1; s.position.set(k * 5 * (.4 + env.wind), k * 9, 0); s.scale.setScalar(.6 + k * 2.4); s.material.opacity = .35 * (1 - k); }); });
    } },
    city: { name: 'Modern City', build(G) {
      ground(G, 0x3a3d42);
      const dark = windowsTexture(false), lit = windowsTexture(true);
      const mat = new T.MeshLambertMaterial({ map: dark, emissive: 0xffffff, emissiveMap: lit, emissiveIntensity: 0 });
      const list = [];
      for (let i = 0; i < 150; i++) { const z = rr(-130, -520), far = (-z) / 520; let x = rr(-300, 300) * (.35 + far); if (z > -200 && Math.abs(x) < 30) x += 60 * Math.sign(x || 1); list.push({ w: rr(14, 28), h: rr(18, 60) + far * rr(30, 140), d: rr(12, 24), x, z, y: 0, ry: rr(-.08, .08) }); }
      list.forEach(b => b.y = b.h / 2 - 3);
      G.add(new T.Mesh(mergeBoxes(list, 18), mat));
      const road = new T.Mesh(new T.PlaneGeometry(40, 600), new T.MeshLambertMaterial({ color: 0x2a2c30 })); road.rotation.x = -Math.PI / 2; road.position.set(0, -2.95, -300); G.add(road);
      const lamps = new T.InstancedMesh(new T.SphereGeometry(.5, 8, 6), new T.MeshBasicMaterial({ color: 0xffd9a0 }), 30), lm = new T.Matrix4(); for (let i = 0; i < 30; i++) { lm.makeTranslation((i % 2 ? 1 : -1) * 22, 5, -40 - Math.floor(i / 2) * 22); lamps.setMatrixAt(i, lm); } G.add(lamps);
      R.animated.push((t, env) => { lamps.material.color.setScalar(.3 + env.night * 1.2); });
      const spire = new T.Mesh(new T.CylinderGeometry(.4, 3, 40, 8), new T.MeshLambertMaterial({ color: 0x8a96a3 })); spire.position.set(30, 150, -300); G.add(spire);
      const tower = box(G, 26, 170, 26, 30, 82, -300, 0, 0, mat); tower.visible = true;
      const beacon = new T.Mesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: 0xff3030 })); beacon.position.set(30, 171, -300); G.add(beacon);
      R.animated.push((t, env) => { mat.emissiveIntensity = env.night * 1.4 + .05; beacon.visible = Math.sin(t * 3) > 0; });
      ridge(G, { z: -700, height: 70, base: -2, rock: 0x5a6470, rough: .7, sharp: 1, phase: 10 });
    } },
    town: { name: 'European Town', build(G) {
      ground(G, 0x5c6b3d); ridge(G, { z: -460, height: 120, base: 0, rock: 0x50663f, rough: .9, sharp: 1, phase: 11 }); ridge(G, { z: -240, height: 50, base: -3, rock: 0x587044, rough: 1.3, sharp: 1, phase: 12 });
      const walls = [0xe8dcc2, 0xd9b98f, 0xe2c7a5, 0xc9d0c2, 0xe6d5b8, 0xd8a989, 0xe9e2d0], roofs = [0xa4432c, 0x8f3b28, 0xb25534, 0x6b4a3a];
      for (let i = 0; i < 46; i++) {
        const x = rr(-110, 110), z = rr(-40, -150), w = rr(6, 11), h = rr(7, 14), d = rr(6, 9), ry = rr(-.2, .2) + (rnd() < .5 ? 0 : Math.PI / 2);
        box(G, w, h, d, x, h / 2 - 3, z, walls[i % walls.length], ry); gable(G, w, rr(3, 5), d, x, h - 3, z, roofs[i % roofs.length], ry + Math.PI / 2 * (rnd() < .5 ? 0 : 1) * 0);
        const win = new T.Mesh(new T.PlaneGeometry(1, 1.4), new T.MeshBasicMaterial({ color: 0x223040 })); win.position.set(x, h * .55 - 3, z + d / 2 + .05); G.add(win); R.townWins.push(win);
      }
      const ch = new T.Group(); ch.position.set(-12, -3, -95); G.add(ch);
      box(ch, 14, 16, 30, 0, 8, 0, 0xd6ccb8); gable(ch, 14, 8, 30, 0, 16, 0, 0x6e4a3a, Math.PI / 2 * 0);
      box(ch, 7, 34, 7, 0, 17, 18, 0xd2c6b0); const sp = new T.Mesh(new T.ConeGeometry(4.6, 18, 8), new T.MeshLambertMaterial({ color: 0x3f6b5a })); sp.position.set(0, 43, 18); ch.add(sp);
      const clock = new T.Mesh(new T.CircleGeometry(2, 24), new T.MeshLambertMaterial({ color: 0xf2ead6 })); clock.position.set(0, 28, 21.55); ch.add(clock);
      trees(G, scatter(24, () => [rr(-120, 120), -3, rr(-30, -160), rr(2, 3.4)]), foliageMat(0));
      R.animated.push((t, env) => { for (const w of R.townWins) w.material.color.setRGB(.13 + env.night * .9, .19 + env.night * .62, .25 + env.night * .2); });
    } },
    snowpeaks: { name: 'Snowy Mountains', alwaysSnow: true, build(G) {
      const g = ground(G, 0xe4eaee); R.snowMats.pop();
      ridge(G, { z: -460, height: 330, base: 0, rock: 0x5d6673, snowLine: 120, rough: 1.1, sharp: 1.6, phase: 13 });
      ridge(G, { z: -260, height: 190, base: -4, rock: 0x6b737e, snowLine: 70, rough: 1.4, sharp: 1.5, phase: 14 });
      ridge(G, { z: -120, height: 40, base: -4, rock: 0xcfd8de, snowLine: -10, rough: 2, sharp: 1, phase: 15 });
      const ice = new T.Mesh(new T.CircleGeometry(40, 40), waterMaterial(0x8fb2c8, .97)); ice.rotation.x = -Math.PI / 2; ice.scale.set(2, 1, 1); ice.position.set(-20, -2.95, -70); G.add(ice); R.water.push(ice);
      const snowy = new T.MeshLambertMaterial({ color: 0x8aa098 }); pines(G, scatter(90, () => [rr(-140, 140), -3, rr(-110, -20), rr(1.8, 3.6)]), snowy);
    } },
    lake: { name: 'Lake and Forest', water: true, build(G) {
      ground(G, 0x3e5a2e); ridge(G, { z: -520, height: 230, base: 10, rock: 0x5f6a72, snowLine: 200, rough: .8, phase: 16 }); ridge(G, { z: -300, height: 80, base: -3, rock: 0x35502c, rough: 1.4, sharp: 1, phase: 17 });
      const lake = new T.Mesh(new T.PlaneGeometry(500, 240, 60, 30), waterMaterial(0x1d3b4a, .9)); lake.rotation.x = -Math.PI / 2; lake.position.set(0, -2.9, -170); G.add(lake); R.water.push(lake);
      const pm = foliageMat(0);
      pines(G, scatter(220, () => { const side = rnd() < .5 ? -1 : 1; return [side * rr(40, 220), -3, rr(-30, -290), rr(2.4, 5)]; }), pm);
      pines(G, scatter(80, () => [rr(-250, 250), -3, rr(-292, -330), rr(3, 5)]), pm);
      trees(G, scatter(14, () => [rr(-50, 50), -3, rr(-25, -45), rr(1.6, 2.4)]), foliageMat(1));
      const dock = new T.Group(); dock.position.set(-14, -2.6, -55); G.add(dock); box(dock, 3, .3, 18, 0, 0, 0, 0x6b5038); for (let k = 0; k < 4; k++) box(dock, .3, 2, .3, 1.4 * (k % 2 ? 1 : -1), -1, -8 + k * 5, 0x4a3628);
      const boat = new T.Mesh(new T.CylinderGeometry(1.1, .6, 6, 10, 1, false, 0, Math.PI), new T.MeshLambertMaterial({ color: 0x8a4a2a, side: T.DoubleSide })); boat.rotation.set(Math.PI / 2, 0, Math.PI); boat.position.set(-9, -2.7, -70); G.add(boat);
      R.animated.push(t => { boat.position.y = -2.7 + Math.sin(t * .8) * .08; boat.rotation.y = Math.sin(t * .3) * .05; });
    } },
    space: { name: 'Cosmic Space', space: true, build(G) {
      const pt = tex(512, 256, (g, w, h) => { for (let y = 0; y < h; y++) { const v = Math.sin(y * .09) * .5 + Math.sin(y * .23 + 1) * .3 + rr(-.08, .08); g.fillStyle = `hsl(${28 + v * 12},${45 + v * 20}%,${52 + v * 18}%)`; g.fillRect(0, y, w, 1); } g.fillStyle = 'rgba(160,60,40,.6)'; g.beginPath(); g.ellipse(330, 150, 40, 18, 0, 0, 7); g.fill(); });
      const planet = new T.Mesh(new T.SphereGeometry(120, 64, 48), new T.MeshLambertMaterial({ map: pt })); planet.position.set(-150, 60, -520); planet.rotation.z = .35; G.add(planet);
      const rt = tex(512, 8, (g, w) => { for (let x = 0; x < w; x++) { const a = (Math.sin(x * .2) * .5 + .5) * (x > 60 && x < 470 ? 1 : 0) * (x % 97 < 6 ? .2 : 1); g.fillStyle = `rgba(230,210,180,${a * .8})`; g.fillRect(x, 0, 1, 8); } });
      const rg = new T.RingGeometry(150, 250, 128, 1); { const p = rg.attributes.position, uv = rg.attributes.uv, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); uv.setXY(i, (v.length() - 150) / 100, 1); } }
      const ring = new T.Mesh(rg, new T.MeshBasicMaterial({ map: rt, transparent: true, side: T.DoubleSide, depthWrite: false })); ring.position.copy(planet.position); ring.rotation.set(-1.25, 0, .35); G.add(ring);
      const moon = new T.Mesh(new T.SphereGeometry(18, 32, 24), new T.MeshLambertMaterial({ color: 0xb8bcc4 })); moon.position.set(140, 110, -400); G.add(moon);
      const ast = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0x6b6460 }), 80), m = new T.Matrix4();
      for (let i = 0; i < 80; i++) { m.compose(new T.Vector3(rr(-200, 200), rr(-60, 80), rr(-60, -260)), new T.Quaternion().setFromEuler(new T.Euler(rnd() * 6, rnd() * 6, 0)), new T.Vector3().setScalar(rr(.3, 3))); ast.setMatrixAt(i, m); }
      G.add(ast);
      R.animated.push(t => { planet.rotation.y = t * .01; moon.position.x = 140 + Math.sin(t * .02) * 20; ast.rotation.y = t * .004; });
    } },
    fantasy: { name: 'Fantasy Landscape', build(G) {
      ground(G, 0x4b6b3a); ridge(G, { z: -520, height: 280, base: 20, rock: 0x6a5f8a, snowLine: 240, rough: .7, sharp: 1.8, phase: 18 }); ridge(G, { z: -260, height: 90, base: -3, rock: 0x3f6a4a, rough: 1.2, phase: 19 });
      const moon = new T.Mesh(new T.SphereGeometry(70, 48, 32), new T.MeshBasicMaterial({ color: 0xf3e3c8 })); moon.position.set(160, 190, -700); G.add(moon); R.fantasyMoon = moon;
      const gm = foliageMat(0), rock = new T.MeshLambertMaterial({ color: 0x6d5f55 });
      const isl = [[-60, 40, -160, 14], [40, 60, -230, 20], [110, 30, -130, 9], [-130, 70, -260, 16]];
      isl.forEach(([x, y, z, s], i) => {
        const g = new T.Group(); g.position.set(x, y, z); G.add(g);
        const c = new T.Mesh(new T.ConeGeometry(s, s * 2.2, 9), rock); c.rotation.x = Math.PI; c.position.y = -s * 1.1; g.add(c);
        const top = new T.Mesh(new T.CylinderGeometry(s * 1.02, s, s * .25, 9), gm); g.add(top);
        trees(g, scatter(4, () => [rr(-s * .6, s * .6), .1, rr(-s * .6, s * .6), s * .14]), foliageMat(1));
        if (i < 2) { const wf = new T.Mesh(new T.PlaneGeometry(s * .25, 120), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: GLSL_NOISE() + 'uniform float uTime; varying vec2 vUv; void main(){ float n=fbm(vec2(vUv.x*6.,vUv.y*8.+uTime*1.5)); float a=smoothstep(.3,.7,n)*(1.-vUv.x*vUv.x*4.+vUv.x*4.-1.)*smoothstep(0.,.3,vUv.y); gl_FragColor=vec4(vec3(.85,.95,1.),a*.75); }' }));
          wf.position.set(s * .7, -60, s * .3); g.add(wf); R.animated.push(t => { wf.material.uniforms.uTime.value = t; }); }
        R.animated.push(t => { g.position.y = y + Math.sin(t * .3 + i) * 1.5; });
      });
      const cm = new T.MeshStandardMaterial({ color: 0x8fe0ff, emissive: 0x3a7fd0, emissiveIntensity: .8, roughness: .2, metalness: .1 });
      for (let i = 0; i < 7; i++) { const c = new T.Mesh(new T.OctahedronGeometry(rr(2, 4.5), 0), cm); c.scale.y = 2.6; const x = rr(-110, 110); c.position.set(Math.abs(x) < 25 ? x + 50 * Math.sign(x || 1) : x, rr(3, 7), rr(-90, -170)); c.rotation.y = rnd(); G.add(c); }
      const castle = new T.Group(); castle.position.set(-30, 40, -330); G.add(castle);
      const stone = new T.MeshLambertMaterial({ color: 0x8a8399 });
      [[0, 30, 6], [-14, 22, 4], [14, 24, 4], [-24, 16, 3], [24, 18, 3]].forEach(([x, h, r]) => { const t1 = new T.Mesh(new T.CylinderGeometry(r, r, h, 12), stone); t1.position.set(x, h / 2, 0); castle.add(t1); const cone = new T.Mesh(new T.ConeGeometry(r * 1.3, r * 3, 12), new T.MeshLambertMaterial({ color: 0x4a3a7a })); cone.position.set(x, h + r * 1.5, 0); castle.add(cone); });
      ridge(G, { z: -332, x: 0, width: 140, height: 46, base: -3, rock: 0x5c5470, rough: 2, sharp: 1, phase: 20 }).position.x = -30;
      R.fireflies.visibleFor = 'fantasy';
    } }
  };

  // ---------- precipitation particles ----------
  const BOX = { x: 32, y: 16, z0: -3.4, z1: -40 };
  function makeRain(n) {
    const pos = new Float32Array(n * 6), sd = new Float32Array(n * 6), end = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = rr(-BOX.x, BOX.x), y = rr(-3, BOX.y), z = rr(BOX.z1, BOX.z0), s = rnd(); for (let k = 0; k < 2; k++) { sd.set([x, y, z], i * 6 + k * 3); end[i * 2 + k] = k; } pos[i * 6] = s; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(sd, 3)); g.setAttribute('aEnd', new T.BufferAttribute(end, 1));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uWind: { value: .3 }, uAlpha: { value: 0 }, uCol: { value: C(0xb8c4d0) }, uH: { value: BOX.y + 3 } },
      vertexShader: 'attribute float aEnd; uniform float uTime,uWind,uH; varying float vA; void main(){ vec3 p=position; float sp=22.+fract(p.x*7.13)*8.; float y=mod(p.y-uTime*sp,uH)-3.; p.y=y; p.x+=uWind*(uH-y)*.15; vec3 v=normalize(vec3(uWind*3.,-sp,0.)); p+=v*aEnd*(.5+fract(p.z*3.7)*.5); vA=1.-aEnd*.7; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: 'uniform float uAlpha; uniform vec3 uCol; varying float vA; void main(){ gl_FragColor=vec4(uCol,uAlpha*vA*.55); }' });
    const ls = new T.LineSegments(g, m); ls.frustumCulled = false; return ls;
  }
  function makeFlakes(n, kind) {
    const pos = new Float32Array(n * 3), sd = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos.set([rr(-BOX.x, BOX.x), rr(-3, BOX.y), rr(BOX.z1, BOX.z0)], i * 3); sd[i] = rnd(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new T.BufferAttribute(sd, 1));
    const shape = { snow: 0, petals: 1, leaves: 2, fireflies: 3 }[kind];
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: kind === 'fireflies' ? T.AdditiveBlending : T.NormalBlending,
      uniforms: { uTime: { value: 0 }, uWind: { value: .3 }, uAlpha: { value: 0 }, uPx: { value: 1 }, uH: { value: BOX.y + 3 }, uShape: { value: shape } },
      vertexShader: `attribute float aSeed; uniform float uTime,uWind,uH,uPx,uShape; varying float vSeed; varying float vRot;
        void main(){ vec3 p=position; float sp=uShape==0.?1.2+aSeed*.8:uShape==3.?0.:1.4+aSeed*1.2;
          float y=mod(p.y-uTime*sp,uH)-3.; if(uShape==3.) y=p.y*.3-1.+sin(uTime*.7+aSeed*30.)*1.5;
          p.x+=sin(uTime*(.6+aSeed)+aSeed*40.)*(uShape==0.?.6:1.4)+uWind*(uH-y)*.5; p.z+=cos(uTime*.5+aSeed*30.)*.6; p.y=y;
          vSeed=aSeed; vRot=uTime*(1.+aSeed*2.)+aSeed*20.;
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=uPx*(uShape==0.?7.:uShape==3.?5.:11.)*(.6+aSeed*.8)*12./-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uAlpha,uShape,uTime; varying float vSeed; varying float vRot;
        void main(){ vec2 c=gl_PointCoord-.5; float a; vec3 col;
          if(uShape==0.){ a=smoothstep(.5,.15,length(c)); col=vec3(1.); }
          else if(uShape==3.){ a=smoothstep(.5,0.,length(c))*(.5+.5*sin(uTime*3.+vSeed*50.)); col=vec3(.85,1.,.55); }
          else { float s=sin(vRot), k=cos(vRot); vec2 r=vec2(c.x*k-c.y*s, c.x*s+c.y*k); r.y*=1.+abs(sin(vRot*.7))*.6;
            if(uShape==1.){ a=smoothstep(.02,0.,length(r*vec2(2.4,1.3))-.36); col=mix(vec3(1.,.78,.86),vec3(.98,.9,.94),vSeed); }
            else { float l=length(r*vec2(2.,1.1)); a=smoothstep(.02,0.,l-.42)*step(.02,abs(r.x)+.02); col=mix(vec3(.85,.35,.1),vec3(.9,.65,.15),vSeed); col*=.75+.25*sin(vRot); } }
          if(a<.02) discard; gl_FragColor=vec4(col,a*uAlpha); }` });
    const pts = new T.Points(g, m); pts.frustumCulled = false; return pts;
  }
  function makeBirds() {
    const g = new T.Group(); const mat = new T.MeshBasicMaterial({ color: 0x2a2a2a, side: T.DoubleSide });
    for (let i = 0; i < 9; i++) {
      const b = new T.Group(); const wl = new T.Mesh(new T.PlaneGeometry(1.4, .25), mat), wr = wl.clone(); wl.position.x = -.7; wr.position.x = .7; const lp = new T.Group(), rp = new T.Group(); lp.add(wl); rp.add(wr); b.add(lp, rp);
      b.userData = { lp, rp, ph: rnd() * 6, r: rr(25, 60), h: rr(8, 22), sp: rr(.05, .12), cz: rr(-60, -110) }; g.add(b);
    }
    R.animated.push((t, env) => { g.visible = env.birds > .02; g.children.forEach(b => { const u = b.userData, a = t * u.sp + u.ph; b.position.set(Math.sin(a) * u.r, u.h + Math.sin(t * .5 + u.ph) * 2, u.cz + Math.cos(a) * 15); b.rotation.y = -a + Math.PI; const f = Math.sin(t * 6 + u.ph) * .5; u.lp.rotation.z = f; u.rp.rotation.z = -f; b.scale.setScalar(env.birds); }); });
    return g;
  }

  // ---------- the room ----------
  function roomTextures() {
    seed = 21;
    R.tx = {
      floor: tex(512, 512, (g, w, h) => { for (let r = 0; r < 8; r++) { let x = -rr(0, 200); while (x < w) { const L = rr(150, 320); g.fillStyle = `hsl(${rr(24, 30)},${rr(40, 50)}%,${rr(26, 36)}%)`; g.fillRect(x, r * 64, L, 64); for (let k = 0; k < 8; k++) { g.strokeStyle = `rgba(30,15,5,${rr(.05, .15)})`; g.beginPath(); const yy = r * 64 + rr(3, 61); g.moveTo(x, yy); g.bezierCurveTo(x + L * .3, yy + rr(-3, 3), x + L * .7, yy + rr(-3, 3), x + L, yy); g.stroke(); } g.fillStyle = 'rgba(10,5,0,.6)'; g.fillRect(x, r * 64, 2, 64); x += L; } g.fillStyle = 'rgba(10,5,0,.55)'; g.fillRect(0, r * 64, w, 2); } grain(g, w, h, 3000, .07); }, [4, 4]),
      wall: tex(256, 256, (g, w, h) => { g.fillStyle = '#c8b89c'; g.fillRect(0, 0, w, h); grain(g, w, h, 5000, .05); }, [5, 3]),
      panel: tex(256, 128, (g, w, h) => { g.fillStyle = '#4a3020'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28); g.strokeStyle = 'rgba(255,220,170,.12)'; g.lineWidth = 2; g.strokeRect(20, 20, w - 40, h - 40); grain(g, w, h, 1500, .08); }, [6, 1]),
      wood: tex(256, 256, (g, w, h) => { g.fillStyle = '#6b4226'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(30,15,5,${rr(.06, .2)})`; g.beginPath(); const y = rr(0, h); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rr(-6, 6), w * .7, y + rr(-6, 6), w, y + rr(-4, 4)); g.stroke(); } grain(g, w, h, 1500, .06); }, [1, 1]),
      rug: tex(1024, 704, (g,w,h) => {
        g.fillStyle='#582329'; g.fillRect(0,0,w,h);
        for(const [margin,width,color] of [[10,5,'#b78656'],[34,36,'#173739'],[56,4,'#d1a865'],[70,2,'#b78656']]){
          g.strokeStyle=color; g.lineWidth=width; g.strokeRect(margin,margin,w-margin*2,h-margin*2);
        }
        function rosette(x,y,r) {
          g.save(); g.translate(x,y); g.beginPath();
          for(let i=0;i<16;i++){
            const a=i*Math.PI/8,d=i%2?r*.52:r;
            g.lineTo(Math.cos(a)*d,Math.sin(a)*d);
          }
          g.closePath();g.fillStyle='#25403b';g.fill();g.stroke();
          g.fillStyle='#c39059';g.beginPath();g.arc(0,0,r*.21,0,7);g.fill();g.restore();
        }
        for(let x=32;x<w;x+=32)for(const y of [34,h-34])rosette(x,y,12);
        for(let y=64;y<h-40;y+=32)for(const x of [34,w-34])rosette(x,y,12);
        for(let y=112;y<h-85;y+=60)for(let x=112;x<w-85;x+=80)rosette(x,y,18);
        rosette(w/2,h/2,236);rosette(w/2,h/2,105);
        grain(g,w,h,30000,.12);
      }),
      fireStone: tex(256, 256, (g, w, h) => { g.fillStyle = '#5a5048'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 * 24; x < w; x += 48) { g.fillStyle = `hsl(30,${rr(6, 14)}%,${rr(38, 52)}%)`; g.fillRect(x + 2, y + 2, 44, 28); } grain(g, w, h, 3000, .1); }, [2, 2])
    };
  }
  const M = {};
  function roomMaterials() {
    M.floor = new T.MeshStandardMaterial({ map: R.tx.floor, roughness: .45, color: 0xc09a78 });
    M.wall = new T.MeshStandardMaterial({ map: R.tx.wall, roughness: .95 });
    M.panel = new T.MeshStandardMaterial({ map: R.tx.panel, roughness: .6 });
    M.wood = new T.MeshStandardMaterial({ map: R.tx.wood, roughness: .45, color: 0xb88a62 });
    M.dark = new T.MeshStandardMaterial({ map: R.tx.wood, roughness: .5, color: 0x6a4a34 });
    M.frame = new T.MeshStandardMaterial({ map: R.tx.wood, color: 0x987355, roughness: .42 });
    M.brass = new T.MeshStandardMaterial({ color: 0xc9a25a, roughness: .3, metalness: .85 });
    M.velvet = new T.MeshStandardMaterial({ color: 0x5e1c22, roughness: .95 });
    M.leather = new T.MeshStandardMaterial({ color: 0x15453e, roughness: .55 });
    M.curtain = new T.MeshStandardMaterial({ color: 0x3f5a4a, roughness: .95, side: T.DoubleSide });
    M.ceiling = new T.MeshStandardMaterial({ map:R.tx.wall, color: 0xf9e4c2, roughness: 1 });
    M.stone = new T.MeshStandardMaterial({ map: R.tx.fireStone, roughness: .9 });
    R.blankPaper=tex(1,1,g=>{g.fillStyle='#fff';g.fillRect(0,0,1,1);});
    M.page = new T.MeshStandardMaterial({ map:R.blankPaper, color: 0xf3ead4, roughness: .9 });
    M.cover = new T.MeshStandardMaterial({ color: 0x5a1e1a, roughness: .6 });
  }
  function add(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = true) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }
  const BOXG = (w, h, d) => new T.BoxGeometry(w, h, d);

  const WIN = { x0: -1.35, x1: 1.35, y0: .95, y1: 3.05, z: -3 };
  function furniture(parent, name, z = 0) {
    for (const [finish, material] of [['Walnut',M.dark],['Brass',M.brass],['Hide',M.leather]]) {
      const geometry = Bindings[name+finish];
      if (geometry) add(parent, geometry, material, 0, 0, z);
    }
  }

  function buildInteriors(S) {
    function group(parent,x,y,z) {
      const g=new T.Group(); parent.add(g); g.position.set(x,y,z); return g;
    }
    const finish=(color,roughness=.76)=>new T.MeshStandardMaterial({color,roughness});
    const low=R.q==='low';
    const sphere=new T.SphereGeometry(1,low?12:24,low?8:16);
    function oval(parent,mat,x,y,z,a,b,c) {
      const m=add(parent,sphere,mat,x,y,z); m.scale.set(a,b,c); return m;
    }
    function curve(parent,mat,r,points) {
      const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      return add(parent,new T.TubeGeometry(line,low?12:24,r,low?5:8),mat,0,0,0);
    }
    const hearth=group(S,0,0,-3), tea=group(S,0,0,-3);
    const alpine=group(S,0,0,-3), reef=group(S,0,0,-3);
    R.interiors={hearth,tea,alpine,reef};
    buildAsk(S);

    // A curled ginger tabby on the reading ledge.
    const cat=R.cat=group(S,.57,.99,-2.79);
    const lids=finish(0x301a1a);
    const pet=R.ledgeCat=window.makeCat(T,{ledge:true,spots:{sill:{x:0,y:0,z:0,heading:-1.53,pose:'sleep'}}});
    cat.add(pet.group);
    cat.scale.setScalar(.84);
    R.ledgePick={pick:[pet.hit],onPick:(_,eye)=>pet.poke(eye)};

    // Raised stone firebox, brass surround and stacked logs.
    add(hearth,BOXG(2.85,2.2,.15),M.stone,0,2,-.13);
    add(hearth,BOXG(1.84,1.24,.07),M.brass,0,1.56,-.013);
    add(hearth,BOXG(1.76,1.18,.07),new T.MeshBasicMaterial({color:0x140906}),0,1.56,0);
    add(hearth,BOXG(3,.115,.48),M.dark,0,2.26,.08);
    add(hearth,BOXG(3,.025,.49),M.brass,0,2.21,.08);
    for(const s of [-1,1]){
      add(hearth,BOXG(.34,1.23,.25),M.stone,s*1.1,1.57,.04);
      for(let i=0;i<5;i++) add(hearth,new T.CylinderGeometry(.038,.043,.49,12),M.dark,s*.216,1.009+i*.026,.11+i*.017,0,0,1.57+s*i*.047);
    }
    const fire=R.flames.clone(); hearth.add(fire); fire.scale.set(1.64,.82,1); fire.position.set(0,1.31,.24);
    const pot=group(R.sitGroup,.579,.79,-2.51); R.teapot=pot;
    const jade=finish(0x438779,.22);
    oval(pot,jade,0,.069,0,.098,.075,.09);
    oval(pot,jade,0,.14,0,.067,.014,.067);
    oval(pot,M.brass,0,.161,0,.014,.014,.014);
    curve(pot,jade,.016,[[-.062,.047,0],[-.107,.071,0],[-.132,.123,0],[-.155,.135,0]]);
    curve(pot,M.dark,.009,[[-.08,.106,0],[-.099,.187,0],[0,.243,0],[.099,.187,0],[.08,.106,0]]);
    for(const y of [.036,.129,.144]) add(pot,new T.TorusGeometry(y===.036?.086:.06,.002,6,40),M.brass,0,y,0,Math.PI/2);
    const paper=new T.MeshStandardMaterial({color:0xffd386,emissive:0xfa7933,emissiveIntensity:.68});
    for(const s of [-1,1]){
      const screen=group(tea,s*1.46,1.95,.09);
      add(screen,BOXG(1.25,2.5,.04),finish(0xffdfab),0,0,0);
      for(let i=-3;i<=3;i++) add(screen,BOXG(.023,2.5,.05),M.dark,i*.2,0,.03);
      for(let i=-5;i<=5;i++) add(screen,BOXG(1.25,.025,.05),M.dark,0,i*.245,.03);
      const lantern=group(tea,s*.63,1.49,.23);
      add(lantern,BOXG(.01,1.83,.01),M.dark,0,1,0);
      oval(lantern,paper,0,0,0,.14,.228,.14);
      for(let i=-5;i<=5;i++) add(lantern,new T.TorusGeometry(.14*Math.sqrt(1-(i*.18)**2),.004,6,28),M.dark,0,i*.041,0,Math.PI/2);
    }

    // Open loggia with a continuous handrail and turned uprights.
    add(alpine,BOXG(8,.105,.39),M.dark,0,.935,.08);
    add(alpine,BOXG(8,.016,.4),M.brass,0,.977,.08);
    for(let i=-12;i<=12;i++) {
      const x=i*.32;
      add(alpine,new T.CylinderGeometry(.027,.04,.88,8),M.dark,x,.44,.08);
      oval(alpine,M.brass,x,.76,.08,.045,.065,.045);
    }
    for(const s of [-1,1]) add(alpine,BOXG(.22,3.6,.29),M.dark,s*2.62,1.8,0);

    // Backlit observation glass. Keep the swimmers inside the wall opening.
    const water=R.deepWater=new T.ShaderMaterial({
      uniforms:{clock:{value:0}},
      vertexShader:'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:GLSL_NOISE()+`
        varying vec2 v; uniform float clock;
        void main(){
          float x=v.x+.23*v.y+.015*sin(clock*.5+v.y*7.);
          float rays=noise(vec2(x*34.,clock*.16))+.44*noise(vec2(x*87.,clock*.21));
          vec3 col=mix(vec3(.008,.22,.36),vec3(.035,.65,.72),v.y);
          col+=vec3(.13,.34,.35)*pow(rays,3.)*(.24+v.y);
          float ridge=fbm(vec2(v.x*6.,7.));
          col*=.44+.56*smoothstep(ridge*.18-.08,ridge*.18-.07,v.y);
          gl_FragColor=vec4(col,1.);
        }`
    });
    add(reef,new T.PlaneGeometry(2.9,2.32),water,0,2,-.32,0,0,0,false);
    for(const y of [1,3]) add(reef,BOXG(2.82,.082,.16),M.brass,0,y,.04);
    for(const s of [-1,1]) add(reef,BOXG(.086,2.1,.16),M.brass,s*1.35,2,.04);
    const coral=finish(0xff7252);
    for(const s of [-1,1]) for(let j=0;j<6;j++){
      const x=s*(.81+j*.084), h=.19+.41*Math.abs(Math.sin(j*4));
      curve(reef,coral,.017,[[x,1,-.1],[x-.045,1+h*.6,-.1],[x+.016,1+h,-.1]]);
      curve(reef,coral,.011,[[x-.04,1+h*.51,-.1],[x+.05,1+h*.7,-.1],[x+.04,1+h*.83,-.1]]);
    }
    R.fish=Array.from({length:low?9:18},(_,i)=>{
      const fish=group(reef,0,0,-.25+i*.008), scales=finish([0xffa533,0x68cdda,0xff805a][i%3]);
      oval(fish,scales,0,0,0,.085,.041,.018);
      add(fish,new T.ConeGeometry(.046,.06,4),scales,-.091,0,0,0,0,-Math.PI/2);
      oval(fish,lids,.05,.008,.015,.007,.007,.004);
      scales.emissive.copy(scales.color).multiplyScalar(.45); fish.scale.setScalar(.5+(i%5)*.17); return fish;
    });
  }

  // One shared collection for the study, fireplace lounge and custom rooms.
  function buildCurios(S) {
    const loader=window.THREE_ADDONS?.GLTFLoader;
    if (!loader) return;
    new loader().load('/assets/models/curios.glb?v=1',({scene})=>{
      const root=new T.Group(), items=new Map();
      const reduced=matchMedia('(prefers-reduced-motion: reduce)');
      const part=name=>scene.getObjectByName(name);
      const orbit=part('Orbit'), branch=part('Blossom');
      const glass=new T.Mesh(new T.SphereGeometry(.103,28,18),new T.ShaderMaterial({
        transparent:true,depthWrite:false,
        vertexShader:`varying vec3 N,V;void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;V=-p.xyz;
          gl_Position=projectionMatrix*p;}`,
        fragmentShader:`varying vec3 N,V;void main(){
          vec3 n=normalize(N);float f=pow(1.-max(0.,dot(n,normalize(V))),2.);
          float h=pow(max(0.,dot(n,normalize(vec3(-.45,.6,.7)))),48.);
          gl_FragColor=vec4(.83,.95,1.,.045+.62*f+.75*h);}`
      }));
      glass.position.y=.139;
      for (const name of ['Atlas','Vase','Alps','Lantern','Shell']) {
        const g=new T.Group();g.name=name;g.add(part(name));
        if(name==='Atlas')g.add(orbit);
        if(name==='Vase')g.add(branch);
        if(name==='Alps')g.add(glass);
        g.visible=false; root.add(g);items.set(name,g);
      }
      let bulb,pearl;
      root.traverse(o=>{
        if(!o.isMesh || o===glass)return;
        const m=o.material;
        if(m.name==='Antique brass') {m.metalness=.24;m.emissive.set(0x52350c);}
        if(m.name==='Honey glass'){bulb=m;bulb.emissive.set(0xff9c36);}
        if(m.name==='Mother of pearl'||m.name==='Cherry silk') m.side=T.DoubleSide;
        if(m.name==='Bone china' && items.get('Shell').getObjectById(o.id)){
          pearl=o.material=m.clone();pearl.emissive.set(0x75ffff);
        }
      });
      const hit=new T.Mesh(new T.BoxGeometry(.25,.29,.23),new T.MeshBasicMaterial({visible:false}));
      hit.position.y=.14; root.add(hit);
      const count=R.q==='low'?18:42, matrix=new T.Matrix4();
      const flecks=new T.InstancedMesh(new T.SphereGeometry(1,6,4),
        new T.MeshBasicMaterial({transparent:true,depthWrite:false}),count);
      flecks.frustumCulled=false;root.add(flecks);
      let name,age=10;
      function activate(){age=0; R.dirty=true;}
      function select(){
        const next=R.kindDef?.def.cfg?.curio || (R.kind==='fireplace'?'Lantern':
          ({tea:'Vase',reef:'Shell',alpine:'Alps',hearth:'Lantern'})[R.interior] || 'Atlas');
        if(name===next && root.userData.interior===R.interior)return;
        root.userData.interior=R.interior;
        name=next;
        for(const [key,g] of items)g.visible=key===name;
        root.visible=items.has(name);
        root.position.set(-.46,R.interior==='reef'?1.042:.991,R.interior==='alpine'?-2.91:-2.79);
        flecks.material.color.set(name==='Vase'?0xffb8ba:name==='Shell'?0x9fffff:0xfff8de);
        activate();
      }
      function tick(t,dt){
        if(!root.visible)return;
        age+=dt;
        const k=Math.min(1,age/2.6), calm=reduced.matches, pulse=calm||k===1?0:Math.sin(k*Math.PI);
        const motion=calm?0:pulse;
        const phase=calm?0:t;
        orbit.rotation.y=.4+phase*.16+(calm?0:2*Math.PI*k*k*(3-2*k));
        branch.rotation.z=motion*.09*Math.sin(age*6);
        bulb.emissiveIntensity=.78+.08*Math.sin(phase*5)+1.6*pulse;
        pearl.emissiveIntensity=.35+.14*Math.cos(phase*2)+pulse;
        flecks.visible=motion>0 && ['Vase','Alps','Shell'].includes(name);
        if(flecks.visible){
          const snow=name==='Alps', petals=name==='Vase';
          flecks.count=snow?count:Math.min(count,12);
          flecks.material.opacity=.9*motion;
          for(let i=0;i<flecks.count;i++){
            const u=(i*.618+age*(.35+i%4*.07))%1, a=i*2.4+age*2;
            const r=snow ? .078*Math.sqrt(4*u*(1-u)):.087;
            const y=snow ? .228-.175*u:petals ? .28-.26*u:.11+.22*u;
            const size=(snow ? .002:petals ? .005:.003)*(1+i%3*.24);
            matrix.makeRotationZ(a).scale(scale.set(size,petals?size*.48:size,size));
            matrix.setPosition(r*Math.sin(a),y,r*Math.cos(a));
            flecks.setMatrixAt(i,matrix);
          }
          flecks.instanceMatrix.needsUpdate=true;
        }
        if(k<1 && !calm)R.dirty=true;
      }
      const scale=new T.Vector3();
      R.curios={root,select,tick,hit,activate};R.reproject=true;
      S.add(root);select();R.dirty=true;
    },undefined,e=>console.warn('Windowsill collection unavailable',e));
  }

  function selectInterior(id) {
    R.interior=id; R.curios?.select();
    if (R.kind==='study') R.studyInterior=id;
    for(const [key,g] of Object.entries(R.interiors)) g.visible=key===id;
    R.frontWall.visible=id!=='alpine';
    R.frameGroup.visible=id==='study';
    R.curtains.visible=id==='study'||id==='hearth';
    R.stack.visible=id!=='tea'; R.teapot.visible=id==='tea';
    R.cat.position.z=id==='alpine'?-2.90:-2.79;
    updateAsk();
    R.sill.visible=id!=='alpine';
    R.fireplace.visible=R.kind==='study' && (id==='study'||id==='tea');
    R.fireLight.position.set(...(id==='hearth'?[0,1.42,-2.54]:[3.12,.62,.2]));
    R.reproject=true; invalidateShadows();
  }


  function buildRoom(S) {
    // floor, ceiling, walls with a window opening in the far wall
    add(S, new T.PlaneGeometry(9, 9), M.floor, 0, 0, .5, -Math.PI / 2, 0, 0, false);
    add(S, new T.PlaneGeometry(9, 9), M.ceiling, 0, 3.6, .5, Math.PI / 2, 0, 0, false);
    const wz = WIN.z, H = 3.6, W = 4;
    const far = new T.Group(); S.add(far); R.frontWall=far;
    add(far, BOXG(W * 2, WIN.y0, .3), M.wall, 0, WIN.y0 / 2, wz - .15, 0, 0, 0, true);
    add(far, BOXG(W * 2, H - WIN.y1, .3), M.wall, 0, (H + WIN.y1) / 2, wz - .15);
    add(far, BOXG(W + WIN.x0, WIN.y1 - WIN.y0, .3), M.wall, (-W + WIN.x0) / 2, (WIN.y0 + WIN.y1) / 2, wz - .15);
    add(far, BOXG(W - WIN.x1, WIN.y1 - WIN.y0, .3), M.wall, (W + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, wz - .15);
    for (const s of [-1, 1]) add(S, new T.PlaneGeometry(9, H), M.wall, s * W, H / 2, .5, 0, -s * Math.PI / 2, 0, false);
    add(S, new T.PlaneGeometry(W * 2, H), M.wall, 0, H / 2, 5, 0, Math.PI, 0, false);
    // wainscot panelling and skirting
    for (const s of [-1, 1]) add(S, new T.PlaneGeometry(9, 1), M.panel, s * (W - .01), .5, .5, 0, -s * Math.PI / 2, 0, false);
    add(far, new T.PlaneGeometry(W * 2, .9), M.panel, 0, .45, wz + .01, 0, 0, 0, false);
    // Coffered ceiling, chair rails, picture mouldings and parquet border.
    const wood = [], gilt = [], inlay = [];
    for (const sign of [-1,1]) {
      for (const [y,h,d] of [[.08,.16,.09],[1,.08,.08],[3.39,.11,.12],[3.5,.12,.22]]) {
        wood.push({x:sign*(W-d/2), y, z:1, w:d,h,d:8});
        if (sign<0) wood.push({x:0,y,z:wz+d/2,w:8,h,d});
      }
      gilt.push({x:sign*3.91,y:1,z:1,w:.01,h:.012,d:8});
      // parquet border inlay: matte bronze, since polished metal this thin glints into broken dashes at a low angle
      inlay.push({x:sign*3.7,y:.003,z:1,w:.024,h:.003,d:8},{x:0,y:.003,z:1+sign*3.7,w:7.4,h:.003,d:.024});
      for (let j=0;j<5;j++) {
        const x=sign*3.973,z=-2.2+j*1.6;
        for (const side of [-1,1]) {
          wood.push({x,y:2.2,z:z+side*.71,w:.045,h:1.95,d:.036},
            {x,y:2.2+side*.96,z,w:.045,h:.035,d:1.42});
        }
      }
    }
    for(let j=-3;j<=3;j+=2) {
      wood.push({x:j,y:3.53,z:1,w:.13,h:.14,d:8},{x:0,y:3.53,z:1+j,w:8,h:.14,d:.13});
      gilt.push({x:j,y:3.455,z:1,w:.012,h:.01,d:8},{x:0,y:3.455,z:1+j,w:8,h:.01,d:.012});
    }
    add(S,mergeBoxes(wood,1.2),M.dark,0,0,0);
    add(S,mergeBoxes(gilt,1),M.brass,0,0,0,0,0,0,false);
    add(S,mergeBoxes(inlay,1),new T.MeshStandardMaterial({color:0x7a5a34,roughness:.6,metalness:.15}),0,0,0,0,0,0,false);
    // window frame, sill, mullions
    const fr = new T.Group(); S.add(fr); R.frameGroup=fr; const fw = .09;
    R.sill=add(S, BOXG(WIN.x1 - WIN.x0 + .3, .12, .5), M.frame, 0, WIN.y0 - .02, wz + .1);
    add(fr, BOXG(WIN.x1 - WIN.x0 + .3, .14, .34), M.frame, 0, WIN.y1 + .05, wz);
    for (const x of [WIN.x0, WIN.x1]) add(fr, BOXG(.14, WIN.y1 - WIN.y0 + .2, .34), M.frame, x, (WIN.y0 + WIN.y1) / 2, wz);
    add(fr, BOXG(fw, WIN.y1 - WIN.y0, .1), M.frame, 0, (WIN.y0 + WIN.y1) / 2, wz - .02);
    for (const x of [-.68, .68]) add(fr, BOXG(fw * .6, WIN.y1 - WIN.y0, .08), M.frame, x, (WIN.y0 + WIN.y1) / 2, wz - .02);
    add(fr, BOXG(WIN.x1 - WIN.x0, fw * .8, .1), M.frame, 0, 2.35, wz - .02);
    add(fr, BOXG(2.98, .008, .009), M.brass, 0, WIN.y0, wz+.354);
    // glass with rain and frost
    R.glass = new T.Mesh(new T.PlaneGeometry(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0), new T.ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uRain: { value: 0 }, uFrost: { value: 0 }, uTint: { value: C(0xffffff) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: GLSL_NOISE() + `uniform float uTime,uRain,uFrost; uniform vec3 uTint; varying vec2 vUv;
        float drops(vec2 uv, float t, float sc){ vec2 g=vec2(1.,2.)*sc; vec2 id=floor(uv*g); float n=hash(id); vec2 st=fract(uv*g)-.5;
          float y=fract(-t*.06*(.4+n)+n)*1.-.5; float x=(n-.5)*.6; vec2 p=st-vec2(x,y); p.x*=2.; float d=length(p*vec2(1.,.7));
          float drop=1.-smoothstep(.060,.083,d); float trail=smoothstep(.05,.0,abs(st.x-x)*2.)*smoothstep(-.5,.5,st.y-y)*smoothstep(.5,y,st.y)*.35;
          vec2 sd=fract(uv*g*4.+n)-.5; float stat=smoothstep(.12,.05,length(sd))*step(.6,hash(floor(uv*g*4.+n)));
          float glint=1.-smoothstep(.008,.032,length(p-vec2(-.025,.045)));
          return max(drop*.24+glint*.9+drop*smoothstep(.04,.075,d)*.42,max(trail*.45,stat*.33)); }
        void main(){ vec2 uv=vUv*vec2(4.2,3.35);
          float d=uRain>.001 ? (drops(uv,uTime,4.)${R.q==='low'?'':'+drops(uv*1.7+3.1,uTime*1.2,5.)*.7'})*uRain : 0.;
          float e=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y)); float fr=uFrost>.001 ? uFrost*(1.-smoothstep(.0,.22,e+fbm(vUv*14.)*.08)) : 0.;
          vec3 col=mix(vec3(.75,.82,.9),vec3(1.),fr); float a=clamp(d*.54+fr*.85+.012,0.,1.);
          gl_FragColor=vec4(col*uTint,a); }` }));
    R.glass.position.set(0, (WIN.y0 + WIN.y1) / 2, wz - .02); R.glass.renderOrder = 5; S.add(R.glass);
    const curtains=R.curtains=new T.Group(); S.add(curtains);
    // curtains
    // Tied-back curtains: full width at the rod and the floor, gathered toward the outer edge at the tieback.
    const TIE_Y = 1.34 - 1.75, GATHER = .62;
    for (const s of [-1, 1]) {
      const g = new T.PlaneGeometry(.75, 3.2, 24, 40); const p = g.attributes.position, ex = s * .375;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), k = Math.exp(-(((y - TIE_Y) / .55) ** 2));
        p.setX(i, ex + (x - ex) * (1 - GATHER * k)); p.setZ(i, Math.sin(x * 22) * .05 * (1 + 1.4 * k));
      }
      g.computeVertexNormals();
      add(curtains, g, M.curtain, s * 1.75, 1.75, wz + .2);
    }
    add(curtains, new T.CylinderGeometry(.025, .025, 4.2, 8), M.brass, 0, 3.32, wz + .2, 0, 0, Math.PI / 2);
    for (const sign of [-1,1]) {
      // brass tieback ring around the gathered folds
      const half = .375 * (1 - GATHER), tie = add(curtains, new T.TorusGeometry(half + .03, .014, 8, 40), M.brass, sign * (1.75 + .375 - half), 1.34, wz + .2, Math.PI / 2, 0, 0);
      tie.scale.set(1, .13 / (half + .03), 1);
      add(curtains,new T.SphereGeometry(.055,12,8),M.brass,sign*2.14,3.32,wz+.2);
    }
    // rug, bookshelf, plant, picture
    R.rug = add(S, new T.PlaneGeometry(3.2, 2.2), new T.MeshStandardMaterial({ map: R.tx.rug, roughness: 1 }), 0, .005, -1.2, -Math.PI / 2, 0, 0, false);
    const shelf = new T.Group(); shelf.position.set(-W + .2, 0, -.6); shelf.rotation.y = Math.PI / 2; S.add(shelf);
    furniture(shelf, 'case');
    const volumes = R.sideBooks = Bindings.fill(shelf,2.3,2.4,5,2,.35,.09,rnd,true);
    volumes.position.set(0,.1,-.16); volumes.castShadow=true;
    // The rear wall is visible when the reader turns away from the window.
    add(S,new T.PlaneGeometry(8,3.6),M.wall,0,1.8,5,0,Math.PI,0,false);
    add(S,new T.PlaneGeometry(8,1),M.panel,0,.5,4.99,0,Math.PI,0,false);
    R.rearBooks=[];
    for(const x of [-1.42,1.42]){
      const rear=shelf.clone(); rear.position.set(x,0,4.78); rear.rotation.y=Math.PI; S.add(rear);
      R.rearBooks.push(rear.children.find(m=>m.isInstancedMesh));
    }
    const plant = new T.Group(); S.add(plant); R.plantProc = plant;
    const pot = add(plant, new T.CylinderGeometry(.22, .17, .4, 16), new T.MeshStandardMaterial({ color: 0x8a4a2a, roughness: .8 }), -2.4, .2, -2.55);
    const leaf = new T.MeshStandardMaterial({ color: 0x3f6b2e, roughness: .7, side: T.DoubleSide });
    for (let i = 0; i < 14; i++) { const l = add(plant, new T.ConeGeometry(.08, .9, 5), leaf, -2.4 + rr(-.1, .1), .75 + rr(0, .4), -2.55 + rr(-.1, .1), rr(-.7, .7), rnd() * 6, rr(-.7, .7)); l.scale.z = .25; }
    // fireplace (right wall)
    const fp = new T.Group(); fp.position.set(W - .25, 0, .2); fp.rotation.y = -Math.PI / 2; S.add(fp); R.fireplace = fp;
    add(fp, BOXG(2, 1.3, .5), M.stone, 0, .65, 0); add(fp, BOXG(2.3, .12, .6), M.dark, 0, 1.36, .02);
    add(fp, BOXG(1, .75, .2), new T.MeshBasicMaterial({ color: 0x0a0604 }), 0, .45, .16, 0, 0, 0, false);
    for (let i = 0; i < 3; i++) add(fp, new T.CylinderGeometry(.05, .05, .6, 8), new T.MeshStandardMaterial({ color: 0x3a2416 }), rr(-.15, .15), .16 + i * .04, .3, 0, 0, Math.PI / 2 + rr(-.3, .3));
    R.flames = add(fp, new T.PlaneGeometry(.8, .6), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: { value: 0 }, uOn: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: GLSL_NOISE() + 'uniform float uTime,uOn; varying vec2 vUv; void main(){ vec2 uv=vUv; float n=fbm(vec2(uv.x*4.,uv.y*3.-uTime*2.2)); float shape=(1.-uv.y)*(1.-abs(uv.x-.5)*2.2); float f=smoothstep(.15,.65,n*shape*1.8); vec3 c=mix(vec3(1.,.25,.02),vec3(1.,.85,.4),f); gl_FragColor=vec4(c*f*1.6*uOn,f*uOn); }' }), 0, .42, .3, 0, 0, 0, false);
    // picture above the fireplace
    add(fp, BOXG(1.2, .8, .04), M.brass, 0, 2.2, -.02);
    add(fp, new T.PlaneGeometry(1.08, .68), new T.MeshStandardMaterial({ map: tex(256, 160, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d9c49a'); gr.addColorStop(.6, '#8a7a5a'); gr.addColorStop(1, '#3a3a2a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#2a3a2a'; g.beginPath(); g.moveTo(0, 120); for (let x = 0; x <= w; x += 16) g.lineTo(x, 100 + Math.sin(x * .05) * 14 + rr(-4, 4)); g.lineTo(w, h); g.lineTo(0, h); g.fill(); }), roughness: .8 }), 0, 2.2, .025, 0, 0, 0, false);

    // ---- sitting: desk, book rest, lamp, chair, tea ----
    const sit = new T.Group(); S.add(sit); R.sitGroup = sit;
    furniture(sit, 'desk', -2.25);
    // a low wooden book rest that tilts the book toward the reader
    const rest = new T.Group(); rest.position.set(0, .9, -2.3); rest.rotation.x = .95; sit.add(rest); R.restSit = rest;
    add(rest, BOXG(.7, .02, .48), M.dark, 0, 0, 0); add(rest, BOXG(.7, .035, .035), M.dark, 0, .02, .24);
    add(sit, BOXG(.05, .3, .05), M.dark, -.25, .89, -2.43, -.6); add(sit, BOXG(.05, .3, .05), M.dark, .25, .89, -2.43, -.6); add(sit, BOXG(.62, .03, .12), M.dark, 0, .795, -2.16);
    // lamp
    const lamp = new T.Group(); lamp.position.set(-.72, .79, -2.55); sit.add(lamp);
    add(lamp, new T.CylinderGeometry(.09, .11, .03, 20), M.brass, 0, .015, 0); add(lamp, new T.CylinderGeometry(.012, .012, .42, 10), M.brass, 0, .23, 0);
    R.shade = add(lamp, new T.CylinderGeometry(.08, .17, .16, 24, 1, true), new T.MeshStandardMaterial({ color: 0x1f5a3a, roughness: .35, emissive: 0x0f3020, emissiveIntensity: .4, side: T.DoubleSide }), 0, .46, 0);
    R.bulb = add(lamp, new T.SphereGeometry(.035, 12, 8), new T.MeshBasicMaterial({ color: 0xfff0c8 }), 0, .43, 0, 0, 0, 0, false);
    for (const [y,r] of [[.38,.17],[.54,.08]]) add(lamp,new T.TorusGeometry(r,.005,6,32),M.brass,0,y,0,Math.PI/2);
    // tea cup and spare books
    const china = new T.MeshStandardMaterial({color:0xebe0c9,roughness:.23});
    add(sit,new T.CylinderGeometry(.04,.028,.068,24,1,true),china,.565,.832,-2.21);
    add(sit,new T.TorusGeometry(.021,.004,6,24),china,.606,.834,-2.21);
    add(sit,new T.TorusGeometry(.04,.0018,6,32),M.brass,.565,.866,-2.21,Math.PI/2);
    add(sit,new T.CircleGeometry(.039,32),new T.MeshStandardMaterial({color:0x48210e,roughness:.16}),.565,.86,-2.21,-Math.PI/2);
    add(sit,new T.CylinderGeometry(.075,.068,.008,32),china,.565,.794,-2.21);
    const stack=new T.InstancedMesh(Bindings.folio,Bindings.material,3);
    let bottom=.79;
    for(const [i,h] of [.052,.047,.041].entries()){
      const m=new T.Matrix4().makeRotationY([.07,-.15,.18][i]);
      m.multiply(new T.Matrix4().makeRotationZ(Math.PI/2)).scale(new T.Vector3(h,.29-i*.014,.213-i*.008));
      m.setPosition(.615,bottom+h/2,-2.49);stack.setMatrixAt(i,m);bottom+=h;
    }
    stack.castShadow=stack.receiveShadow=true; sit.add(stack); R.stack=stack;
    // armchair behind the reader
    const ch = new T.Group(); ch.position.set(0, 0, -.95); sit.add(ch); R.chair = ch;
    furniture(ch, 'chair');

    const shade = new T.MeshBasicMaterial({map:tex(128,128,g=>{
      const fade=g.createRadialGradient(64,64,0,64,64,64);
      fade.addColorStop(0,'#180c05db');fade.addColorStop(.54,'#170b0688');fade.addColorStop(1,'#170b0600');
      g.fillStyle=fade;g.fillRect(0,0,128,128);
    }),transparent:true,depthWrite:false});
    const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),shade,10);
    let count=0;
    function contact(x,z,w,d){
      shadows.setMatrixAt(count++,new T.Matrix4().makeRotationX(-Math.PI/2).scale(new T.Vector3(w,d,1)).setPosition(x,.009,z));
    }
    contact(0,-.95,1.65,1.42);contact(0,-2.25,2.65,1.65);
    for(const sign of [-1,1])for(const end of [-1,1]){
      contact(.42*sign,-.95+.29*end,.3,.29);contact(.75*sign,-2.25+.34*end,.32,.29);
    }
    sit.add(shadows);
    // ---- standing: lectern beside the window ----
    const st = new T.Group(); S.add(st); R.standGroup = st;
    const lec = new T.Group(); lec.position.set(1.85, 0, -1.95); lec.rotation.y = .62; st.add(lec);
    add(lec, BOXG(.5, .04, .4), M.dark, 0, .02, 0); add(lec, BOXG(.12, 1.05, .12), M.wood, 0, .55, 0);
    const top = new T.Group(); top.position.set(0, 1.15, .02); top.rotation.x = .85; lec.add(top); R.restStand = top;
    add(top, BOXG(.7, .03, .5), M.wood, 0, 0, 0); add(top, BOXG(.7, .05, .03), M.dark, 0, .03, .25);
    add(st, BOXG(.5, .02, .5), new T.MeshStandardMaterial({ color: 0x2a1a12, roughness: 1 }), 2.2, .01, -1.35);

    // ---- the 3D open book; its two page surfaces carry the HTML pages ----
    R.book = new T.Group(); S.add(R.book);
    const BW = .6, BH = .415; R.bookSize = { w: BW, h: BH };
    add(R.book, Bindings.openCover, M.cover, 0,0,0);
    add(R.book, Bindings.openGilt, M.brass, 0,0,0);
    add(R.book, Bindings.openPages, M.page, 0,0,0);
  }


  // ---------- photographic window views (CC0 panoramas from Poly Haven, graded live for weather and time) ----------
  const PHOTO = { mountains: 'Alps Field', ocean: 'Spiaggia di Mondello', japanese: 'Chinese Garden', cabin: 'Misty Pines', city: 'Canary Wharf', town: 'Piazza San Marco', snowpeaks: 'Snowy Hillside', lake: 'Lakeside' };
  const PHOTO_AZ = 160, PHOTO_TOP = 70, PHOTO_BOT = -40;
  function photoMaterial() {
    return new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, transparent: true, fog: false,
      uniforms: { uMap: { value: null }, uSky: { value: null }, uReplace: { value: 0 }, uBright: { value: 1 }, uTint: { value: new T.Vector3(1, 1, 1) }, uDesat: { value: 0 }, uFog: { value: 0 }, uFogCol: { value: C(0xaabbcc) },
        uFlash: { value: 0 }, uSnow: { value: 0 }, uAutumn: { value: 0 }, uSpring: { value: 0 }, uWet: { value: 0 }, uNight: { value: 0 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vDir; void main(){ vUv=uv; vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D uMap,uSky; uniform float uReplace,uBright,uDesat,uFog,uFlash,uSnow,uAutumn,uSpring,uWet,uNight; uniform vec3 uTint,uFogCol; varying vec2 vUv; varying vec3 vDir;
        void main(){
          vec3 c=texture2D(uMap,vUv).rgb; float sky=texture2D(uSky,vUv).r; float el=vDir.y; float land=1.-sky;
          float lum=dot(c,vec3(.299,.587,.114));
          float gr=clamp((c.g-max(c.r,c.b))*5.,0.,1.)*land;              // foliage
          c=mix(c,vec3(c.g*1.18,c.g*.62,c.b*.45),uAutumn*gr*.85);          // autumn leaves
          c=mix(c,c*vec3(1.02,1.1,.98),uSpring*gr);                        // fresh spring green
          float flr=land*(.45+.55*smoothstep(.06,-.04,el));
          c=mix(c,vec3(.86,.9,.95)*(.72+.35*lum),uSnow*flr*.85);          // snow cover
          c*=1.-uWet*.18*smoothstep(.02,-.08,el)*land;                     // wet ground
          float l2=dot(c,vec3(.299,.587,.114)); c=mix(c,vec3(l2),uDesat);  // overcast / night colour loss
          c*=uTint*uBright;
          c+=land*uWet*vec3(.015,.036,.06)*(1.-lum)*(1.-uNight);
          c+=vec3(.015,.022,.045)*uNight;
          float f=(1.-exp(-uFog*(1.25-smoothstep(0.,.55,abs(el)))*38.))*land;
          c=mix(c,uFogCol,clamp(f,0.,.97));
          c+=vec3(.75,.8,1.)*uFlash*(.25+.6*l2);
          gl_FragColor=vec4(c,1.-sky*uReplace); }`
    });
  }
  function photoDome() {
    const L = PHOTO_AZ * Math.PI / 180, th0 = (90 - PHOTO_TOP) * Math.PI / 180, thL = (PHOTO_TOP - PHOTO_BOT) * Math.PI / 180;
    const g = new T.SphereGeometry(1000, 72, 36, Math.PI * 1.5 - L / 2, L, th0, thL);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); // seen from inside: un-mirror
    const m = new T.Mesh(g, photoMaterial()); m.frustumCulled = false; m.renderOrder = -1; m.visible = false; m.position.y = -45; return m;
  }
  const photoCache = {};
  function loadPhoto(id) {
    if (photoCache[id]) return photoCache[id];
    const L = new T.TextureLoader(), tag = R.q === 'low' ? 'lo' : 'hi', aniso = R.renderer.capabilities.getMaxAnisotropy();
    const ld = url => new Promise((res, rej) => L.load(url, res, undefined, rej));
    return photoCache[id] = Promise.all([ld(`/assets/window/${id}-${tag}.jpg`), ld(`/assets/window/${id}-sky.png`)]).then(([map, sky]) => {
      map.anisotropy = Math.min(8, aniso); map.colorSpace = T.NoColorSpace; sky.colorSpace = T.NoColorSpace; sky.generateMipmaps = false; sky.minFilter = T.LinearFilter;
      return { map, sky };
    }).catch(e => { console.warn('window photo failed', id, e); delete photoCache[id]; return null; });
  }
  function photoReady(id) { return R.photoTex && R.photoTex.id === id; }



  // ---------- room kinds: the study (built above) and extra rooms from /rooms/*.js ----------
  // A kind adds its own group to the shared shell and may replace the fireplace, rug, tint and cameras.
  const flameMaterial = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: { value: 0 }, uOn: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: GLSL_NOISE() + 'uniform float uTime,uOn; varying vec2 vUv; void main(){ vec2 uv=vUv; float n=fbm(vec2(uv.x*4.,uv.y*3.-uTime*2.2)); float shape=(1.-uv.y)*(1.-abs(uv.x-.5)*2.2); float f=smoothstep(.15,.65,n*shape*1.8); vec3 c=mix(vec3(1.,.25,.02),vec3(1.,.85,.4),f); gl_FragColor=vec4(c*f*1.6*uOn,f*uOn); }' });
  function kindList() { return { study: { name: 'Reading study' }, ...Object.fromEntries(Object.entries(window.RoomKinds || {}).filter(([k]) => !k.startsWith('__')).map(([k, v]) => [k, { name: v.name, note: v.note, custom: !!v.custom }])) }; }
  // Register (or replace) a room kind and rebuild it if it was built already — used by the room builder.
  function defineKind(id, def) {
    window.RoomKinds = window.RoomKinds || {}; window.RoomKinds[id] = def;
    const old = R.kinds[id];
    if (old) { R.in.remove(old.group); old.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); delete R.kinds[id]; }
    if (R.kind === id) { R.kind = null; R.kindDef = null; setKind(id); placeBook(); }
  }
  function removeKind(id) { const k = R.kinds[id]; if (k) { R.in.remove(k.group); delete R.kinds[id]; } if (window.RoomKinds) delete window.RoomKinds[id]; if (R.kind === id) { R.kind = null; setKind('study'); placeBook(); } }
  function setKind(id) {
    const defs = window.RoomKinds || {};
    if (id !== 'study' && !defs[id]) id = 'study';
    if (!R.studyRefs) R.studyRefs = { flames: R.flames, fireplace: R.fireplace, firePos: R.fireLight.position.clone(), fireDist: R.fireLight.distance, wall: M.wall.color.clone(), panel: M.panel.color.clone(), floor: M.floor.color.clone() };
    if (R.kind && R.kinds[R.kind]) R.kinds[R.kind].group.visible = false;
    const st = R.studyRefs, lounge = id !== 'study';
    let k = null;
    if (lounge) {
      if (!R.kinds[id]) {
        seed = 4242;
        k = defs[id].build({ T, M, R, add, box: BOXG, tex, rr, rnd, flameMaterial, WIN, Bindings: window.Bindings });
        k.def = defs[id]; R.in.add(k.group); R.kinds[id] = k;
      }
      k = R.kinds[id]; k.group.visible = true;
    }
    R.kind = id; R.kindDef = k;
    R.cat.visible = !lounge;
    selectInterior(lounge ? 'study' : R.studyInterior);
    R.rug.visible = !lounge;
    R.flames = lounge && k.flames ? k.flames : st.flames;
    const f = lounge ? k.def.fire || {} : {};
    R.fireBoost = f.boost ?? 1;
    if (lounge && f.pos) R.fireLight.position.set(...f.pos); else if (lounge) R.fireLight.position.copy(st.firePos);
    R.fireLight.distance = f.distance || st.fireDist;
    const tint = lounge ? k.def.tint || {} : {};
    M.wall.color.set(tint.wall != null ? tint.wall : st.wall); M.panel.color.set(tint.panel != null ? tint.panel : st.panel); M.floor.color.set(tint.floor != null ? tint.floor : st.floor);
    updateAsk();
    invalidateShadows(); R.dirty = true; R.reproject = true;
  }
  // ---------- Ask the Librarian: one object per study interior; the fireplace and custom rooms bring their own (k.ask) ----------
  function buildAsk(S) {
    R.ask = {};
    if (!window.AskObjects) return;
    for (const id of ['study', 'hearth', 'tea', 'alpine', 'reef']) {
      const o = AskObjects.build(id, T); if (!o) continue;
      // by the left wall just past the bookcase, in view from the reading chair's wide camera, turned toward the room
      o.group.position.set(-2.5, 0, .95); o.group.rotation.y = 1.25; o.group.visible = false; S.add(o.group);
      const hit = new T.Mesh(new T.BoxGeometry(.95, 1.5, .85), new T.MeshBasicMaterial({ visible: false })); hit.position.y = .75; o.group.add(hit); o.hit = hit;
      R.ask[id] = o;
    }
  }
  const activeAsk = () => R.kind === 'study' || !R.kind ? (R.ask || {})[R.interior] || null : R.kindDef && R.kindDef.ask || null;
  function updateAsk() { for (const id in R.ask || {}) R.ask[id].group.visible = (R.kind === 'study' || !R.kind) && R.interior === id; R.askEntry = null; window.Ask && Ask.clear('room'); }
  function askPrompt() {
    if (!window.Ask) return; const o = activeAsk();
    if (!o) return Ask.clear('room');
    if (!R.askEntry || R.askEntry.o !== o) { o.group.updateWorldMatrix(true, false); R.askEntry = { id: o.id, o, radius: o.radius, title: o.label, pos: o.group.localToWorld(o.anchor.clone()) }; }
    Ask.update('room', R.camera, R.renderer.domElement, [R.askEntry]);
  }
  function pickAt(clientX, clientY) {
    const k = R.kindDef || R.ledgePick;
    const r = R.renderer.domElement.getBoundingClientRect(), v = new T.Vector2((clientX - r.left) / r.width * 2 - 1, -(clientY - r.top) / r.height * 2 + 1);
    const ray = new T.Raycaster(); ray.setFromCamera(v, R.camera);
    const ask = activeAsk();
    const targets=[...(R.curios?.root.visible ? [...(k?.pick||[]),R.curios.hit] : k?.pick||[]), ...(ask && ask.hit ? [ask.hit] : [])];
    const hit = ray.intersectObjects(targets,false)[0]; if(!hit)return false;
    if (ask && hit.object === ask.hit) { window.Ask && Ask.open(ask.id); return true; }
    if(hit.object===R.curios?.hit){R.curios.activate();return true;}
    k.onPick && k.onPick(hit.object, R.camera.position.clone()); R.dirty = true; return true;
  }

  // ---------- photographic materials (CC0 Poly Haven textures) and models, loaded after the room is visible ----------
  function upgradeRoom() {
    const lo = R.q === 'low', A = window.THREE_ADDONS || {}, rd = R.renderer;
    // soft reflections for wood, brass and leather
    if (A.RoomEnvironment && R.q === 'ultra') { const pm = new T.PMREMGenerator(rd); R.in.environment = pm.fromScene(new A.RoomEnvironment(), .04).texture; pm.dispose(); }
    for (const k in M) if (M[k].isMeshStandardMaterial) M[k].envMapIntensity = .35;
    M.brass.envMapIntensity = 1;
    if (!R.in.environment) M.brass.metalness = .36;
    if (lo) return; // keep the light preset light
    const L = new T.TextureLoader(), aniso = Math.min(4, rd.capabilities.getMaxAnisotropy());
    const tx = (n, srgb, rep) => { const t = L.load(`/assets/tex/${n}.jpg`, () => { R.dirty=true; }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = aniso; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
    const pbr = (mat, n, rep, { color = 0xffffff, map = true, rough = 1, nScale = 1 } = {}) => {
      if (map) { mat.map = tx(n + '_col', true, rep); mat.color.set(color); }
      mat.normalMap = tx(n + '_nor', false, rep); mat.normalScale.set(nScale, nScale);
      mat.roughnessMap = tx(n + '_rough', false, rep); mat.roughness = rough; mat.needsUpdate = true;
    };
    pbr(M.floor, 'floor', [3, 3], { color: 0xc8ad8d, nScale:.7, rough:.82 });
    pbr(M.wall, 'wall', [2.5, 1.5], { color: 0x8faca0 });
    pbr(M.wood, 'wood', [1, 1], { color: 0xe0c0a0 });
    pbr(M.dark, 'dark', [1, 1], { color: 0x9a7a62 });
    pbr(M.curtain, 'velvet', [2, 3], { map: false, nScale: .8 });
    pbr(M.velvet, 'velvet', [2, 2], { map: false });
    pbr(M.cover, 'leather', [1,1], {map:false,nScale:.35,rough:.78});
    pbr(M.leather, 'leather', [1.5, 1.5], { map:false, nScale:.6, rough:.75 });
    pbr(M.stone, 'stone', [1.5, 1], { color: 0xe8dccc });
    // CC0 models: a real potted plant and a mantel clock
    if (!A.GLTFLoader) return;
    const G = new A.GLTFLoader();
    const place = (url, parent, pos, height, ry, done) => G.load(url, g => {
      const o = g.scene, box = new T.Box3().setFromObject(o), sz = box.getSize(new T.Vector3());
      o.scale.setScalar(height / sz.y); const b2 = new T.Box3().setFromObject(o), c = b2.getCenter(new T.Vector3());
      o.position.set(pos[0] - c.x, pos[1] - b2.min.y, pos[2] - c.z); o.rotation.y = ry;
      o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (m.material) m.material.envMapIntensity = .5; } });
      parent.add(o); done && done(o);
      invalidateShadows();
    }, undefined, e => console.warn('model failed', url, e));
    place('/assets/models/potted_plant_04/potted_plant_04.gltf', R.in, [-2.4, 0, -2.5], 1.25, .6, () => { R.plantProc.visible = false; });
    place('/assets/models/mantel_clock_01/mantel_clock_01.gltf', R.fireplace, [.55, 1.42, .05], .32, 0);
  }

  // ---------- building the scene ----------
  function build(container, q) {
    R.motionTime=R.motionFrames=0;
    R.q = q; const hi = q === 'high' || q === 'ultra', lo = q === 'low';
    const rd = new T.WebGLRenderer({ antialias: hi, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    R.maxDpr = Math.min(devicePixelRatio || 1, lo ? .85 : q === 'medium' ? 1 : q === 'ultra' ? 2 : 1.25);
    rd.setPixelRatio(R.maxDpr);
    rd.setSize(container.clientWidth, container.clientHeight); rd.outputColorSpace = T.SRGBColorSpace; rd.toneMapping = T.ACESFilmicToneMapping; rd.toneMappingExposure = 1;
    rd.shadowMap.enabled = !lo; rd.shadowMap.type = T.PCFSoftShadowMap; rd.autoClear = false;
    container.appendChild(rd.domElement); rd.domElement.style.display = 'block';
    { // taps on things in the room (the cat): a short press without dragging
      let down = null;
      rd.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, performance.now()]; });
      rd.domElement.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 8 && performance.now() - down[2] < 500) pickAt(e.clientX, e.clientY); down = null; });
    }
    R.renderer = rd;
    R.camera = new T.PerspectiveCamera(50, container.clientWidth / container.clientHeight, .02, 3000);
    // outside
    const O = new T.Scene(); R.out = O; O.fog = new T.FogExp2(0xaabbcc, .002);
    R.sky = new T.Mesh(new T.SphereGeometry(1500, 48, 24), skyMaterial()); R.sky.frustumCulled = false; R.sky.renderOrder = -2; O.add(R.sky);
    R.dome = photoDome(); O.add(R.dome);
    R.oSun = new T.DirectionalLight(0xffffff, 1.2); O.add(R.oSun); R.oHemi = new T.HemisphereLight(0xbcd4e8, 0x4a5a3a, .6); O.add(R.oHemi);
    R.water = []; R.townWins = []; R.fireflies = {};
    R.rain = makeRain(lo ? 550 : hi ? 6000 : 3500); O.add(R.rain);
    R.snow = makeFlakes(lo ? 420 : hi ? 3500 : 2000, 'snow'); O.add(R.snow);
    R.petals = makeFlakes(lo ? 120 : 700, 'petals'); O.add(R.petals);
    R.leaves = makeFlakes(lo ? 120 : 700, 'leaves'); O.add(R.leaves);
    R.ff = makeFlakes(lo ? 80 : 220, 'fireflies'); O.add(R.ff);
    [R.snow, R.petals, R.leaves, R.ff].forEach(p => p.material.uniforms.uPx.value = rd.getPixelRatio());
    R.birds = makeBirds(); O.add(R.birds);
    R.bolt = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xe8eeff, transparent: true, opacity: 0 })); O.add(R.bolt);
    // inside
    const S = new T.Scene(); R.in = S;
    roomTextures(); roomMaterials(); buildRoom(S);
    R.hemi = new T.HemisphereLight(0xffffff, 0x3a2a1a, .35); S.add(R.hemi);
    R.sun = new T.DirectionalLight(0xffffff, 2); R.sun.castShadow = !lo; R.sun.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024);
    Object.assign(R.sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 40 }); R.sun.shadow.bias = -.0006; R.sun.target.position.set(0, .5, -1); S.add(R.sun, R.sun.target);
    R.winLight = new T.PointLight(0xbcd4e8, 1.2, 9, 1.6); R.winLight.position.set(0, 2.45, -2.65); S.add(R.winLight);
    R.lampLight = new T.PointLight(0xffc98a, 1.6, 4.5, 1.8); R.lampLight.castShadow = q === 'ultra'; R.lampLight.shadow.mapSize.set(512, 512);
    R.lampLight.position.set(0,-.07,.035); R.bulb.add(R.lampLight);
    R.sun.shadow.autoUpdate = R.lampLight.shadow.autoUpdate = false;
    R.fireLight = new T.PointLight(0xff923f, 1.4, 6, 1.6); R.fireLight.position.set(3.12,.62,.2); S.add(R.fireLight);
    buildInteriors(S); selectInterior('study'); buildCurios(S);
    R.cur = params(R.weatherId); R.tgt = R.cur;
    upgradeRoom();
  }

  // ---------- environment state: time of day + weather blended ----------
  function skyAt(time) { // returns base palette for clear sky at a given hour
    const e = Math.sin((time - 6) / 12 * Math.PI); // -1..1 sun height
    const P = [[-1, 0x04060e, 0x0a1020, 0x000000], [-.18, 0x101a38, 0x2a2a48, 0x000000], [-.04, 0x2a3a6a, 0xd0704a, 0xff6a30], [.08, 0x4a6aa0, 0xf2a868, 0xffb070], [.3, 0x3a78c8, 0xb8d4ea, 0xfff0d8], [1, 0x2b66c0, 0xa8cde8, 0xfff6e8]];
    let i = 0; while (i < P.length - 2 && e > P[i + 1][0]) i++;
    const a = P[i], b = P[i + 1], t = clamp((e - a[0]) / (b[0] - a[0]), 0, 1);
    return { e, top: C(a[1]).lerp(C(b[2 - 1]), t), hor: C(a[2]).lerp(C(b[2]), t), sun: C(a[3]).lerp(C(b[3]), t) };
  }
  function params(wid) {
    const w = WEATHER[wid], sc = SCENERY[R.sceneryId] || {};
    const time = w.time != null ? w.time : R.userTime;
    const base = skyAt(time), I = R.intensity;
    const oc = clamp(w.oc * (.4 + .6 * I), 0, 1);
    const grey = C(0x6c7480).lerp(C(0x1a1e26), 1 - clamp(base.e * 3 + .5, 0, 1));
    const top = base.top.clone().lerp(grey, oc * .85), hor = base.hor.clone().lerp(grey.clone().multiplyScalar(1.25), oc * .8);
    const day = clamp(base.e * 4 + .3, 0, 1), night = 1 - clamp(base.e * 5 + .6, 0, 1);
    const az = (time - 12) / 12 * Math.PI; // sun travels from +x (morning) through the window (-z) to -x (evening)
    const sunDir = w.sunAz != null ? new T.Vector3(w.sunAz, Math.max(base.e, .04), -1).normalize() : new T.Vector3(-Math.sin(az) * .9, base.e, -Math.cos(az) * .7 - .3).normalize();
    const moonDir = new T.Vector3(.35, .32 + .2 * night, -1).normalize();
    const space = !!sc.space;
    const precipOK = !space;
    return {
      time, day, night, oc, top: space ? C(0x020205) : top, hor: space ? C(0x06040c) : hor, sunDir, moonDir, sunCol: base.sun.clone(),
      sunAmt: space ? 1 : clamp(base.e * 6 + .2, 0, 1) * (1 - oc * .92), moon: space ? 0 : night * (1 - oc), stars: space ? 1 : (w.stars ? 1 : night * (1 - oc) * .8),
      cloud: space ? 0 : clamp(w.cloud * (.5 + .5 * I), 0, 1), dark: w.dark, fog: space ? 0 : w.fog * (.4 + .6 * I), wind: w.wind * (.5 + .5 * I),
      rain: precipOK && w.precip === 'rain' ? w.rate * I : 0, snow: precipOK && w.precip === 'snow' ? w.rate * I : 0, petals: precipOK && w.precip === 'petals' ? w.rate * I : 0, leaves: precipOK && w.precip === 'leaves' ? w.rate * I : 0,
      glass: w.glass * I, frost: w.frost * I, snowCover: sc.alwaysSnow ? 1 : (w.snow || 0) * clamp(.4 + .6 * I, 0, 1), lightning: !!w.lightning && I > .05,
      birds: w.birds && !space ? 1 : 0, fire: (sc.name === 'Fantasy Landscape' || (night > .5 && !space && w.precip == null)) ? night : 0, foliage: w.foliage, space: space ? 1 : 0
    };
  }
  const MIX_KEYS = ['day', 'night', 'oc', 'sunAmt', 'moon', 'stars', 'cloud', 'dark', 'fog', 'wind', 'rain', 'snow', 'petals', 'leaves', 'glass', 'frost', 'snowCover', 'birds', 'fire', 'space'];
  function blend(a, b, k) {
    const o = { ...b };
    for (const key of MIX_KEYS) o[key] = lerp(a[key], b[key], k);
    for (const key of ['top', 'hor', 'sunCol']) o[key] = a[key].clone().lerp(b[key], k);
    o.sunDir = a.sunDir.clone().lerp(b.sunDir, k).normalize(); o.moonDir = b.moonDir;
    return o;
  }
  let lastSeason = null, lastSnow = -1;
  function applySeason(env) {
    const f = FOLIAGE[env.foliage] || FOLIAGE.summer, snowy = env.snowCover;
    for (const { mat, kind } of R.foliageMats) { const c = C(f[kind]); if (env.foliage === 'spring' && kind === 0) c.set(0x5c9a40); c.lerp(C(0xdde4e6), snowy * .7); mat.color.lerp(c, .08); }
    for (const s of R.snowMats) s.mat.color.copy(s.base).lerp(s.snow, snowy * s.max);
    if (Math.abs(snowy - lastSnow) > .04) { lastSnow = snowy; for (const r of R.ridges) paintRidge(r, snowy); }
  }

  // ---------- per-frame ----------
  let lastT = performance.now();
  const windowFrustum = new T.Frustum(), viewProjection = new T.Matrix4();
  const windowBounds = new T.Box3(new T.Vector3(WIN.x0,WIN.y0,WIN.z-.1),new T.Vector3(WIN.x1,WIN.y1,WIN.z));
  function setRoomRatio(ratio) {
    R.renderer.setPixelRatio(ratio);
    for (const p of [R.snow,R.petals,R.leaves,R.ff]) p.material.uniforms.uPx.value=ratio;
  }
  function moveReader(dt) {
    const {keys,x,z,yaw,pitch} = R.walk;
    const held = (a,b) => Number(keys.has(a) || keys.has(b));
    const right = x + held('KeyD','ArrowRight') - held('KeyA','ArrowLeft');
    const forward = z + held('KeyW','ArrowUp') - held('KeyS','ArrowDown');
    const step = 2.15 * Math.min(dt,.07) / Math.max(1,Math.hypot(right,forward));
    const c = Math.cos(yaw), s = Math.sin(yaw), p = R.camera.position;
    function clear(x,z) {
      if (Math.abs(x)>3.74 || z< -2.5 || z>4.74) return false;
      if (x< -3.3 && z> -2 && z<.8 || Math.abs(x)<2.85 && z>4.28) return false;
      if (R.fireplace.visible && x>3.15 && Math.abs(z-.2)<1.36 || Math.hypot(x+2.4,z+2.55)<.52) return false;
      if (R.kindDef && R.kindDef.block && R.kindDef.block(x,z)) return false;
      { const a = activeAsk(); if (a && a.group.visible !== false && Math.hypot(x - a.group.position.x, z - a.group.position.z) < (a.block || .55)) return false; }
      if (R.mode==='standing') return Math.hypot(x-1.85,z+1.95)>.63;
      return !(Math.abs(x)<1.1 && z< -1.57 || Math.abs(x)<.73 && Math.abs(z+.95)<.68);
    }
    const nx = p.x + (right*c + forward*s)*step, nz = p.z + (right*s - forward*c)*step;
    // Never trap the reader: if the current spot is blocked (e.g. after switching rooms), any step is allowed.
    const free = !clear(p.x,p.z);
    if (free || clear(nx,p.z)) p.x=nx;
    if (free || clear(p.x,nz)) p.z=nz;
    R.look.set(p.x+s*Math.cos(pitch),p.y+Math.sin(pitch),p.z-c*Math.cos(pitch));
  }

  function frame(now) {
    if (!R.on) return; R.frameId = requestAnimationFrame(frame);
    // The page is animated independently in CSS. Leave the GPU free during turns.
    if (document.hidden) return;
    // Reuse the preserved canvas while HTML pages move over it.
    if (R.cb.flipping?.() && !R.walk) {
      if (R.camT) R.camT.t0+=now-lastT;
      R.t0+=now-lastT;
      lastT=now;
      return;
    }
    const busy = R.cb.busy?.();
    const moving = R.walk && (R.walk.changed || R.walk.keys.size || R.walk.x || R.walk.z);
    const active = moving || R.camT;
    if (!active && !R.reproject && !R.dirty && now-lastT < (busy ? 300 : R.q==='low' ? 32 : R.kindDef || R.ledgeCat.petting ? 15 : 32)) return;
    if (moving && R.q !== 'ultra') {
      const elapsed=now-lastT;
      if (elapsed>0 && elapsed<250) {
        R.motionTime+=elapsed;
        if (++R.motionFrames===18) {
          const ratio=R.renderer.getPixelRatio();
          if (R.motionTime>480 && ratio>(R.q==='low' ? .53 : .68)) {
            setRoomRatio(Math.max(R.q==='low' ? .52 : .66,ratio*.8));
            R.reproject=true;
          }
          R.motionTime=R.motionFrames=0;
        }
      }
    } else R.motionTime=R.motionFrames=0;
    const dt = Math.min(.15, (now - lastT) / 1000); lastT = now; const t = (now - R.t0) / 1000;
    // ease toward the target environment (smooth weather / time transitions)
    if (R.cur !== R.tgt) R.cur = now>R.transitionUntil ? R.tgt : blend(R.cur,R.tgt,1-Math.exp(-dt*1.6));
    const E = R.cur;
    // sky
    const su = R.sky.material.uniforms;
    su.uTop.value.copy(E.top); su.uHor.value.copy(E.hor); su.uSunDir.value.copy(E.sunDir); su.uSunCol.value.copy(E.sunCol); su.uSunAmt.value = E.sunAmt;
    su.uMoonDir.value.copy(E.moonDir); su.uMoonAmt.value = E.moon; su.uCloud.value = E.cloud; su.uStars.value = E.stars; su.uTime.value = t; su.uWind.value = .3 + E.wind; su.uSpace.value = E.space;
    const cl = E.top.clone().lerp(C(0xffffff), .55 + .4 * E.day).multiplyScalar(.4 + .6 * Math.max(E.day, .15)); su.uCloudCol.value.copy(cl); su.uCloudDark.value.copy(cl.clone().multiplyScalar(1 - E.dark * .75));
    su.uGround.value.copy(E.hor).multiplyScalar(.5);
    // outdoor lights and fog
    R.out.fog.color.copy(E.hor).lerp(C(0x9aa0a6), E.oc * .5); R.out.fog.density = E.fog;
    R.oSun.position.copy(E.sunDir).multiplyScalar(200); R.oSun.color.copy(E.sunCol); R.oSun.intensity = 1.6 * E.sunAmt + .12 * E.moon;
    R.oHemi.color.copy(E.top).lerp(C(0xffffff), .4); R.oHemi.groundColor.copy(E.hor).multiplyScalar(.4); R.oHemi.intensity = .25 + .75 * E.day;
    // lightning
    if (E.lightning) {
      R.nextBolt -= dt;
      if (R.nextBolt < 0) { R.nextBolt = rr(4, 11); R.flash = 1; R.flashT = 0; const x = rr(-250, 250), z = rr(-250, -450); const pts = []; let y = 260, xx = x; while (y > -3) { pts.push(new T.Vector3(xx, y, z)); y -= rr(8, 24); xx += rr(-14, 14); } R.bolt.geometry.setFromPoints(pts); R.bolt.material.opacity = 1; window.RoomAudio && RoomAudio.thunder(Math.abs(z) / 500); R.cb.flash && R.cb.flash(); }
    }
    if (R.flash > 0) { R.flashT += dt; R.flash = Math.max(0, 1 - R.flashT * 3.5) * (R.flashT > .12 && R.flashT < .2 ? .3 : 1); R.bolt.material.opacity = R.flash; }
    su.uFlash.value = R.flash;
    // particles
    const wind = E.wind;
    R.rain.material.uniforms.uTime.value = t; R.rain.material.uniforms.uWind.value = wind * .5; R.rain.material.uniforms.uAlpha.value = clamp(E.rain, 0, 1.4) * (R.dome.visible ? .5 : 1); R.rain.visible = E.rain > .01;
    R.rain.geometry.setDrawRange(0, Math.floor(R.rain.geometry.attributes.position.count * clamp(E.rain, 0, 1)));
    for (const [p, v] of [[R.snow, E.snow], [R.petals, E.petals], [R.leaves, E.leaves], [R.ff, E.fire]]) { const u = p.material.uniforms; u.uTime.value = t; u.uWind.value = wind; u.uAlpha.value = clamp(v, 0, 1); p.visible = v > .01; p.geometry.setDrawRange(0, Math.floor(p.geometry.attributes.position.count * clamp(v, .05, 1))); }
    R.rain.material.uniforms.uCol.value.setScalar(.45 + .5 * E.day);
    // water and animated scenery
    for (const w of R.water) { const u = w.material.uniforms; u.uTime.value = t; u.uSky.value.copy(E.hor).lerp(E.top, .3); u.uSunDir.value.copy(E.sunDir); u.uSunCol.value.copy(E.sunCol); u.uSunAmt.value = E.sunAmt + E.moon * .3; u.uFogCol.value.copy(R.out.fog.color); u.uFogDen.value = E.fog; u.uWind.value = wind; u.uDeep.value.copy(w.userData.deep || (w.userData.deep = u.uDeep.value.clone())).multiplyScalar(.3 + .7 * Math.max(E.day, .1)); }
    for (const fn of R.animated) fn(t, E);
    if (R.fantasyMoon) R.fantasyMoon.material.color.setScalar(.5 + .6 * E.night);
    applySeason(E);
    if (R.dome.visible) { // grade the photograph for weather and time
      const u = R.dome.material.uniforms, low = 1 - E.day;
      u.uReplace.value = clamp(1 - (1 - clamp(E.oc * 1.5 + E.fog * 25, 0, 1)) * clamp((E.day - .82) / .18, 0, 1), 0, 1);
      u.uBright.value = Math.max(.1 + .14 * E.moon, Math.pow(E.day, .6) * (1 - E.oc * .22) * (1 - E.dark * .19) * (1 - .18 * low) + .04) + R.flash * .15;
      const warm = E.sunCol.clone(), k = clamp(low * 1.6, 0, 1) * (1 - E.oc) * E.sunAmt * .55;
      const nt = new T.Vector3(.55, .68, 1).lerp(new T.Vector3(1, 1, 1), clamp(E.day * 1.3, 0, 1));
      u.uTint.value.set(lerp(nt.x, warm.r * 1.35, k), lerp(nt.y, warm.g * 1.2, k), lerp(nt.z, warm.b * 1.05, k));
      u.uDesat.value = clamp(E.oc * .23 + E.night * .55 + E.fog * 3, 0, .85);
      u.uFog.value = E.fog > .025 ? E.fog : E.fog * .42; u.uFogCol.value.copy(R.out.fog.color);
      u.uFlash.value = R.flash; u.uSnow.value = E.snowCover; u.uWet.value = clamp(E.rain, 0, 1);
      u.uAutumn.value = lerp(u.uAutumn.value, E.foliage === 'autumn' ? 1 : 0, .05); u.uSpring.value = lerp(u.uSpring.value, E.foliage === 'spring' ? 1 : 0, .05);
      u.uNight.value = E.night;
    }
    // inside: daylight through the window, lamp, fire
    const outB = Math.max(E.day * (1 - E.oc * .55), .02 + E.moon * .05);
    R.sun.position.copy(E.sunDir).multiplyScalar(20).add(R.sun.target.position); R.sun.color.copy(E.sunCol); R.sun.intensity = 3 * E.sunAmt * (E.sunDir.y > 0 ? 1 : 0) + R.flash * 3;
    // The shadow camera retains the sun position from the last rendered map.
    if (R.sun.castShadow && R.sun.shadow.camera.position.distanceToSquared(R.sun.position) > .0001) R.sun.shadow.needsUpdate = true;
    R.winLight.color.copy(E.hor).lerp(E.top, .3).lerp(C(0xffffff), .3); R.winLight.intensity = (2.2 * outB + R.flash * 4) * R.light;
    // at night the lamp's light bounces off the walls: keep a warm, low fill so the room never sinks into black
    R.hemi.intensity = (.32 + .53 * outB) * R.light; R.hemi.color.copy(E.hor).lerp(C(0xffffff), .5).lerp(C(0xffd2a8), (1 - Math.min(1, outB * 2.5)) * .55);
    if (R.kind==='fireplace') {
      R.hemi.color.set(0xffebd2);
      R.hemi.groundColor.set(0xab7860);
      R.hemi.intensity=(.88+.32*outB)*R.light;
    } else R.hemi.groundColor.set(0x3a2a1a);
    const lampOn = R.lamp ? 1 : 0; R.lampLight.intensity = lampOn * (.63 + .45 * (1 - outB)) * R.light; R.bulb.material.color.setScalar(lampOn ? 1.4 : .25); R.shade.material.emissiveIntensity = lampOn * .9;
    R.curios?.tick(t,dt);
    if (R.cat.visible) {
      R.ledgeCat.tick(t,dt);
      if (R.ledgeCat.petting) R.dirty=true;
    }
    if (R.kindDef && R.kindDef.tick && R.kindDef.tick(t, dt)) R.dirty = true;
    const fireOn = R.fire ? 1 : 0; R.fireLight.intensity = fireOn * (1.1 + Math.sin(t * 9) * .2 + Math.sin(t * 13.7) * .15) * R.light * R.fireBoost; R.flames.material.uniforms.uTime.value = t; R.flames.material.uniforms.uOn.value = fireOn;
    R.glass.visible = (R.interior==='study'||R.interior==='tea') && (E.glass > .001 || E.frost > .001);
    if (R.interior==='reef') {
      R.sun.intensity=0; R.winLight.color.set(0x47eaff); R.winLight.intensity=2.5*R.light;
      R.hemi.color.set(0x76ceff);
      R.deepWater.uniforms.clock.value=t;
      R.fish.forEach((fish,i)=>{
        const a=t*(.13+.02*(i%4))+i*2.4;
        fish.position.x=1.23*Math.sin(a);
        fish.position.y=1.15+(i%9<4 ? i%4*.058 : .36+(i%9-4)*.31)+.048*Math.sin(t+i);
        fish.rotation.y=Math.atan2(.09*Math.sin(a),Math.cos(a))+.18*Math.sin(t*6+i);
      });
    } else if (R.interior==='hearth') {
      R.sun.intensity=0; R.winLight.intensity=0;
      R.hemi.color.set(0xffc898);
    }
    const gu = R.glass.material.uniforms; gu.uTime.value = t; gu.uRain.value = E.glass; gu.uFrost.value = E.frost;
    R.renderer.toneMappingExposure = .95 + (1 - outB) * .25;
    // camera
    const moved = moving || R.camT || R.reproject;
    if (moved) {
      const narrow=!R.walk && R.camera.aspect<.95, phone=narrow && R.layout==='front';
      R.cat.position.x = phone ? .265 : narrow ? .135 : .57;
      R.cat.scale.setScalar(narrow && !phone ? .49 : .84);
      if(R.curios){
        R.curios.root.position.x=phone ? -.32 : narrow ? -.19 : -.46;
        R.curios.root.scale.setScalar(phone ? 1.18 : narrow ? .58 : .85);
      }
    }
    if (R.walk && moved) { R.walk.changed=false; moveReader(dt); }
    if (R.camT) { const k = Math.min(1, (now - R.camT.t0) / 900), e = 1 - Math.pow(1 - k, 3); R.camera.position.lerpVectors(R.camT.p0, R.camT.p1, e); R.look.lerpVectors(R.camT.l0, R.camT.l1, e); if (k >= 1) R.camT = null; }
    const rd = R.renderer;
    if (moved) {
      R.camera.lookAt(R.look);
      R.camera.updateMatrixWorld();
      askPrompt();
      R.reproject = false;
      const nearSide = R.camera.position.x < (R.q==='low' ? -2.5 : -1.25);
      R.sideBooks.geometry = nearSide ? Bindings.folio : Bindings.distant;
      R.sideBooks.material = nearSide ? Bindings.material : Bindings.farMaterial;
      const close = R.camera.position.z > (R.q==='low' ? 3.5 : 2.6);
      for (const books of R.rearBooks) {
        books.geometry = close ? Bindings.folio : Bindings.distant;
        books.material = close ? Bindings.material : Bindings.farMaterial;
      }
      if (R.walk) {
        R.windowVisible = windowFrustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(R.camera.projectionMatrix,R.camera.matrixWorldInverse)).intersectsBox(windowBounds);
      } else {
        // Only shade the outdoor scene through the visible window.
        const box = new T.Box3().setFromObject(R.glass);
        box.applyMatrix4(new T.Matrix4().multiplyMatrices(R.camera.projectionMatrix, R.camera.matrixWorldInverse));
        const w = rd.domElement.clientWidth/2, h = rd.domElement.clientHeight/2;
        const x = Math.max(0, Math.floor((box.min.x+1)*w)-4), y = Math.max(0, Math.floor((box.min.y+1)*h)-4);
        rd.setScissor(x, y, Math.max(0, Math.ceil((box.max.x+1)*w)+4-x), Math.max(0, Math.ceil((box.max.y+1)*h)+4-y));
      }
      // Frame the garden gate and tiled roof in the narrow view above the desk.
      const garden = !R.walk && R.sceneryId === 'japanese' && R.mode === 'sitting' && R.layout === 'eye';
      R.dome.rotation.y = garden ? .32 : 0;
      const balcony = !R.walk && R.interior==='alpine' && R.mode==='sitting' && R.layout==='eye';
      R.dome.position.y = balcony ? -510 : garden ? -340 : -85;
      R.cb.frame?.(t);
    }
    // Preserve the desk while the window animates. Refresh everything for
    // camera changes, assets, weather transitions and lightning.
    const partial = R.interior!=='alpine' && !moved && !R.walk && !R.dirty && !R.flash && !R.wasFlash &&
      (R.layout==='eye' || R.layout==='front') && now>R.transitionUntil && now-R.lastFull<800;
    R.wasFlash=R.flash;
    if (!partial) { R.lastFull=now; R.dirty=false; }
    rd.setScissorTest(partial);
    rd.clear();
    rd.setScissorTest(!R.walk && R.interior!=='alpine');
    if (R.interior!=='reef' && R.interior!=='hearth' && (!R.walk || R.windowVisible || R.interior==='alpine')) rd.render(R.out, R.camera);
    rd.setScissorTest(partial);
    rd.clearDepth(); rd.render(R.in, R.camera);
    rd.setScissorTest(false);
  }

  // ---------- reading positions and camera layouts ----------
  const CAMS = {
    sitting: { eye: [[0, 1.27, -1.38], [0, .82, -2.28], 52], shoulder: [[.62, 1.62, -.55], [-.05, .86, -2.3], 50], wide: [[2.55, 1.7, 1.28], [-1.15, 1.28, -1.58], 56], front: [[0, 1.25, -.6], [0, 1.05, -3], 62] },
    standing: { eye: [[1.78, 1.68, -1.42], [1.42, 1.08, -2.12], 52], shoulder: [[2.5, 1.95, -.65], [1.1, 1.12, -2.4], 50], wide: [[-1.6, 1.8, 1.4], [1.1, 1.3, -2.5], 52], front: [[.3, 1.5, -.8], [.1, 1.3, -3], 62] }
  };
  function invalidateShadows() {
    R.dirty=true; R.sun.shadow.needsUpdate = R.lampLight.shadow.needsUpdate = true;
  }
  function placeBook() {
    invalidateShadows();
    const rest = R.mode === 'sitting' ? R.restSit : R.restStand; rest.updateMatrixWorld(true);
    rest.add(R.book); R.book.position.set(0, .02, -.02); R.book.rotation.set(0, 0, 0);
    R.sitGroup.visible = R.mode === 'sitting'; R.standGroup.visible = R.mode === 'standing';
    R.book.visible = R.layout !== 'front'; R.restSit.visible = R.restStand.visible = R.layout !== 'front';
    if (R.chair) R.chair.visible = R.layout !== 'front'; // the camera sits in the reader's chair in the front and window views
  }
  function setCamera(animate) {
    const ko = R.kindDef && R.kindDef.def.cams && R.kindDef.def.cams[R.mode] && R.kindDef.def.cams[R.mode][R.layout];
    const [p, l, fov] = ko || CAMS[R.mode][R.layout] || CAMS[R.mode].eye;
    let p1 = new T.Vector3(...p), l1 = new T.Vector3(...l);
    if (R.layout==='front' && R.camera.aspect<.95 && !ko) {
      // Keep the windowsill above the single page in portrait.
      p1.set(0,1.25,-.6); l1.set(0,.47,-3);
    }
    if (R.layout === 'eye') { // sit or stand squarely in front of the open book, with the window above it
      R.book.updateMatrixWorld(true); const c = new T.Vector3(0, .03, 0).applyMatrix4(R.book.matrixWorld);
      const n = new T.Vector3(0, 1, 0).transformDirection(R.book.matrixWorld);
      const asp = R.camera.aspect, dist = asp < 1 ? 1.1 : asp < 1.4 ? .9 : .8;
      if (R.mode === 'standing') { const h = new T.Vector3(n.x, 0, n.z).normalize(); p1 = c.clone().addScaledVector(h, dist * 1.3).add(new T.Vector3(0, .4, 0)); l1 = c.clone().addScaledVector(h, -.3).add(new T.Vector3(0, .1, 0)); }
      else { p1 = c.clone().addScaledVector(n, dist).add(new T.Vector3(0, .04, 0)); l1 = c.clone().add(new T.Vector3(0, .1, 0)); }
    }
    R.camera.fov = fov; R.camera.updateProjectionMatrix();
    if (!R.look) R.look = l1.clone();
    if (animate) R.camT = { t0: performance.now(), p0: R.camera.position.clone(), p1, l0: R.look.clone(), l1 }; else { R.camera.position.copy(p1); R.look.copy(l1); }
  }
  function showScenery(id) {
    if (!SCENERY[id]) id = 'mountains';
    R.sceneryId = id; R.reproject = true;
    const usePhoto = R.photo && PHOTO[id];
    if (usePhoto && !photoReady(id)) {
      const want = id;
      loadPhoto(id).then(tex => { if (!tex || R.sceneryId !== want || !R.photo) { if (!tex && R.sceneryId === want) showPainted(want); return; } R.photoTex = { id: want, ...tex }; showScenery(want); });
      // Keep the previous background or sky until the photograph arrives.
      return;
    }
    if (usePhoto) {
      const u = R.dome.material.uniforms; u.uMap.value = R.photoTex.map; u.uSky.value = R.photoTex.sky; R.dome.visible = true;
      for (const k in R.sceneries) R.sceneries[k].visible = false;
      R.animated = (R.birdAnim || []).slice(); R.water = [];
      return;
    }
    showPainted(id);
  }
  function showPainted(id) {
    R.dome.visible = false;
    for (const k in R.sceneries) R.sceneries[k].visible = k === id;
    if (!R.sceneries[id]) { seed = 1000 + Object.keys(SCENERY).indexOf(id) * 77; const G = new T.Group(); R.out.add(G); const fa = R.animated.length, wa = R.water.length; SCENERY[id].build(G); R.sceneries[id] = G; G.userData.anim = R.animated.splice(fa); G.userData.water = R.water.splice(wa); }
    // only the visible scenery animates
    R.animated = R.sceneries[id].userData.anim.concat(R.birdAnim || []); R.water = R.sceneries[id].userData.water;
  }

  // ---------- public API ----------
  window.Room = {
    WEATHER, SCENERY, CAMS, PHOTO, get KINDS() { return kindList(); }, defineKind, removeKind, get kind() { return R.kind; }, pick: pickAt, get cat() { return R.kindDef ? R.kindDef.cat : R.ledgeCat; },
    init(container, opts = {}) {
      if (R.renderer) return;
      build(container, opts.quality || 'high'); if (opts.photo != null) R.photo = !!opts.photo;
      R.birdAnim = R.animated.splice(0); // birds (created first) stay animated for every scenery
      R.cb = opts.cb || {};
      showScenery(opts.scenery || R.sceneryId); placeBook(); setCamera(false);
    },
    enterStudy() {
      if (!R.on || R.cb.flipping?.()) return;
      // Approach over the chair, landing at the reader's chosen camera.
      const standing = R.mode==='standing';
      R.camera.position.set(standing ? 2.6 : 1.25, 2.15, .65);
      R.look.set(standing ? 1.7 : 0, 1.08, -2.25);
      setCamera(true);
      R.camT.entry=true;
    },
    finishEntry() {
      if (!R.camT?.entry) return;
      R.camT=null; setCamera(false); R.reproject=true;
    },
    walk(input, pages) {
      R.walk=input; R.camT=null; R.reproject=true;
      if (input) {
        // Bake the visible text once so the pages can be occluded by furniture.
        const print = tex(1040,720,g=>{
          g.fillStyle='#'+M.page.color.getHexString();g.fillRect(0,0,1040,720);
          g.fillStyle=M.page.color.g<.1?'#ece0bf':'#302319'; g.font='17px Georgia';
          pages.forEach((text,i)=>{
            let line='',y=72;
            for (const word of text.split(/\s+/)) {
              if (g.measureText(line+word).width>422) {
                g.fillText(line,49+i*520,y); y+=22; line='';
                if (y>670) return;
              }
              line+=word+' ';
            }
            g.fillText(line,49+i*520,y);
          });
        });
        R.paperColor=M.page.color.clone(); M.page.color.set(0xffffff);
        M.page.map=print;
        const ws = (R.kindDef && R.kindDef.def.walkStart) || { pos: [1.5, 1.58, 1.18] }; // each room has its own clear starting spot
        R.camera.position.set(...ws.pos); if (ws.yaw != null) input.yaw = ws.yaw;
        R.camera.fov=ws.fov || 68; R.camera.updateProjectionMatrix();
        R.book.visible=R.restSit.visible=R.restStand.visible=true;
        invalidateShadows();
      } else {
        if (R.renderer.getPixelRatio() !== R.maxDpr) setRoomRatio(R.maxDpr);
        M.page.color.copy(R.paperColor); M.page.map.dispose(); M.page.map=R.blankPaper;
        placeBook(); setCamera(false);
      }
    },
    get ready() { return !!R.renderer; },
    start() { if (R.on || !R.renderer) return; R.on = true; R.reproject = true; lastT = performance.now(); R.frameId = requestAnimationFrame(frame); },
    stop() { R.on = false; cancelAnimationFrame(R.frameId); window.Ask && Ask.clear('room'); },
    resize() { const c = R.renderer && R.renderer.domElement.parentElement; if (!c || !c.clientWidth || !c.clientHeight) return; R.reproject = true; R.renderer.setSize(c.clientWidth, c.clientHeight); R.camera.aspect = c.clientWidth / c.clientHeight; R.camera.updateProjectionMatrix(); if (!R.walk && !R.camT) setCamera(false); },
    set(s) {
      R.dirty=true;
      let env = false, cam = false;
      if (s.mode && s.mode !== R.mode) { R.mode = s.mode; cam = true; }
      if (s.layout && s.layout !== R.layout) { R.layout = s.layout; cam = true; }
      if (s.weather && WEATHER[s.weather]) { R.weatherId = s.weather; env = true; }
      if (s.scenery && SCENERY[s.scenery] && s.scenery !== R.sceneryId) { showScenery(s.scenery); env = true; }
      if (s.time != null) { R.userTime = s.time; env = true; }
      if (s.intensity != null) { R.intensity = s.intensity; env = true; }
      if (s.photo != null && !!s.photo !== R.photo) { R.photo = !!s.photo; showScenery(R.sceneryId); }
      if (s.kind && s.kind !== R.kind) { setKind(s.kind); cam = true; }
      if (s.light != null) R.light = s.light;
      if (s.lamp != null) R.lamp = s.lamp;
      if (s.interior) {
        R.studyInterior=s.interior;
        if (R.kind==='study' && s.interior!==R.interior) selectInterior(s.interior);
      }
      if (s.fire != null) R.fireSetting=s.fire;
      R.fire = R.fireSetting && R.interior!=='reef' && R.interior!=='alpine';
      if (cam) { placeBook(); setCamera(true); }
      if (env) { R.tgt = params(R.weatherId); R.transitionUntil=performance.now()+2700; }
      return this.env();
    },
    env() { const w = WEATHER[R.weatherId], sc = SCENERY[R.sceneryId]; return { weather: R.weatherId, scenery: R.sceneryId, time: R.tgt.time, timeLocked: w.time != null, night: R.tgt.night, photo: !!PHOTO[R.sceneryId], photoName: PHOTO[R.sceneryId] || '', note: sc.space && (w.precip || w.lightning || w.fog > .01) ? 'In space, the weather shows only on the window glass and in the light.' : '' }; },
    snap() { R.transitionUntil=0; R.cur = R.tgt; },
    // the 4 screen-space corners of the open book's page area: TL, TR, BR, BL
    bookCorners() {
      if (!R.book.visible) return null;
      const { w, h } = R.bookSize, y = .032; R.book.updateMatrixWorld(true);
      const c = R.renderer.domElement, W = c.clientWidth, H = c.clientHeight, out = [];
      for (const [x, z] of [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]) {
        const v = new T.Vector3(x, y, z).applyMatrix4(R.book.matrixWorld).project(R.camera);
        if (v.z > 1 || v.z < -1) return null; out.push([(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]);
      }
      return out;
    },
    // A CSS matrix3d that maps an element of pw x ph CSS pixels onto the open pages, z (CSS px) rising off the paper.
    bookMatrix(pw, ph) {
      if (!R.book.visible || !R.renderer) return null;
      const { w, h } = R.bookSize, c = R.renderer.domElement, W = c.clientWidth, H = c.clientHeight;
      R.book.updateMatrixWorld(true); R.camera.updateMatrixWorld(); R.camera.matrixWorldInverse.copy(R.camera.matrixWorld).invert();
      const S = new T.Matrix4().set(w / pw, 0, 0, -w / 2, 0, 0, w / pw, .032, 0, h / ph, 0, -h / 2, 0, 0, 0, 1);
      const V = new T.Matrix4().set(W / 2, 0, 0, W / 2, 0, -H / 2, 0, H / 2, 0, 0, -1, 0, 0, 0, 0, 1);
      const M = new T.Matrix4().multiplyMatrices(V, R.camera.projectionMatrix).multiply(R.camera.matrixWorldInverse).multiply(R.book.matrixWorld).multiply(S);
      const e = M.elements; // reject if any corner is behind the camera
      for (const [x, y] of [[0, 0], [pw, 0], [pw, ph], [0, ph]]) if (e[3] * x + e[7] * y + e[15] <= 0) return null;
      return e;
    },
    setBookLook(paper, cover) { R.dirty=true; if (paper) M.page.color.set(paper); if (cover) M.cover.color.set(cover); },
    ambience() { // levels for the sound engine, from weather + scenery + room
      const w = WEATHER[R.weatherId], sc = SCENERY[R.sceneryId], E = R.tgt, s = { ...w.sound };
      const I = R.intensity;
      for (const k in s) s[k] *= (.35 + .65 * I);
      if (sc.space) { delete s.rain; delete s.forest; delete s.insects; delete s.waves; s.wind = (s.wind || 0) * .2; }
      if (sc.water && (R.sceneryId === 'ocean')) s.waves = Math.max(s.waves || 0, .55);
      if (['cabin', 'lake', 'japanese', 'mountains'].includes(R.sceneryId) && E.day > .3 && !w.precip) s.forest = Math.max(s.forest || 0, .35);
      if (E.night > .6 && !w.precip && !sc.space && R.sceneryId !== 'city' && R.sceneryId !== 'snowpeaks') s.insects = Math.max(s.insects || 0, .4);
      if (R.sceneryId === 'snowpeaks') s.storm = Math.max(s.storm || 0, w.precip ? .4 : .12);
      if (R.interior==='reef') return {waves:.3};
      if (R.fire) s.fire = R.kind === 'study' ? .55 : .85;
      return s;
    },
    _R: R
  };
})();
