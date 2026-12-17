// Infinite Library — 3D world (Three.js r152). Exposes window.World.
(function () {
  'use strict';
  const T = THREE;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const ROOMS = window.IL_ROOMS, BOOKS = window.IL_BOOKS;
  const WINGS = ROOMS.slice(1); // 9 wings around the hall
  const HR = 18;               // hall radius
  const COR0 = HR - 1, COR1 = 32.5, CORW = 2.6; // corridor along-range & half width
  const W0 = 32, W1 = 58, WW = 7;               // wing along-range & half width
  const WING_H = 13;           // wing wall height (vault on top)
  const GAL = [0, 8, 16];      // hall gallery floor heights
  const EYE = 1.7;

  const QUALITY = {
    low:    { dpr: 0.8, shadows: false, dust: 220,  lights: false, env: false, aa: false, post: false, tex: 1, bump: false },
    medium: { dpr: 1.0, shadows: false,  dust: 1400, lights: true,  env: true,  aa: true,  post: true,  tex: 1, bump: true, samples: 0, bloom: .35 },
    high:   { dpr: 1.5, shadows: true,   dust: 3000, lights: true,  env: true,  aa: true,  post: true,  tex: 2, bump: true, samples: 0, bloom: .45, shadowMap: 2048 },
    ultra:  { dpr: 2.0, shadows: true,   dust: 4500, lights: true,  env: true,  aa: true,  post: true,  tex: 2, bump: true, samples: 4, bloom: .5, shadowMap: 4096 }
  };

  // ---------- small utilities ----------
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rnd();
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const wingAngle = i => i * (Math.PI * 2 / WINGS.length);
  function toWorld(i, along, lat, y) { // wing-local → world
    const a = wingAngle(i), s = Math.sin(a), c = Math.cos(a);
    return new T.Vector3(along * s + lat * c, y || 0, along * c - lat * s);
  }
  function toLocal(i, x, z) {
    const a = wingAngle(i), s = Math.sin(a), c = Math.cos(a);
    return { along: x * s + z * c, lat: x * c - z * s };
  }
  const yawFacing = (dx, dz) => Math.atan2(-dx, -dz);

  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  function noise(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,240,220'},${rr(0, a)})`; g.fillRect(rnd() * w, rnd() * h, rr(1, 3), rr(1, 3)); } }

  // ---------- textures ----------
  const TEX = {};
  function makeTextures() {
    seed = 11;
    const TS = W.texScale || 1;
    TEX.wood = canvasTex(512 * TS, 512 * TS, (g, w, h) => {
      const rows = 8;
      for (let r = 0; r < rows; r++) {
        let x = -rr(0, 200);
        while (x < w) {
          const len = rr(160, 340), l = rr(22, 34);
          g.fillStyle = `hsl(${rr(22, 30)},${rr(38, 50)}%,${l}%)`; g.fillRect(x, r * h / rows, len, h / rows);
          for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(30,15,5,${rr(.05, .18)})`; g.beginPath(); const yy = r * h / rows + rr(2, h / rows - 2); g.moveTo(x, yy); g.bezierCurveTo(x + len * .3, yy + rr(-3, 3), x + len * .6, yy + rr(-3, 3), x + len, yy); g.stroke(); }
          g.fillStyle = 'rgba(10,5,0,.55)'; g.fillRect(x, r * h / rows, 2, h / rows);
          x += len;
        }
        g.fillStyle = 'rgba(10,5,0,.6)'; g.fillRect(0, r * h / rows, w, 2);
      }
      noise(g, w, h, 3000, .08);
    }, [6, 6]);
    TEX.marble = canvasTex(1024 * TS, 1024 * TS, (g, w, h) => {
      g.scale(TS, TS); w /= TS; h /= TS;
      const cx = w / 2, cy = h / 2;
      g.fillStyle = '#cfc4b0'; g.fillRect(0, 0, w, h);
      const rings = [[500,'#413737'], [470,'#c49c5a'], [466,'#dad1bf'], [356,'#b18c4e'], [352,'#283442'], [296,'#b18c4e'], [292,'#e5dbc6'], [208,'#5a4439'], [201,'#d2ad63'], [196,'#36404a'], [148,'#b88d55'], [143,'#d4c6a8']];
      rings.forEach(([r, c]) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); });
      g.strokeStyle = 'rgba(60,40,20,.35)'; g.lineWidth = 2;
      for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 250, cy + Math.sin(a) * 250); g.lineTo(cx + Math.cos(a) * 345, cy + Math.sin(a) * 345); g.stroke(); }
      g.save(); g.translate(cx, cy);
      for (let i = 0; i < 72; i++) {
        g.rotate(Math.PI / 36);
        g.strokeStyle = '#c39a57'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(-14, 324); g.lineTo(0, 301); g.lineTo(14, 324); g.lineTo(0, 347); g.closePath(); g.stroke();
        g.fillStyle = '#f4da96'; g.beginPath(); g.arc(0, 324, 3, 0, 7); g.fill();
        if (i % 4 === 0) {
          g.fillStyle = '#453a38'; g.beginPath(); g.moveTo(0, 366); g.lineTo(15, 415); g.lineTo(0, 456); g.lineTo(-15, 415); g.closePath(); g.fill();
        }
      }
      g.restore();
      g.save(); g.translate(cx, cy);
      for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillStyle = i % 2 ? '#8b6a3e' : '#c8a870'; g.beginPath(); g.moveTo(0, 0); g.lineTo(14, 100); g.lineTo(0, 108); g.lineTo(-14, 100); g.fill(); }
      g.restore();
      for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(90,70,50,${rr(.03, .1)})`; g.lineWidth = rr(.5, 2); g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rr(-80, 80); y += rr(-80, 80); g.lineTo(x, y); } g.stroke(); }
      const shade = g.createRadialGradient(cx, cy, 120, cx, cy, 512);
      shade.addColorStop(0, '#140f0bba'); shade.addColorStop(.12, '#140f0b00');
      shade.addColorStop(.7, '#140f0b00'); shade.addColorStop(1, '#140f0bc0');
      g.fillStyle = shade; g.fillRect(0, 0, w, h);
      noise(g, w, h, 6000, .05);
    });
    TEX.stone = canvasTex(512 * TS, 512 * TS, (g, w, h) => {
      g.fillStyle = '#4a4034'; g.fillRect(0, 0, w, h);
      const rows = 8, bw = w / 4, bh = h / rows, m = 3 * TS;
      for (let r = 0; r < rows; r++) {
        const off = r % 2 ? bw / 2 : 0;
        for (let x = -off; x < w; x += bw) { const gr = g.createLinearGradient(0, r * bh, 0, r * bh + bh); const l = rr(36, 46); gr.addColorStop(0, `hsl(34,14%,${l + 4}%)`); gr.addColorStop(1, `hsl(34,14%,${l - 5}%)`); g.fillStyle = gr; g.fillRect(x + m, r * bh + m, bw - 2 * m, bh - 2 * m); }
      }
      noise(g, w, h, 9000 * TS * TS, .1);
    }, [4, 4]);
    TEX.plaster = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#4a3c2e'; g.fillRect(0, 0, w, h); noise(g, w, h, 4000, .06); }, [6, 6]);
    TEX.pages = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#efe4cc'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(120,100,70,${rr(.05, .2)})`; g.fillRect(0, y, w, 1); } });
    TEX.sky = canvasTex(1024, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#101b3b'); gr.addColorStop(.65, '#3a6383'); gr.addColorStop(1, '#f2b675');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff7da';
      for (let i = 0; i < 800; i++) { g.globalAlpha = rr(.2, .9); g.fillRect(rnd() * w, rnd() * h, 1.2, 1.2); }
    });
    TEX.glass = canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = '#1a1208'; g.fillRect(0, 0, w, h);
      const cols = ['#4975a4', '#91c4d1', '#e7bb71', '#5584a3', '#ba5242', '#ffe5a6'];
      for (let y = 0; y < h; y += 24) for (let x = 0; x <= w; x += 24) {
        g.save(); g.translate(x + (y % 48 ? 12 : 0), y); g.scale(1, 2); g.rotate(Math.PI / 4);
        g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fillRect(-7.8, -7.8, 15.6, 15.6); g.restore();
      }
      g.strokeStyle = '#161118'; g.lineWidth = 7;
      for (const x of [64, 128, 192]) { g.beginPath(); g.moveTo(x, 260); g.lineTo(x, h); g.stroke(); }
      g.translate(w / 2, 222); g.fillStyle = '#364976';
      g.beginPath(); g.arc(0, 0, 81, 0, 7); g.fill(); g.stroke();
      g.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        g.rotate(Math.PI / 6); g.fillStyle = i % 2 ? '#e79053' : '#ffeead';
        g.beginPath(); g.ellipse(0, 45, 11, 30, 0, 0, 7); g.fill(); g.stroke();
      }
      g.fillStyle = '#ffdc8a'; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.stroke();
    });
    TEX.dust = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(.4, 'rgba(255,230,190,.35)'); gr.addColorStop(1, 'rgba(255,220,180,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  }

  function coverCanvas(b, room) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 360;
    const g = c.getContext('2d');
    const col = new T.Color(room.color); const hsl = {}; col.getHSL(hsl);
    const base = `hsl(${hsl.h * 360},${Math.min(45, hsl.s * 100)}%,${16 + (parseInt(b.id) % 5) * 2}%)`;
    g.fillStyle = base; g.fillRect(0, 0, 256, 360);
    const gr = g.createLinearGradient(0, 0, 256, 360); gr.addColorStop(0, 'rgba(255,230,180,.10)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 360);
    g.strokeStyle = '#d8b46a'; g.lineWidth = 3; g.strokeRect(14, 14, 228, 332); g.lineWidth = 1; g.strokeRect(22, 22, 212, 316);
    g.fillStyle = '#d8b46a'; g.beginPath(); g.arc(128, 252, 16, 0, 7); g.fill(); g.fillStyle = base; g.beginPath(); g.arc(128, 252, 10, 0, 7); g.fill();
    g.fillStyle = '#f2e2bc'; g.textAlign = 'center';
    const words = b.title.split(' '); const lines = []; let cur = '';
    g.font = '600 24px "Cinzel", Georgia, serif';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > 190 && cur) { lines.push(cur); cur = w; } else cur = t; }
    lines.push(cur);
    const sz = lines.length > 4 ? 19 : 24; g.font = `600 ${sz}px "Cinzel", Georgia, serif`;
    lines.slice(0, 6).forEach((l, i) => g.fillText(l, 128, 80 + i * (sz + 8)));
    g.font = 'italic 17px "EB Garamond", Georgia, serif'; g.fillStyle = '#d8b46a'; g.fillText(b.author, 128, 310);
    return c;
  }

  // ---------- geometry helpers ----------
  function archPts(w, h, n) { // pointed arch from (-w/2,0) to (w/2,0)
    const R = (h * h + w * w / 4) / w, cxL = -w / 2 + R, pts = [];
    const a0 = Math.PI, a1 = Math.atan2(h, -cxL);
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(new T.Vector2(cxL + R * Math.cos(a), R * Math.sin(a))); }
    const right = pts.slice(0, -1).reverse().map(p => new T.Vector2(-p.x, p.y));
    return pts.concat(right);
  }
  function archBand(w, h, t, leg, depth) {
    const s = new T.Shape(); const o = archPts(w, h, 16), i = archPts(w - 2 * t, h - t, 16);
    s.moveTo(-w / 2, -leg); o.forEach(p => s.lineTo(p.x, p.y)); s.lineTo(w / 2, -leg); s.lineTo(w / 2 - t, -leg);
    i.slice().reverse().forEach(p => s.lineTo(p.x, p.y)); s.lineTo(-w / 2 + t, -leg); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -depth / 2); return g;
  }
  function archFill(w, h) { const s = new T.Shape(); const p = archPts(w, h, 20); s.moveTo(-w / 2, 0); p.forEach(q => s.lineTo(q.x, q.y)); s.closePath(); return s; }
  function vaultGeo(w, h, len) { // pointed vault, viewed from inside with BackSide
    const g = new T.ExtrudeGeometry(archFill(w, h), { depth: len, bevelEnabled: false, curveSegments: 6 });
    return g;
  }

  // batch of boxes rendered as one InstancedMesh per material
  class BoxBatch {
    constructor() { this.items = new Map(); }
    add(mat, pos, size, rotY, color) { if (!this.items.has(mat)) this.items.set(mat, []); this.items.get(mat).push([pos, size, rotY || 0, color]); }
    build(parent, cast) {
      const geo = new T.BoxGeometry(1, 1, 1), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3();
      for (const [mat, list] of this.items) {
        const im = new T.InstancedMesh(geo, mat, list.length);
        list.forEach(([p, sz, ry, col], k) => { e.set(0, ry, 0); q.setFromEuler(e); s.set(sz[0], sz[1], sz[2]); m.compose(p, q, s); im.setMatrixAt(k, m); if (col) im.setColorAt(k, col); });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.castShadow = !!cast; im.receiveShadow = true; parent.add(im);
      }
    }
  }

  // ---------- shaders ----------
  function shaftMaterial(color, strength) {
    return new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      uniforms: { uTime: { value: 0 }, uColor: { value: new T.Color(color) }, uStr: { value: strength } },
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uTime; uniform vec3 uColor; uniform float uStr; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ float edge=pow(abs(dot(vN,vV)),1.6); float fall=smoothstep(0.,.25,vUv.y)*smoothstep(1.,.55,vUv.y)*(.35+.65*vUv.y);
        float flick=.85+.15*sin(vUv.x*40.+uTime*.4)*sin(vUv.y*9.-uTime*.25);
        gl_FragColor=vec4(uColor*edge*fall*flick*uStr,1.); }`
    });
  }
  function dustMaterial(px) {
    return new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uTex: { value: TEX.dust }, uPx: { value: px } },
      vertexShader: `uniform float uTime; uniform float uPx; attribute float aSeed; varying float vA;
        void main(){ vec3 p=position; float t=uTime*.08+aSeed*40.;
          p.x+=sin(t*1.3+aSeed*9.)*.6; p.y+=sin(t*.7+aSeed*5.)*.5+mod(uTime*.03+aSeed*3.,1.)*.4; p.z+=cos(t*1.1+aSeed*7.)*.6;
          vec4 mv=modelViewMatrix*vec4(p,1.); float d=-mv.z; vA=smoothstep(40.,4.,d)*smoothstep(.8,3.,d)*(.45+.55*sin(t*3.+aSeed*20.)*.5+.25);
          gl_PointSize=min(uPx*(1.+aSeed)*18./d,14.*uPx); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D uTex; varying float vA; void main(){ vec4 c=texture2D(uTex,gl_PointCoord); gl_FragColor=vec4(c.rgb*vec3(1.,.9,.75),c.a*vA*.55); }`
    });
  }

  function finalShader() {
    return {
      uniforms: { tDiffuse: { value: null }, uExposure: { value: .78 }, uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uExposure; uniform float uTime; varying vec2 vUv;
        vec3 RRT(vec3 v){ vec3 a=v*(v+0.0245786)-0.000090537; vec3 b=v*(0.983729*v+0.4329510)+0.238081; return a/b; }
        vec3 aces(vec3 c){ const mat3 I=mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777));
          const mat3 O=mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602));
          c*=uExposure/0.6; c=I*c; c=RRT(c); c=O*c; return clamp(c,0.,1.); }
        vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-0.055, step(vec3(0.0031308),c)); }
        float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; c=aces(c);
          c=mix(c, c*vec3(1.03,1.0,.95), .35);
          float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,.96);
          c=srgb(c);
          vec2 d=vUv-.5; c*=1.-dot(d,d)*.55;
          c+= (hash(vUv*vec2(1731.,977.)+fract(uTime))-.5)*.018;
          gl_FragColor=vec4(c,1.); }`
    };
  }

  // ---------- the portal at the top of the staircase: the way into The Forbidden ----------
  const PW = 2.0, PS = 1.6, PR = 1.0; // opening width, height of the straight sides, arch radius
  function portalShader() {
    return { transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vUv; uniform float uT;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
        mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
        void main(){
          vec2 q=vec2((vUv.x-.5)*${PW.toFixed(2)}, vUv.y*${(PS + PR).toFixed(2)});
          float d = q.y<${PS.toFixed(2)} ? ${PR.toFixed(2)}-abs(q.x) : ${PR.toFixed(2)}-length(q-vec2(0.,${PS.toFixed(2)})); d=min(d,q.y+.02);
          if(d<0.) discard;
          vec2 p=(q-vec2(0.,${(PS * .8).toFixed(2)}))*1.5; float r=length(p)+.001, a=atan(p.y,p.x);
          float arms=.5+.5*sin(a*3.+log(r)*7.-uT*1.1);
          float neb=smoothstep(.25,1.,fbm(rot(uT*.08+.18/r)*p*2.2+vec2(uT*.05,0.))*.8+arms*.45);
          vec3 col=vec3(.02,.015,.07)+mix(vec3(.16,.06,.5),vec3(.12,.24,.7),smoothstep(.2,1.6,r))*neb*neb*.75;
          float ring=fract(log(r)*2.4+uT*.32); col+=vec3(.5,.38,1.)*pow(1.-abs(ring*2.-1.),14.)*.35*smoothstep(1.8,.2,r);
          vec2 sg=rot(uT*.12/(r+.4))*p*9.; vec2 cell=floor(sg); float sh=h(cell); vec2 so=fract(sg)-.5-(vec2(h(cell+3.1),h(cell+7.7))-.5)*.6;
          col+=vec3(.9,.88,1.)*smoothstep(.09,0.,length(so))*step(.82,sh)*(.6+.4*sin(uT*3.+sh*40.))*1.2;
          col+=vec3(1.,.8,.5)*exp(-r*4.)*(.9+.25*sin(uT*1.4))+vec3(.5,.3,1.)*exp(-r*1.6)*.16;
          col+=vec3(.6,.4,1.)*smoothstep(.16,0.,d)*(.35+.6*fbm(vec2(a*4.+uT*.6,uT*.3)))+vec3(1.,.86,.6)*smoothstep(.03,0.,d)*1.6;
          gl_FragColor=vec4(col, smoothstep(0.,.015,d)); }` };
  }
  function buildPortal(S, steps) {
    const M = W.M;
    // a floating landing just past the last step, and the arch standing on it, facing out into the hall
    // the arch stands as the stair's last step: across the treads, facing whoever climbs up to it
    const a = (steps - 1) * .38 + .42, base = (steps - 1) * (16 / steps) + .1 + .17;
    const dir = new T.Vector3(-Math.cos(a), 0, Math.sin(a)); // the way back down the stair, toward the climber
    const G = new T.Group(); G.position.set(Math.sin(a) * 1.75, base, Math.cos(a) * 1.75); G.rotation.y = a - Math.PI / 2; S.add(G); G.updateMatrixWorld(true);
    const land = new T.Mesh(new T.BoxGeometry(2.9, .16, 1.1), M.darkWood); land.position.set(0, -.08, .25); G.add(land);
    const rim = new T.Mesh(new T.BoxGeometry(2.9, .03, .05), M.brass); rim.position.set(0, .005, .8); G.add(rim);
    // seen from the hall floor: a violet glow under the landing and above the arch, so the portal can be found
    const under = new T.Mesh(new T.CircleGeometry(1.2, 40), new T.MeshBasicMaterial({ color: 0x7a5cff, transparent: true, opacity: .45, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); under.rotation.x = Math.PI / 2; under.position.set(0, -.17, .25); G.add(under);
    const crest = new T.Sprite(new T.SpriteMaterial({ map: TEX.dust, color: 0x9a7cff, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .4 })); crest.position.set(0, PS + PR + .6, 0); crest.scale.setScalar(3.2); G.add(crest);
    const sh = new T.Shape(), O = PR + .32, I = PR;
    sh.moveTo(-O, 0); sh.lineTo(-O, PS); sh.absarc(0, PS, O, Math.PI, 0, true); sh.lineTo(O, 0); sh.lineTo(I, 0); sh.lineTo(I, PS); sh.absarc(0, PS, I, 0, Math.PI, false); sh.lineTo(-I, 0); sh.lineTo(-O, 0);
    const frame = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .26, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 32 }), M.marble || M.wood); frame.position.z = -.13; frame.castShadow = true; G.add(frame);
    const edge = new T.Mesh(new T.TorusGeometry(I + .02, .03, 8, 48, Math.PI), M.brass); edge.position.set(0, PS, 0); G.add(edge);
    for (const sx of [-1, 1]) { const b = new T.Mesh(new T.BoxGeometry(.06, PS, .06), M.brass); b.position.set(sx * (I + .02), PS / 2, 0); G.add(b); }
    const mat = new T.ShaderMaterial(portalShader());
    const surf = new T.Mesh(new T.PlaneGeometry(PW, PS + PR), mat); surf.geometry.translate(0, (PS + PR) / 2, 0); G.add(surf);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: TEX.dust, color: 0x8a64ff, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .35 })); halo.position.set(0, 1.3, .3); halo.scale.setScalar(6); G.add(halo);
    // motes drawn in from both sides
    const N = 120, g = new T.BufferGeometry(), pa = new Float32Array(N * 3);
    for (let k = 0; k < N; k++) { pa[k * 3] = Math.random() * 6.283; pa[k * 3 + 1] = .9 + Math.random() * 1.5; pa[k * 3 + 2] = Math.random(); }
    g.setAttribute('position', new T.BufferAttribute(pa, 3));
    const mm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: `uniform float uT; varying float vA; void main(){ float l=fract(position.z+uT*.14); float e=l*l; float an=position.x+l*4.; float rad=position.y*(1.-e);
        float side=fract(position.z*7.)>.5?1.:-1.; vec3 p=vec3(cos(an)*rad*.7, 1.3+sin(an)*rad*.9, side*mix(1.8,.02,e)); vA=sin(l*3.1416)*(.4+e); vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=min(14.,500./-mv.z*.06); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.72,.6,1.)*smoothstep(.5,0.,d)*vA,1.); }' });
    const pts = new T.Points(g, mm); pts.frustumCulled = false; G.add(pts);
    const light = addPointLight(G.localToWorld(new T.Vector3(0, 1.4, .8)), 0x8a64ff, 1.2, 10);
    // walking or flying into it enters The Forbidden; clicking it carries you there first
    const hit = new T.Mesh(new T.BoxGeometry(PW + .6, PS + PR + .4, .5), new T.MeshBasicMaterial({ visible: false })); hit.position.set(0, (PS + PR) / 2, 0); G.add(hit);
    hit.userData = { kind: 'portal', label: 'Step through the portal into The Forbidden' }; W.clickables.push(hit);
    G.updateMatrixWorld(true);
    W.portal = { G, centre: G.localToWorld(new T.Vector3(0, 1.4, 0)), front: G.localToWorld(new T.Vector3(0, 1.75 - .1 + 0, 2.6)), dir, armed: true,
      animate(t) { mat.uniforms.uT.value = t; mm.uniforms.uT.value = t; halo.material.opacity = .3 + Math.sin(t * 1.4) * .05; if (light) light.intensity = 1.1 + Math.sin(t * 1.4) * .15; } };
    W.portal.front.y = base + EYE - .05;
  }
  function enterPortal() { const P = W.portal; if (!P || !P.armed) return; P.armed = false; W.vel.set(0, 0, 0); W.cb.forbidden ? W.cb.forbidden() : (P.armed = true); }
  function goToPortal() {
    const P = W.portal; if (!P || W.travel) return; if (W.openBook) closeBook();
    if (!W.fly) setFly(true);
    const up = new T.Vector3(W.pos.x, Math.max(W.pos.y, P.front.y), W.pos.z), into = P.centre.clone().setY(P.front.y);
    travelPath(dedupe([W.pos.clone(), up, P.front.clone(), into]), yawFacing(-P.dir.x, -P.dir.z), () => { P.armed = true; enterPortal(); }, 3.2);
  }

  // ---------- the world ----------
  const W = {
    renderer: null, scene: null, camera: null, q: 'medium', running: false,
    clickables: [], books: new Map(), covers: new Map(), floaters: [], animated: [], shafts: [], dust: null,
    yaw: 0, pitch: 0, pos: new T.Vector3(0, EYE, 10), vel: new T.Vector3(), fov: 62, fovT: 62,
    keys: {}, move: { x: 0, y: 0 }, vert: 0, travel: null, room: 'hall', gateOpen: false, gate: null,
    hovered: null, mouse: new T.Vector2(-9, -9), ray: new T.Raycaster(), cb: {}, personal: [], personalGroup: null,
    fpsT: 0, fpsN: 0, fps: 0, openBook: null, lastT: 0, light: 1, sens: 1, levelT: false
  };

  function mats() {
    const M = {};
    const BQ = QUALITY[W.q].bump;
    M.wood = new T.MeshStandardMaterial({ map: TEX.wood, roughness: .55, metalness: .05, color: 0xb08a66, bumpMap: BQ ? TEX.wood : null, bumpScale: .006 });
    M.darkWood = new T.MeshStandardMaterial({ color: 0xa48b78, roughness: .48, map: TEX.wood });
    M.shelfWood = new T.MeshStandardMaterial({ color: 0x573321, roughness: .55 });
    M.floor = M.wood;
    M.stone = new T.MeshStandardMaterial({ map: TEX.stone, roughness: .9, color: 0xd8ccb8, bumpMap: BQ ? TEX.stone : null, bumpScale: .03 });
    // without point lights and shadows (low preset) the light trim stone turns into flat pale slabs, so it is toned down there
    M.stoneTrim = new T.MeshStandardMaterial({ color: QUALITY[W.q].lights ? 0xa49988 : 0x82796b, roughness: .74 });
    M.plaster = new T.MeshStandardMaterial({ map: TEX.plaster, roughness: .95, side: T.BackSide, color: 0x9a8670, bumpMap: BQ ? TEX.plaster : null, bumpScale: .02 });
    M.marble = new T.MeshStandardMaterial({ map: TEX.marble, roughness: .3, color: 0x77706a });
    if (BQ) {
      const loader = new T.TextureLoader();
      const surface = (file, x, y, srgb = false) => {
        const tex = loader.load('/assets/tex/' + file + '.jpg');
        tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(x, y); tex.anisotropy = 4;
        if (srgb) tex.colorSpace = T.SRGBColorSpace;
        return tex;
      };
      M.floor = new T.MeshStandardMaterial({ map: surface('floor_col', 4, 7, true), color: 0xb7977c,
        normalMap: surface('floor_nor', 4, 7), roughnessMap: surface('floor_rough', 4, 7), roughness: .8 });
      M.darkWood.map = surface('dark_col', 2, 1, true);
      M.stoneTrim.map = surface('wall_col', 2, 3, true);
      M.stoneTrim.normalMap = surface('wall_nor', 2, 3);
      M.stoneTrim.normalScale.setScalar(.45);
    }
    M.brass = new T.MeshStandardMaterial({ color: 0xe0b56b, roughness: .32, metalness: BQ ? .72 : .28 });
    M.iron = new T.MeshStandardMaterial({ color: 0x222020, roughness: .5, metalness: .7 });
    M.book = new T.MeshStandardMaterial({ roughness: .7, color: 0x302122 });
    M.glass = new T.MeshStandardMaterial({ color: 0xbfd2e0, transparent: true, opacity: .16, roughness: .05, metalness: .2, side: T.DoubleSide, depthWrite: false });
    const post = QUALITY[W.q].post;
    M.window = new T.MeshBasicMaterial({ map: TEX.glass, color: new T.Color(0xfff8eb).multiplyScalar(post ? 2.6 : 1.3) });
    M.lamp = new T.MeshBasicMaterial({ color: new T.Color(0xffc779).multiplyScalar(post ? 5 : 1.5) });
    M.halo = new T.SpriteMaterial({ map: TEX.dust, color: 0xffac5e, opacity: .5, blending: T.AdditiveBlending, depthWrite: false });
    M.green = new T.MeshStandardMaterial({ color: 0x1f5a3a, roughness: .3, emissive: 0x0a2a18, emissiveIntensity: .6 });
    M.velvet = new T.MeshStandardMaterial({ color: 0x5a1a1a, roughness: .95 });
    M.bust = new T.MeshStandardMaterial({ color: 0xe8e0d2, roughness: .45 });
    M.pages = new T.MeshStandardMaterial({ map: TEX.pages, roughness: .9 });
    return M;
  }

  function addPointLight(pos, color, intensity, dist) {
    if (!QUALITY[W.q].lights) return;
    const l = new T.PointLight(color, intensity, dist, 1.4); l.position.copy(pos); W.scene.add(l); return l;
  }

  // Subdivide long walls so a close-up never upgrades an entire wing.
  function shelfRun(batch, group, M, origin, dirX, dirZ, length, y0, y1) {
    const ry = Math.atan2(-dirZ, dirX), h = y1-y0;
    const at = (x,y,z) => new T.Vector3(origin.x+dirX*x-dirZ*z, y, origin.z+dirZ*x+dirX*z);
    const n = Math.max(1, Math.round(length/1.8)), rows = Math.round(h/.66);
    batch.add(M.darkWood, at(length/2,y0+h/2,.015), [length,h,.03],ry);
    for (let k=0;k<=n;k++) batch.add(M.shelfWood, at(k*length/n,y0+h/2,.25), [.11,h,.5],ry);
    for (let r=0;r<=rows;r++) {
      const y=y0+h*r/rows;
      batch.add(M.darkWood, at(length/2,y,.24), [length,.075,.48],ry);
      batch.add(M.shelfWood, at(length/2,y,.485), [length,.046,.02],ry);
    }
    batch.add(M.darkWood, at(length/2,y1+.15,.3), [length,.3,.6],ry);
    for (let k=0;k<n;k+=3) {
      const bays=Math.min(3,n-k), width=bays*length/n;
      const mesh=Bindings.fill(group,width,h,rows,bays,.44,.11,rnd,false);
      mesh.position.copy(at((k+bays/2)*length/n,y0,.035)); mesh.rotation.y=ry;
      W.shelves.push(mesh); W.nearCount+=mesh.count;
    }
  }

  function makeBookMesh(b, room, scale) {
    const cw = .34 * scale, ch = .48 * scale, cd = .075 * scale, bd = .012 * scale;
    let tex = W.covers.get(b.id);
    if (!tex) { tex = new T.CanvasTexture(coverCanvas(b, room)); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; W.covers.set(b.id, tex); }
    const leather = new T.MeshStandardMaterial({ color: new T.Color(room.color).multiplyScalar(.28), roughness: .6 });
    const front = new T.MeshStandardMaterial({ map: tex, roughness: .55, emissive: 0x000000 });
    const g = new T.Group(); g.userData = { kind: 'book', id: b.id };
    // back board
    const back = new T.Mesh(new T.BoxGeometry(cw, ch, bd), leather); back.position.z = -cd / 2 + bd / 2; g.add(back);
    // spine
    const spine = new T.Mesh(new T.BoxGeometry(bd, ch, cd), leather); spine.position.x = -cw / 2; g.add(spine);
    // pages block
    const pages = new T.Mesh(new T.BoxGeometry(cw * .96, ch * .96, cd - 2 * bd), W.M.pages); pages.position.x = cw * .02; g.add(pages);
    // front cover on hinge at spine (x = -cw/2)
    const hinge = new T.Group(); hinge.position.set(-cw / 2, 0, cd / 2 - bd / 2);
    // BoxGeometry puts the printed face (+Z) fifth. Draw the four edges together.
    const board = new T.BoxGeometry(cw, ch, bd);
    board.clearGroups(); board.addGroup(0, 24, 0); board.addGroup(24, 6, 1); board.addGroup(30, 6, 0);
    const cover = new T.Mesh(board, [leather, front]); cover.position.x = cw / 2; hinge.add(cover); g.add(hinge);
    g.userData.lift = 0; g.userData.hinge = hinge; g.userData.frontMat = front; g.userData.pages = pages;
    g.traverse(o => { if (o.isMesh) o.userData.root = g; });
    return g;
  }

  // ---------- builders ----------
  function archRow(parent, geometry, material, y, start, end, step) {
    const count=Math.ceil((end-start)/step);
    const ribs=new T.InstancedMesh(geometry, material, count);
    const matrix=new T.Matrix4();
    for (let i=0;i<count;i++) ribs.setMatrixAt(i,matrix.makeTranslation(0,y,start+i*step));
    parent.add(ribs);
  }

  function buildHall(M, batch) {
    const S = W.scene;
    function lantern(a, r, y) {
      const at = (dy, radius = r) => new T.Vector3(Math.sin(a) * radius, y + dy, Math.cos(a) * radius);
      for (const [shape, mat] of [[Bindings.lantern, M.brass], [Bindings.glow, M.lamp]]) {
        const part = new T.Mesh(shape, mat); part.position.copy(at(0)); S.add(part);
      }
      const halo = new T.Sprite(M.halo); halo.position.copy(at(0, r - .18)); halo.scale.setScalar(2.8); S.add(halo);
    }
    // floor
    const floor = new T.Mesh(new T.CircleGeometry(HR, 96), M.marble); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
    // gallery floors (rings) and railings
    for (let l = 1; l < GAL.length; l++) {
      const ring = new T.Mesh(new T.RingGeometry(14.6, HR, 96, 1), M.wood); ring.rotation.x = -Math.PI / 2; ring.position.y = GAL[l]; ring.receiveShadow = true; S.add(ring);
      const under = new T.Mesh(new T.RingGeometry(14.6, HR, 96, 1), M.darkWood); under.rotation.x = Math.PI / 2; under.position.y = GAL[l] - .02; S.add(under);
      const edge = new T.Mesh(new T.CylinderGeometry(14.6, 14.6, .5, 96, 1, true), M.darkWood); edge.position.y = GAL[l] - .25; S.add(edge);
      const rail = new T.Mesh(new T.TorusGeometry(14.65, .05, 6, 128), M.brass); rail.rotation.x = Math.PI / 2; rail.position.y = GAL[l] + 1.05; S.add(rail);
      for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2; batch.add(M.darkWood, new T.Vector3(Math.sin(a) * 14.7, GAL[l] + .52, Math.cos(a) * 14.7), [.05, 1.04, .05], a); }
      // brackets under galleries
      for (let i = 0; i < 36; i++) { if (l === 1 && i % 4 === 0) continue; const a = i / 36 * Math.PI * 2; batch.add(M.darkWood, new T.Vector3(Math.sin(a) * 16.6, GAL[l] - .7, Math.cos(a) * 16.6), [.25, 1.1, 2.6], a); }
    }
    // walls: ground level with door gaps, then full cylinder
    const doorHalf = Math.asin(3.2 / HR);
    const seg = Math.PI * 2 / WINGS.length;
    for (let i = 0; i < WINGS.length; i++) {
      const a0 = wingAngle(i) + doorHalf, len = seg - 2 * doorHalf;
      const wall = new T.Mesh(new T.CylinderGeometry(HR + .6, HR + .6, 8, 16, 1, true, a0, len), M.plaster); wall.position.y = 4; S.add(wall);
      // shelves on this segment, 3 flat runs
      for (let k = 0; k < 3; k++) {
        const s0 = a0 + len * k / 3, s1 = a0 + len * (k + 1) / 3;
        const p0 = new T.Vector3(Math.sin(s0) * (HR - .1), 0, Math.cos(s0) * (HR - .1)), p1 = new T.Vector3(Math.sin(s1) * (HR - .1), 0, Math.cos(s1) * (HR - .1));
        const d = p1.clone().sub(p0); const L = d.length(); d.normalize();
        // run from p1 to p0 so the normal points inward
        shelfRun(batch, S, M, p1, -d.x, -d.z, L, 0, 7);
      }
      // door arch
      const wa = wingAngle(i);
      const arch = new T.Mesh(archBand(6.6, 7.6, .7, 0, 1.6), M.stoneTrim);
      arch.position.set(Math.sin(wa) * HR, 0, Math.cos(wa) * HR); arch.rotation.y = wa; arch.castShadow = true; S.add(arch);
      for (const sgn of [-1, 1]) {
        const pp = toWorld(i, HR, sgn * 3.3, 3.3);
        batch.add(M.stoneTrim, pp, [.8, 6.6, 1.8], wa);
      }
      // name plaque above door
      const room = WINGS[i];
      const pl = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#20150c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a25a'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#e8cf95'; g.font = '600 40px "Cinzel", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(room.short.toUpperCase(), w / 2, h / 2 + 2); });
      const plaque = new T.Mesh(new T.PlaneGeometry(3.6, .68), new T.MeshBasicMaterial({ map: pl }));
      const pp = toWorld(i, HR - .85, 0, 6.55); plaque.position.copy(pp); plaque.rotation.y = wa + Math.PI; S.add(plaque);
      // clickable door
      const door = new T.Mesh(new T.BoxGeometry(5.2, 7, 1), new T.MeshBasicMaterial({ visible: false }));
      door.position.copy(toWorld(i, HR + .3, 0, 3.5)); door.rotation.y = wa;
      door.userData = { kind: 'door', room: room.id, label: 'Enter the ' + room.name }; W.clickables.push(door); S.add(door);
    }
    // upper walls & full-ring shelves on galleries
    const up = new T.Mesh(new T.CylinderGeometry(HR + .6, HR + .6, 16, 72, 1, true), M.plaster); up.position.y = 16; S.add(up);
    for (let l = 1; l < GAL.length; l++) {
      const n = 27;
      const g = new T.Group(); g.position.y = GAL[l]; S.add(g);
      const sb = new BoxBatch();
      for (let k = 0; k < n; k++) {
        const s0 = k / n * Math.PI * 2, s1 = (k + 1) / n * Math.PI * 2;
        const p0 = new T.Vector3(Math.sin(s0) * (HR - .1), 0, Math.cos(s0) * (HR - .1)), p1 = new T.Vector3(Math.sin(s1) * (HR - .1), 0, Math.cos(s1) * (HR - .1));
        const d = p1.clone().sub(p0); const L = d.length(); d.normalize();
        shelfRun(sb, g, M, p1, -d.x, -d.z, L, 0, 6.8);
      }
      sb.build(g);
    }
    // cornice + columns between doors
    const cor = new T.Mesh(new T.TorusGeometry(HR - .2, .45, 8, 96), M.stoneTrim); cor.rotation.x = Math.PI / 2; cor.position.y = 24; S.add(cor);
    for (let i = 0; i < WINGS.length; i++) {
      const a = wingAngle(i) + seg / 2;
      const col = new T.Mesh(new T.CylinderGeometry(.55, .65, 24, 16), M.stoneTrim); col.position.set(Math.sin(a) * (HR - .7), 12, Math.cos(a) * (HR - .7)); col.castShadow = true; S.add(col);
      for (const y of [.2, 6.95, 14.95, 22.95]) {
        batch.add(M.shelfWood, new T.Vector3(col.position.x, y, col.position.z), [1.38, .4, 1.38], a);
        batch.add(M.brass, new T.Vector3(col.position.x, y + .23, col.position.z), [1.42, .06, 1.42], a);
      }
      batch.add(M.brass, new T.Vector3(Math.sin(a) * 16.52, 3, Math.cos(a) * 16.52), [.08, .08, .58], a);
      lantern(a, 16.28, 3.34);
    }
    // glass dome
    const sky = new T.Mesh(new T.SphereGeometry(HR + 1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      new T.MeshBasicMaterial({ map: TEX.sky, side: T.BackSide, fog: false }));
    sky.position.y = 24; S.add(sky);
    const dome = new T.Mesh(new T.SphereGeometry(HR, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), M.glass); dome.position.y = 24; dome.renderOrder = 2; S.add(dome);
    for (let i = 0; i < 18; i++) {
      const rib = new T.Mesh(new T.TorusGeometry(HR, .1, 5, 32, Math.PI / 2), M.iron);
      const holder = new T.Group(); holder.position.y = 24; holder.rotation.y = i / 18 * Math.PI * 2; holder.add(rib); S.add(holder);
    }
    for (const lat of [.35, .7, 1.05]) { const r = HR * Math.cos(lat), y = 24 + HR * Math.sin(lat); const ring = new T.Mesh(new T.TorusGeometry(r, .08, 5, 64), M.iron); ring.rotation.x = Math.PI / 2; ring.position.y = y; S.add(ring); }
    const oculus = new T.Mesh(new T.TorusGeometry(2.2, .25, 8, 32), M.brass); oculus.rotation.x = Math.PI / 2; oculus.position.y = 24 + HR - .2; S.add(oculus);
    // central spiral staircase
    const colm = new T.Mesh(new T.CylinderGeometry(.5, .6, 24, 20), M.darkWood); colm.position.y = 12; S.add(colm);
    const steps = 96;
    for (let k = 0; k < steps; k++) {
      const a = k * .38, y = k * (16 / steps) + .1;
      batch.add(M.wood, new T.Vector3(Math.sin(a) * 1.6, y, Math.cos(a) * 1.6), [2.4, .1, .7], a + Math.PI / 2);
      if (k % 2 === 0 && y > 1.02) batch.add(M.brass, new T.Vector3(Math.sin(a) * 2.75, y + .5, Math.cos(a) * 2.75), [.04, 1, .04], a); // posts hidden inside the desk are skipped
    }
    const k0 = Math.ceil((1.02 - .1) * steps / 16); // the handrail starts at the first step above the desk top
    const helix = new T.CatmullRomCurve3(Array.from({ length: 60 }, (_, k) => { const kk = k0 + k / 59 * (steps - k0); const a = kk * .38; return new T.Vector3(Math.sin(a) * 2.75, kk * 16 / steps + .1 + .95, Math.cos(a) * 2.75); }));
    { const a = k0 * .38, y = k0 * 16 / steps + .1; const post = new T.Mesh(new T.CylinderGeometry(.045, .055, .95, 10), M.brass); post.position.set(Math.sin(a) * 2.75, y + .475, Math.cos(a) * 2.75); S.add(post);
      const knob = new T.Mesh(new T.SphereGeometry(.07, 12, 8), M.brass); knob.position.set(post.position.x, y + 1.0, post.position.z); S.add(knob); }
    S.add(new T.Mesh(new T.TubeGeometry(helix, 400, .045, 6, false), M.brass));
    buildPortal(S, steps);
    buildHallLore(S);
    // Ask the Librarian: the service set on the front of the round desk, facing the hall entrance
    placeAsk('hall', S, 0, 1.012, 4.2, 0, 'hall', { hit: [1.1, .55, .7], solid: 0 });
    // round librarian desk around the stair
    const desk = new T.Mesh(new T.CylinderGeometry(4.4, 4.4, 1, 96), M.darkWood); desk.position.y = .5; S.add(desk);
    const top = new T.Mesh(new T.RingGeometry(3.8, 4.6, 96), M.wood); top.rotation.x = -Math.PI / 2; top.position.y = 1.01; S.add(top);
    for (const [r, y] of [[4.4, .11], [4.4, .88], [4.59, .99]]) {
      const band = new T.Mesh(new T.TorusGeometry(r, .032, 6, 96), M.brass);
      band.rotation.x = Math.PI / 2; band.position.y = y; S.add(band);
    }
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12;
      batch.add(M.shelfWood, new T.Vector3(Math.sin(a) * 4.4, .5, Math.cos(a) * 4.4), [.075, .73, .055], a);
      if (i % 6 === 3) lantern(a, 4.17, 1.38);
    }
    // chandelier
    const ch = new T.Group(); ch.position.y = 20;
    ch.add(new T.Mesh(new T.TorusGeometry(5, .08, 6, 64), M.brass)); ch.children[0].rotation.x = Math.PI / 2;
    const inner = new T.Mesh(new T.TorusGeometry(3, .06, 6, 48), M.brass); inner.rotation.x = Math.PI / 2; inner.position.y = 1; ch.add(inner);
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const b = new T.Mesh(new T.SphereGeometry(.12, 8, 6), M.lamp); b.position.set(Math.sin(a) * 5, .2, Math.cos(a) * 5); ch.add(b); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; const chain = new T.Mesh(new T.CylinderGeometry(.02, .02, 4.5), M.brass); chain.position.set(Math.sin(a) * 2.5, 2.2, Math.cos(a) * 2.5); chain.lookAt(0, 4.4, 0); chain.rotateX(Math.PI / 2); ch.add(chain); }
    S.add(ch);
    addPointLight(new T.Vector3(0, 19, 0), 0xffcf8f, 1.6, 60);
    addPointLight(new T.Vector3(0, 5, 5), 0xffca83, 1.35, 15);
    addPointLight(new T.Vector3(0, 11, 0), 0xffc88a, .75, 26); // soft fill for the upper galleries
    // light shafts from the dome
    for (let i = 0; i < 6; i++) {
      const sh = new T.Mesh(new T.CylinderGeometry(rr(1, 2), rr(2.5, 4), 30, 20, 1, true), shaftMaterial(0xffdfae, .1));
      const a = rnd() * 6.28, r = rr(3, 9); sh.position.set(Math.sin(a) * r, 25, Math.cos(a) * r); sh.rotation.set(rr(-.18, .18), 0, rr(-.18, .18)); S.add(sh); W.shafts.push(sh);
    }
    // floating catalog books orbiting above the hall
    const featured = []; WINGS.forEach(w => featured.push(...BOOKS.filter(b => b.room === w.id && !b.online).slice(0, 3)));
    // A distant volume uses one draw. Keep the hinged model for close inspection.
    const closed=new T.BoxGeometry(.34*1.3,.48*1.3,.075*1.3);
    const uv=closed.attributes.uv;
    for (let i=0;i<uv.count;i++) if (closed.attributes.normal.getZ(i)<.5) uv.setXY(i,.04,.06);
    featured.forEach((b, k) => {
      const room = ROOMS.find(r => r.id === b.room);
      const g = makeBookMesh(b, room, 1.3);
      const f = { g, r: 7 + (k % 3) * 1.1, a: k / featured.length * Math.PI * 2, y: 4.2 + (k % 5) * .9, sp: .035 + (k % 4) * .006, bob: rnd() * 6, paused: false };
      f.proxy=new T.Mesh(closed,g.userData.frontMat);
      f.proxy.raycast=()=>{};
      g.add(f.proxy);
      g.userData.float = f; W.floaters.push(f); W.books.set('float:' + b.id, g); W.clickables.push(g); S.add(g);
    });
  }

  // ---------- Ask the Librarian objects (askobjects.js): one per room, clickable, and offered by proximity ----------
  function placeAsk(id, parent, x, y, z, ry, room, opt = {}) {
    if (!window.AskObjects) return null;
    const o = AskObjects.build(id, T, opt.build); if (!o) return null;
    o.group.position.set(x, y, z); o.group.rotation.y = ry; parent.add(o.group);
    const [hw, hh, hd] = opt.hit || [1.3, 2.0, 1.0];
    const hit = new T.Mesh(new T.BoxGeometry(hw, hh, hd), new T.MeshBasicMaterial({ visible: false })); hit.position.y = hh / 2; o.group.add(hit);
    hit.userData = { kind: 'ask', ask: id, room, label: 'Ask the Librarian · ' + o.label };
    W.clickables.push(hit);
    W.askList.push({ id, room, o, radius: o.radius, title: o.label, pos: null });
    if (o.animate) W.animated.push(t => o.animate(t));
    if (opt.solid) W.askSolids.push({ o: o.group, r: opt.solid, p: null });
    if (id === 'personal') W.askDesk = o;
    return o;
  }
  // ---------- pages of the Library's own story (lore.js): offered by the same prompt as Ask, and clickable ----------
  const LORE_TEX = {};
  function loreTex(kind) {
    if (LORE_TEX[kind]) return LORE_TEX[kind];
    const script = (g, w, h, col, y0, y1, lw) => { g.strokeStyle = col; g.lineWidth = lw || 1.6; g.lineCap = 'round';
      for (let y = y0; y < y1; y += 14) { let x = 26 + Math.random() * 6; const end = w - 24 - Math.random() * (y > y1 - 30 ? 90 : 12); g.beginPath(); g.moveTo(x, y);
        while (x < end) { const nx = x + 3 + Math.random() * 5; g.quadraticCurveTo((x + nx) / 2, y - 2 - Math.random() * 3, nx, y + (Math.random() - .5) * 1.5); x = nx; if (Math.random() < .12) { x += 6; g.moveTo(x, y); } } g.stroke(); } };
    LORE_TEX[kind] = canvasTex(256, 320, (g, w, h) => {
      const base = { page: ['#e9d9b0', '#cdb27a'], letter: ['#efe3c6', '#d6c193'], record: ['#cdb688', '#9c8350'], inscription: ['#2b2620', '#191510'] }[kind];
      const gr = g.createRadialGradient(w * .45, h * .4, 20, w / 2, h / 2, h * .7); gr.addColorStop(0, base[0]); gr.addColorStop(1, base[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      noise(g, w, h, 3000, kind === 'inscription' ? .12 : .06);
      if (kind === 'inscription') { g.strokeStyle = '#d6b069'; g.lineWidth = 3; g.strokeRect(12, 12, w - 24, h - 24); script(g, w, h, 'rgba(230,190,110,.9)', 60, h - 40, 2.4); g.beginPath(); g.arc(w / 2, 34, 12, 0, 7); g.stroke(); return; }
      script(g, w, h, 'rgba(70,45,20,.62)', kind === 'record' ? 90 : 40, h - 30);
      if (kind === 'letter') { g.fillStyle = '#8a1f1a'; g.beginPath(); g.arc(w / 2, h - 46, 17, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,200,170,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(w / 2, h - 46, 10, 0, 7); g.stroke(); g.strokeStyle = 'rgba(90,60,30,.25)'; g.beginPath(); g.moveTo(0, h / 3); g.lineTo(w, h / 3); g.moveTo(0, h * 2 / 3); g.lineTo(w, h * 2 / 3); g.stroke(); }
      if (kind === 'record') { g.strokeStyle = 'rgba(120,80,20,.9)'; g.lineWidth = 2.5; g.beginPath(); g.arc(w / 2, 46, 26, 0, 7); g.stroke(); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 16, 46 + Math.sin(a) * 16, 3, 0, 7); g.stroke(); } }
      g.strokeStyle = 'rgba(80,50,20,.3)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    });
    return LORE_TEX[kind];
  }
  // names follow the language the visitor reads the story in (lore.js); English if lore.js is missing
  const LORE_EN = { page: 'An ancient page', letter: 'An old letter', record: 'A Keeper record', inscription: 'An inscription', stair: 'An inscription on the staircase' };
  const loreName = k => (window.Lore && Lore.t('objs', k)) || LORE_EN[k];
  const loreRead = () => (window.Lore && Lore.t('read')) || 'Read';
  function loreWords(ud, e, k) { // live label/title getters, so switching EN/RU needs no rebuild
    Object.defineProperty(ud, 'label', { get: () => loreName(k) + ' · ' + loreRead().toLowerCase(), configurable: true });
    Object.defineProperty(e, 'title', { get: () => loreName(k), configurable: true });
    Object.defineProperty(e, 'label', { get: loreRead, configurable: true });
  }
  // a page lying, leaning or floating somewhere; `frag` is the fragment id in lore.js
  function placeLore(frag, room, parent, pos, rot, opt = {}) {
    const kind = opt.kind || 'page', g = new T.Group(); g.position.copy(pos); g.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0, 'YXZ'); parent.add(g);
    const mat = new T.MeshStandardMaterial({ map: loreTex(kind), roughness: .92, side: T.DoubleSide, emissive: kind === 'inscription' ? 0xd6b069 : 0xffe2a8, emissiveMap: kind === 'inscription' ? loreTex(kind) : null, emissiveIntensity: kind === 'inscription' ? .35 : .1 });
    const m = new T.Mesh(new T.PlaneGeometry(opt.w || .34, opt.h || .44), mat); g.add(m);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: TEX.dust, color: 0xffd58a, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .35 })); halo.scale.setScalar(opt.halo || 1.1); halo.position.z = .02; g.add(halo);
    m.userData = { kind: 'lore', frag };
    W.clickables.push(m);
    const e = { id: 'lore:' + frag, frag, room, g, m, mat, halo, radius: opt.radius || 3, pos: null, found: false, bob: opt.bob !== false && !opt.lying, y0: pos.y, ph: Math.random() * 6,
      onOpen: () => W.cb.lore && W.cb.lore(frag) };
    loreWords(m.userData, e, kind);
    W.loreList.push(e);
    const K = (window.Lore && Lore.KEYS || []).find(k => k.frag === frag); if (K) placeKey(K, e, parent);
    return e;
  }
  // one of the seven keys: it waits, invisible, beside its page and appears once that page has been read
  let KEY_GEO = null;
  function placeKey(K, page, parent) {
    if (!KEY_GEO) { const shaft = new T.CylinderGeometry(.013, .013, .24, 10); shaft.rotateZ(Math.PI / 2); shaft.translate(.15, 0, 0);
      KEY_GEO = { bow: new T.TorusGeometry(.06, .016, 10, 28), shaft, tooth: new T.BoxGeometry(.02, .05, .014), mat: new T.MeshStandardMaterial({ color: 0xe2b860, metalness: .9, roughness: .28, emissive: 0x8a5a12, emissiveIntensity: .55 }) }; }
    const kg = new T.Group(), off = new T.Vector3(.5, -.04, .2).applyEuler(page.g.rotation); kg.position.copy(page.g.position).add(off); parent.add(kg);
    const spin = new T.Group(); kg.add(spin); spin.scale.setScalar(1.8);
    const bow = new T.Mesh(KEY_GEO.bow, KEY_GEO.mat), sh = new T.Mesh(KEY_GEO.shaft, KEY_GEO.mat); spin.add(bow, sh);
    [[.23, -.03], [.27, -.035]].forEach(([x, y]) => { const t = new T.Mesh(KEY_GEO.tooth, KEY_GEO.mat); t.position.set(x, y, 0); spin.add(t); });
    spin.children.forEach(c => c.position.x -= .12);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: TEX.dust, color: 0xffcf73, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .5 })); halo.scale.setScalar(.9); kg.add(halo);
    const hit = new T.Mesh(new T.SphereGeometry(.22, 8, 6), new T.MeshBasicMaterial({ visible: false })); kg.add(hit);
    const e = { id: 'key:' + K.id, key: K.id, frag: K.frag, room: page.room, g: kg, spin, halo, radius: 2.8, pos: null, visible: false, ph: Math.random() * 6, onOpen: () => W.cb.key && W.cb.key(K.id) };
    hit.userData = { kind: 'key', key: K.id, entry: e };
    Object.defineProperty(hit.userData, 'label', { get: () => loreName('key') + ' · ' + ((window.Lore && Lore.t('take')) || 'Take').toLowerCase(), configurable: true });
    Object.defineProperty(e, 'title', { get: () => (window.Lore && Lore.keyName(K.id)) || loreName('key'), configurable: true });
    Object.defineProperty(e, 'label', { get: () => (window.Lore && Lore.t('take')) || 'Take', configurable: true });
    W.clickables.push(hit); kg.visible = false; W.keyList.push(e); return e;
  }
  function buildHallLore(S) {
    const a1 = 1.15; // a letter on the librarian's desk, to the side of the Ask service
    placeLore('p1', 'hall', S, new T.Vector3(Math.sin(a1) * 3.95, 1.012, Math.cos(a1) * 3.95), [-Math.PI / 2, 0, .4], { kind: 'letter', lying: true, radius: 2.6 });
    // an inscription band round the central column, just above the desk
    const it = loreTex('inscription').clone(); it.needsUpdate = true; it.wrapS = T.RepeatWrapping; it.repeat.set(3, 1);
    const band = new T.Mesh(new T.CylinderGeometry(.61, .61, .3, 40, 1, true), new T.MeshStandardMaterial({ map: it, emissive: 0xd6b069, emissiveMap: it, emissiveIntensity: .35, roughness: .6 }));
    band.position.y = 1.55; S.add(band);
    band.userData = { kind: 'lore', frag: 's1' }; W.clickables.push(band);
    const se = { id: 'lore:s1', frag: 's1', room: 'hall', g: band, m: band, mat: band.material, halo: null, radius: 6.4, pos: new T.Vector3(0, 1.55, 0), found: false, bob: false, onOpen: () => W.cb.lore && W.cb.lore('s1') };
    loreWords(band.userData, se, 'stair'); W.loreList.push(se);
    // a manuscript tucked into a shelf on the first gallery
    const a2 = 2.35, r2 = 17.05; placeLore('p2', 'hall', S, new T.Vector3(Math.sin(a2) * r2, GAL[1] + 1.25, Math.cos(a2) * r2), [.12, a2 + Math.PI, .06], { kind: 'page', radius: 3, bob: false });
    // an inscription beside the portal at the top of the stair
    if (W.portal) { const P = W.portal.G; placeLore('s2', 'hall', P, new T.Vector3(PR + .95, 1.45, .15), [0, 0, 0], { kind: 'inscription', w: .5, h: .62, radius: 3.6, halo: 1.4 }); }
  }
  // pages in the wings, in wing-local coordinates (x across, z along the wing)
  const WING_LORE = { literature: ['p3', 'page', -1, W0 + 6.5], history: ['k1', 'record', 1, W0 + 7.5], science: ['k2', 'record', -1, W0 + 8], philosophy: ['k3', 'letter', 1, W0 + 6.5] };
  function buildWingLore(id, G) {
    const L = WING_LORE[id];
    if (L) { const [frag, kind, side, z] = L; placeLore(frag, id, G, new T.Vector3(side * (WW - .55), 1.35, z), [0, -side * Math.PI / 2, side * .05], { kind, radius: 3 }); }
    if (id === 'forbidden') placeLore('f4', id, G, new T.Vector3(.2, 1.012, W0 + 19), [-Math.PI / 2, 0, -.3], { kind: 'page', lying: true, radius: 3 });
    if (id === 'personal') placeLore('v1', id, G, new T.Vector3(-2.2, 1.25, W1 - 5.5), [-.2, .5, .1], { kind: 'letter', radius: 3 });
  }
  const _lp = new T.Vector3();
  function updateLore(t, room) {
    for (const e of W.loreList) { if (e.room !== room) continue;
      if (e.bob) e.g.position.y = e.y0 + Math.sin(t * .9 + e.ph) * .03;
      // a hint: an unread page glows brighter and quicker as you come near, and whispers once when you first do
      let near = 0; if (!e.found) { if (!e.pos) { e.g.updateWorldMatrix(true, false); e.pos = e.g.getWorldPosition(new T.Vector3()); } const d = W.pos.distanceTo(e.pos); near = Math.max(0, Math.min(1, (8 - d) / 6));
        if (d < 6 && !e.hinted) { e.hinted = true; window.Sound && Sound.sfx && Sound.sfx('whisper'); } else if (d > 11) e.hinted = false; }
      const sp = 1.6 + near * 2.4;
      if (e.halo) { e.halo.material.opacity = e.found ? .06 : .26 + near * .22 + Math.sin(t * sp + e.ph) * (.1 + near * .08); e.halo.scale.setScalar((e.haloS || (e.haloS = e.halo.scale.x)) * (1 + near * .35)); }
      else e.mat.emissiveIntensity = e.found ? .22 : .3 + near * .25 + Math.sin(t * sp) * .12; }
    for (const k of W.keyList) { if (k.room !== room) continue;
      const show = !!(W.loreFound && W.loreFound.has(k.frag)) && !(W.keysTaken && W.keysTaken.has(k.key));
      if (show !== k.visible) { k.visible = show; k.g.visible = show; if (show) k.born = t; }
      if (!show) continue; const b = Math.min(1, (t - (k.born || t)) / 1.2);
      k.spin.rotation.y = t * 1.1 + k.ph; k.spin.position.y = Math.sin(t * 1.4 + k.ph) * .03; k.g.scale.setScalar(.2 + .8 * b * b * (3 - 2 * b));
      k.halo.material.opacity = .45 + Math.sin(t * 2.2 + k.ph) * .15; }
  }
  const askEntries = room => { const out = []; for (const e of W.askList) { if (e.room !== room) continue; if (!e.pos) { e.o.group.updateWorldMatrix(true, false); e.pos = e.o.group.localToWorld(e.o.anchor.clone()); } out.push(e); }
    for (const e of W.loreList) { if (e.room !== room) continue; if (!e.pos) { e.g.updateWorldMatrix(true, false); e.pos = e.g.getWorldPosition(new T.Vector3()); } out.push(e); }
    for (const e of W.keyList) { if (e.room !== room || !e.visible) continue; if (!e.pos) { e.g.updateWorldMatrix(true, false); e.pos = e.g.getWorldPosition(new T.Vector3()); } out.push(e); }
    return out; };
  // you cannot walk into an object, but you can always step away from it
  function askBlocked(x, z) {
    for (const s of W.askSolids) {
      if (!s.p) { s.o.updateWorldMatrix(true, false); s.p = s.o.getWorldPosition(new T.Vector3()); }
      const d = Math.hypot(x - s.p.x, z - s.p.z); if (d < s.r && d < Math.hypot(W.pos.x - s.p.x, W.pos.z - s.p.z)) return true;
    }
    return false;
  }
  function buildWing(i, M) {
    const room = WINGS[i], wa = wingAngle(i);
    const corridor = new T.Group(); corridor.rotation.y = wa; W.scene.add(corridor);
    const trim = new BoxBatch();
    const forb = room.id === 'forbidden', pers = room.id === 'personal';
    const L = W1 - W0, wh = WING_H;
    // corridor
    const cl = COR1 - COR0;
    const cf = new T.Mesh(new T.PlaneGeometry(CORW * 2 + .4, cl), M.floor); cf.rotation.x = -Math.PI / 2; cf.position.set(0, 0, (COR0 + COR1) / 2); cf.receiveShadow = true; corridor.add(cf);
    for (const s of [-1, 1]) {
      const cw = new T.Mesh(new T.PlaneGeometry(cl, 6), M.stone); cw.position.set(s * (CORW + .2), 3, (COR0 + COR1) / 2); cw.rotation.y = -s * Math.PI / 2; cw.receiveShadow = true; corridor.add(cw);
      // corridor shelves, low
      shelfRun(trim, corridor, M, new T.Vector3(s * (CORW + .15), 0, s < 0 ? COR1 - .5 : COR0 + 2), 0, s < 0 ? -1 : 1, cl - 2.5, 0, 3.4);
    }
    trim.build(corridor);
    const cv = new T.Mesh(vaultGeo(CORW * 2 + .4, 3, cl), M.plaster); cv.position.set(0, 6, COR0); corridor.add(cv);
    archRow(corridor, W.corridorArch, M.stoneTrim, 6, COR0+2, COR1, 3);
    // wing floor/walls/vault
    const G = new T.Group(); corridor.add(G);
    const batch = new BoxBatch();
    const wf = new T.Mesh(new T.PlaneGeometry(WW * 2 + .6, L), M.floor); wf.rotation.x = -Math.PI / 2; wf.position.set(0, 0, (W0 + W1) / 2); wf.receiveShadow = true; G.add(wf);
    for (const s of [-1, 1]) { const w = new T.Mesh(new T.PlaneGeometry(L, wh), M.stone); w.position.set(s * (WW + .3), wh / 2, (W0 + W1) / 2); w.rotation.y = -s * Math.PI / 2; w.receiveShadow = true; G.add(w); }
    // entrance wall with opening
    for (const s of [-1, 1]) { const w = new T.Mesh(new T.PlaneGeometry(WW - CORW, wh), M.stone); w.position.set(s * (CORW + (WW - CORW) / 2 + .2), wh / 2, W0); G.add(w); }
    const ew = new T.Mesh(new T.PlaneGeometry(CORW * 2 + .4, wh - 6), M.stone); ew.position.set(0, 6 + (wh - 6) / 2, W0); G.add(ew);
    const ent = new T.Mesh(archBand(CORW * 2 + 1.2, 6.4, .6, 0, 1), M.stoneTrim); ent.position.set(0, 0, W0); G.add(ent);
    const endw = new T.Mesh(new T.PlaneGeometry(WW * 2 + .6, wh), M.stone); endw.position.set(0, wh / 2, W1); endw.rotation.y = Math.PI; G.add(endw);
    const vault = new T.Mesh(vaultGeo(WW * 2 + .6, 7, L), M.plaster); vault.position.set(0, wh, W0); G.add(vault);
    archRow(G, W.wingArch, M.stoneTrim, wh, W0+2, W1, 4);
    // tall gothic window at the end + shafts
    const wg = new T.ShapeGeometry(archFill(5, 11)); { const pa = wg.attributes.position, uv = wg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (pa.getX(k) + 2.5) / 5, pa.getY(k) / 11); }
    const win = new T.Mesh(wg, M.window); win.position.set(0, 3.5, W1 - .05); win.rotation.y = Math.PI; G.add(win);
    const wf2 = new T.Mesh(archBand(5.6, 11.3, .45, 0, .5), M.stoneTrim); wf2.position.set(0, 3.5, W1 - .1); G.add(wf2);
    for (let k = 0; k < 3; k++) {
      const sh = new T.Mesh(new T.CylinderGeometry(1.2, 3.2, 20, 16, 1, true), shaftMaterial(forb ? 0x8a3a30 : 0xffdcaa, forb ? .1 : .13));
      sh.position.set(rr(-1.5, 1.5), 6, W1 - 8); sh.rotation.x = 1.05 + k * .08; sh.rotation.z = rr(-.1, .1); G.add(sh); W.shafts.push(sh);
    }
    // wall shelves (two storeys) and gallery walkway
    for (const s of [-1, 1]) {
      const sg = new T.Group(); G.add(sg);
      const x = s * (WW + .1);
      const start = s < 0 ? new T.Vector3(x, 0, W1 - .8) : new T.Vector3(x, 0, W0 + .8);
      const dz = s < 0 ? -1 : 1;
      const first = W.shelves.length;
      shelfRun(batch, sg, M, start, 0, dz, L - 1.6, 0, 5.6);
      const ug = new T.Group(); ug.position.y = 6.4; G.add(ug); const ub = new BoxBatch();
      shelfRun(ub, ug, M, start, 0, dz, L - 1.6, 0, 5.4); ub.build(ug);
      for (const mesh of W.shelves.slice(first)) mesh.userData.wall = {i, side:s};
      batch.add(M.darkWood, new T.Vector3(s * (WW - .6), 6.3, (W0 + W1) / 2), [1.6, .16, L - 1], 0);
      batch.add(M.brass, new T.Vector3(s * (WW - 1.4), 7.3, (W0 + W1) / 2), [.05, .05, L - 1], 0);
      for (let z = W0 + 1; z < W1; z += 1.2) batch.add(M.darkWood, new T.Vector3(s * (WW - 1.4), 6.8, z), [.05, 1, .05], 0);
      // rolling ladder
      const lz = W0 + 6 + i % 3 * 5;
      for (const o of [-.3, .3]) batch.add(M.wood, new T.Vector3(s * (WW - 1.1), 3.2, lz + o), [.06, 6.6, .06], 0);
      for (let r = 0; r < 14; r++) batch.add(M.wood, new T.Vector3(s * (WW - 1.1), .3 + r * .45, lz), [.04, .04, .6], 0);
      // clickable shelf zone
      const zone = new T.Mesh(new T.BoxGeometry(.6, 5, L - 4), new T.MeshBasicMaterial({ visible: false }));
      zone.position.set(s * (WW - .3), 2.5, (W0 + W1) / 2); G.add(zone);
      zone.userData = { kind: 'shelf', room: room.id, label: 'Browse the ' + room.name + ' shelves' }; W.clickables.push(zone);
    }
    // columns
    for (let z = W0 + 2; z < W1; z += 4) for (const s of [-1, 1]) batch.add(M.stoneTrim, new T.Vector3(s * (WW + .1), wh / 2, z), [.6, wh, .6], 0);
    // hanging lamps
    for (const z of [W0 + 8, W0 + 18]) {
      const lamp = new T.Mesh(new T.SphereGeometry(.35, 12, 10), M.lamp); lamp.position.set(0, 9, z); G.add(lamp);
      const cage = new T.Mesh(new T.CylinderGeometry(.45, .3, .8, 8, 1, true), M.brass); cage.position.set(0, 9, z); cage.material = M.brass; G.add(cage);
      const chain = new T.Mesh(new T.CylinderGeometry(.02, .02, 10), M.iron); chain.position.set(0, 14.4, z); G.add(chain);
    }
    const lc = forb ? 0xb04030 : new T.Color(room.color).lerp(new T.Color(0xffd29a), .65).getHex();
    const detail = new T.Group(), distant = new BoxBatch(); G.add(detail);
    const wing = { group: G, detail, entry: new T.Sphere(toWorld(i,COR0,0,4),5.8), portal: new T.Sphere(toWorld(i, W0, 0, 3), 4.6),
      lightPos: toWorld(i, W0 + 13, 0, 8), color: lc, intensity: forb ? .9 : 1.5 };
    W.wings.push(wing);

    // display stand with this room's catalog books
    const list = pers ? [] : BOOKS.filter(b => b.room === room.id && !b.online);
    const standZ = W0 + 7, PER = 7;
    const tiers = Math.max(1, Math.ceil(list.length / PER)), sw = Math.max(2.2, Math.min(list.length, PER) * .75 + .6);
    solidBox(i, -sw / 2 - .3, sw / 2 + .3, standZ - .6, standZ + (tiers - 1) * .5 + .6);
    for (let t = 0; t < tiers; t++) {
      const z = standZ + t * .5, top = 1.1 + t * .55;
      batch.add(M.darkWood, new T.Vector3(0, top / 2, z), [sw, top, .5], 0);
      batch.add(M.wood, new T.Vector3(0, top + .03, z - .02), [sw + .1, .06, .58], 0);
      batch.add(M.brass, new T.Vector3(0, top, z - .31), [sw + .1, .028, .025], 0);
    }
    for (const y of [.1, .55]) batch.add(M.brass, new T.Vector3(0, y, standZ - .26), [sw, .025, .02], 0);
    for (const side of [-1, 1]) batch.add(M.shelfWood, new T.Vector3(side * (sw / 2 - .1), .55, standZ - .26), [.14, 1.1, .06], 0);
    const sgn = new T.Mesh(new T.PlaneGeometry(1.3, .25), new T.MeshBasicMaterial({ map: canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#1c120a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0c48a'; g.font = '600 34px "Cinzel", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(pers ? 'YOUR SAVED BOOKS' : 'FROM THIS WING', w / 2, h / 2); }) }));
    sgn.position.set(0, .8, standZ - .26); sgn.rotation.y = Math.PI; G.add(sgn);
    function placeBooks(arr, group) {
      arr.forEach((b, k) => {
        const r = ROOMS.find(x => x.id === b.room);
        const g = makeBookMesh(b, r, 1);
        g.userData.room = room.id;
        const t = Math.floor(k / PER), inRow = Math.min(PER, arr.length - t * PER), x = (k % PER - (inRow - 1) / 2) * .75;
        g.position.set(-x, 1.13 + t * .55 + .25, standZ + t * .5); g.rotation.y = Math.PI; g.rotation.x = -.12;
        g.userData.restZ = g.position.z;
        group.add(g); W.books.set(room.id + ':' + b.id, g); W.clickables.push(g);
        if (!pers) distant.add(M.book, g.position, [.34, .48, .075], 0);
      });
    }
    placeBooks(list, detail);
    wing.far = new T.Group(); G.add(wing.far); distant.build(wing.far);
    if (pers) { W.personalGroup = new T.Group(); detail.add(W.personalGroup); W.personalPlace = placeBooks; }
    // door back to hall
    const back = new T.Mesh(new T.BoxGeometry(CORW * 2, 6, .5), new T.MeshBasicMaterial({ visible: false }));
    back.position.set(0, 3, W0 + .6); G.add(back); back.userData = { kind: 'door', room: 'hall', label: 'Return to the Grand Hall' }; W.clickables.push(back);

    const startAnimation = W.animated.length;
    decorate(room.id, G, M, batch, i);
    buildWingLore(room.id, G);
    wing.animate = W.animated.splice(startAnimation);
    batch.build(G);
  }
  function decorate(id, G, M, batch, i) {
    const cz = W0 + 15;
    const tables = (n, lamps) => {
      for (let k = 0; k < n; k++) {
        const z = W0 + 10 + k * 6;
        for (const s of [-1, 1]) {
          const x = s * 3.2;
          solidBox(i, x - s * 1.05, x + s * 1.65, z - 1.95, z + 1.95);
          batch.add(M.wood, new T.Vector3(x, .76, z), [1.6, .07, 3.4], 0);
          for (const ox of [-.7, .7]) for (const oz of [-1.5, 1.5]) batch.add(M.darkWood, new T.Vector3(x + ox, .38, z + oz), [.08, .76, .08], 0);
          if (lamps) {
            const sh = new T.Mesh(new T.CylinderGeometry(.08, .22, .16, 16, 1, true, 0, Math.PI), M.green); sh.position.set(x, 1.15, z); sh.rotation.z = Math.PI / 2; G.add(sh);
            batch.add(M.brass, new T.Vector3(x, .95, z), [.03, .4, .03], 0);
          }
          for (const oz of [-1, 0, 1]) batch.add(M.velvet, new T.Vector3(x + s * 1.1, .45, z + oz), [.45, .08, .45], 0);
        }
      }
    };
    const spin = (obj, sp, axis) => W.animated.push(t => { obj.rotation[axis || 'y'] = t * sp; });
    // this wing's Ask object: beside the display stand, in view from the doorway and turned toward it
    placeAsk(id, G, 4.25, 0, W0 + 7.2, -2.42, id, { solid: .95, build: id === 'personal' ? { name: W.deskName } : null });
    if (id === 'science') {
      const orr = new T.Group(); orr.position.set(0, 0, cz); G.add(orr); solidCircle(i, 0, cz, 1.9);
      const base = new T.Mesh(new T.CylinderGeometry(1.2, 1.5, 1, 24), M.darkWood); base.position.y = .5; orr.add(base);
      const sun = new T.Mesh(new T.SphereGeometry(.5, 24, 16), new T.MeshBasicMaterial({ color: 0xffc070 })); sun.position.y = 3; orr.add(sun);
      [1.4, 2.2, 3.1, 4.2].forEach((r, k) => {
        const ring = new T.Mesh(new T.TorusGeometry(r, .02, 6, 64), M.brass); ring.rotation.x = Math.PI / 2; ring.position.y = 3; orr.add(ring);
        const arm = new T.Group(); arm.position.y = 3; orr.add(arm);
        const pl = new T.Mesh(new T.SphereGeometry(.12 + k * .05, 16, 12), new T.MeshStandardMaterial({ color: [0x9aa0a8, 0xd8a868, 0x4a7ab0, 0xc0583a][k], roughness: .5 })); pl.position.x = r; arm.add(pl);
        spin(arm, .4 / (k + 1));
      });
      const post = new T.Mesh(new T.CylinderGeometry(.06, .06, 2), M.brass); post.position.y = 2; orr.add(post);
      tables(1, true);
    } else if (id === 'cs') {
      const eng = new T.Group(); eng.position.set(0, 0, cz); G.add(eng); solidBox(i, -1.6, 1.6, cz - 1.05, cz + 1.05);
      const frame = (x, z) => batch.add(M.brass, toLocalBatch(x, 2, cz + z), [.08, 4, .08], 0);
      const toLocalBatch = (x, y, z) => new T.Vector3(x, y, z);
      for (const x of [-1, 1]) for (const z of [-1, 1]) frame(x * 1.2, z * .6);
      for (let c = 0; c < 4; c++) {
        const col = new T.Group(); col.position.set(-.9 + c * .6, 0, 0); eng.add(col);
        for (let k = 0; k < 8; k++) { const wheel = new T.Mesh(new T.CylinderGeometry(.22, .22, .08, 20), M.brass); wheel.position.y = .6 + k * .42; col.add(wheel); }
        const ax = new T.Mesh(new T.CylinderGeometry(.03, .03, 3.6), M.iron); ax.position.y = 2; col.add(ax);
        spin(col, (c % 2 ? -1 : 1) * .3);
      }
      const slab = new T.Mesh(new T.BoxGeometry(2.8, .1, 1.6), M.darkWood); slab.position.y = 4.05; eng.add(slab);
      tables(1, true);
    } else if (id === 'history') {
      const globe = new T.Group(); globe.position.set(0, 0, cz); G.add(globe); solidCircle(i, 0, cz, 1.35);
      for (let z = W0 + 9; z < W1 - 3; z += 6) for (const s of [-1, 1]) solidCircle(i, s * 4.2, z, .7);
      const stand = new T.Mesh(new T.CylinderGeometry(.3, .9, 1.2, 16), M.darkWood); stand.position.y = .6; globe.add(stand);
      const gTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#c9b48a'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a6a3e'; for (let k = 0; k < 14; k++) { g.beginPath(); g.ellipse(rr(0, w), rr(40, h - 40), rr(20, 70), rr(15, 45), rr(0, 3), 0, 7); g.fill(); } g.strokeStyle = 'rgba(60,40,20,.4)'; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
      const sph = new T.Mesh(new T.SphereGeometry(1.2, 32, 24), new T.MeshStandardMaterial({ map: gTex, roughness: .6 })); sph.position.y = 2.5; sph.rotation.z = .4; globe.add(sph); spin(sph, .1);
      const mer = new T.Mesh(new T.TorusGeometry(1.32, .04, 6, 48), M.brass); mer.position.y = 2.5; mer.rotation.z = .4; globe.add(mer);
      for (let z = W0 + 9; z < W1 - 3; z += 6) for (const s of [-1, 1]) { const c = new T.Mesh(new T.CylinderGeometry(.35, .4, 7, 16), M.stoneTrim); c.position.set(s * 4.2, 3.5, z); c.castShadow = true; G.add(c); const cap = new T.Mesh(new T.BoxGeometry(1, .3, 1), M.stoneTrim); cap.position.set(s * 4.2, 7.1, z); G.add(cap); }
      for (const s of [-1, 1]) { const ban = new T.Mesh(new T.PlaneGeometry(1.2, 4), new T.MeshStandardMaterial({ color: 0x5a1e14, side: T.DoubleSide, roughness: .9 })); ban.position.set(s * 4.2, 9.5, W0 + 15); ban.rotation.y = Math.PI / 2; G.add(ban); }
    } else if (id === 'philosophy') {
      for (let k = 0; k < 6; k++) {
        const s = k % 2 ? 1 : -1, z = W0 + 10 + Math.floor(k / 2) * 6;
        batch.add(M.stoneTrim, new T.Vector3(s * 4, .75, z), [.8, 1.5, .8], 0); solidBox(i, s * 4 - .7, s * 4 + .7, z - .7, z + .7);
        const head = new T.Mesh(new T.SphereGeometry(.32, 20, 16), M.bust); head.scale.set(1, 1.2, 1.05); head.position.set(s * 4, 2.05, z); head.castShadow = true; G.add(head);
        const torso = new T.Mesh(new T.CylinderGeometry(.2, .45, .55, 16), M.bust); torso.position.set(s * 4, 1.72, z); G.add(torso);
      }
      const pool = new T.Mesh(new T.CylinderGeometry(1.6, 1.7, .5, 32), M.stoneTrim); pool.position.set(0, .25, cz); G.add(pool); solidCircle(i, 0, cz, 2.0);
      const water = new T.Mesh(new T.CircleGeometry(1.45, 32), new T.MeshStandardMaterial({ color: 0x1c2a30, roughness: .05, metalness: .3 })); water.rotation.x = -Math.PI / 2; water.position.set(0, .48, cz); G.add(water);
    } else if (id === 'literature') {
      tables(3, true);
      const fire = new T.Mesh(new T.BoxGeometry(2.4, 1.8, .6), M.stoneTrim); fire.position.set(0, .9, W1 - 1.5); G.add(fire); solidBox(i, -1.5, 1.5, W1 - 2.1, W1);
    } else if (id === 'math') {
      const solids = [new T.TetrahedronGeometry(.8), new T.OctahedronGeometry(.8), new T.IcosahedronGeometry(.8), new T.DodecahedronGeometry(.8), new T.BoxGeometry(1, 1, 1)];
      solids.forEach((geo, k) => {
        const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0xd8b878, metalness: .9, roughness: .25, wireframe: k % 2 === 0 }));
        const z = W0 + 9 + k * 3.5, y = 3.2 + (k % 2) * 1.2; m.position.set(0, y, z); G.add(m);
        W.animated.push(t => { m.rotation.x = t * .2 + k; m.rotation.y = t * .3; m.position.y = y + Math.sin(t * .6 + k) * .25; });
      });
      tables(2, true);
      const board = new T.Mesh(new T.PlaneGeometry(5, 2.5), new T.MeshStandardMaterial({ map: canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#1e2a22'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(240,235,220,.8)'; g.fillStyle = 'rgba(240,235,220,.85)'; g.lineWidth = 2; g.font = '22px Georgia'; g.fillText('a² + b² = c²', 30, 50); g.fillText('e^(iπ) + 1 = 0', 30, 100); g.fillText('V − E + F = 2', 30, 150); g.fillText('∑ 1/n² = π²/6', 30, 200); g.beginPath(); g.moveTo(330, 200); g.lineTo(460, 200); g.lineTo(330, 80); g.closePath(); g.stroke(); g.beginPath(); g.arc(395, 140, 40, 0, 7); g.stroke(); }) }));
      board.position.set(0, 1.9, W1 - .4); board.rotation.y = Math.PI; G.add(board);
    } else if (id === 'art') {
      for (let k = 0; k < 4; k++) {
        const s = k % 2 ? 1 : -1, z = W0 + 10 + Math.floor(k / 2) * 7;
        for (const o of [-.4, .4]) batch.add(M.wood, new T.Vector3(s * 3.5 + o, 1, z), [.05, 2.2, .05], 0);
        solidBox(i, s * 3.5 - .8, s * 3.5 + .8, z - .6, z + .6);
        const pTex = canvasTex(256, 200, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, ['#c9d4dc', '#e8c898', '#a8b8a0', '#d8b0a0'][k]); gr.addColorStop(1, ['#5a6a50', '#8a5a3a', '#3a4a5a', '#6a4a3a'][k]); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let j = 0; j < 40; j++) { g.fillStyle = `hsla(${rr(10, 60)},${rr(20, 50)}%,${rr(25, 70)}%,.5)`; g.beginPath(); g.ellipse(rr(0, w), rr(h * .4, h), rr(5, 40), rr(3, 18), 0, 0, 7); g.fill(); } g.strokeStyle = '#7a5a30'; g.lineWidth = 10; g.strokeRect(0, 0, w, h); });
        const cv = new T.Mesh(new T.PlaneGeometry(1.2, .95), new T.MeshStandardMaterial({ map: pTex, roughness: .8 })); cv.position.set(s * 3.5, 1.6, z); cv.rotation.y = -s * Math.PI / 2 * .5 + (s < 0 ? Math.PI / 2 : -Math.PI / 2) * 0 + (s < 0 ? .6 : -.6); G.add(cv);
      }
      const ped = new T.Mesh(new T.BoxGeometry(1.2, 1.2, 1.2), M.stoneTrim); ped.position.set(0, .6, cz); G.add(ped); solidBox(i, -.95, .95, cz - .95, cz + .95);
      const fig = new T.Mesh(new T.TorusKnotGeometry(.5, .16, 120, 16, 2, 3), M.bust); fig.position.set(0, 2, cz); G.add(fig); spin(fig, .15);
    } else if (id === 'personal') {
      const fire = new T.Mesh(new T.BoxGeometry(3, 2.4, .8), M.stoneTrim); fire.position.set(0, 1.2, W1 - .6); G.add(fire);
      solidBox(i, -1.8, 1.8, W1 - 1.4, W1); for (const s of [-1, 1]) solidBox(i, s * 2 - .95, s * 2 + .95, W1 - 5.3, W1 - 3.7); solidBox(i, -.95, .95, W1 - 5.4, W1 - 4.2);
      const hearth = new T.Mesh(new T.PlaneGeometry(1.6, 1), new T.MeshBasicMaterial({ color: 0xff8a3a })); hearth.position.set(0, .7, W1 - 1.05); hearth.rotation.y = Math.PI; G.add(hearth);
      W.animated.push(t => { hearth.material.color.setHSL(.07 + Math.sin(t * 7) * .01, 1, .45 + Math.sin(t * 11) * .05 + Math.sin(t * 3.3) * .04); });
      const fl = addPointLight(new T.Vector3(), 0xff9a50, 1.2, 14); if (fl) { G.updateMatrixWorld(); fl.position.copy(G.localToWorld(new T.Vector3(0, 1.2, W1 - 2.5))); W.animated.push(t => { fl.intensity = 1.1 + Math.sin(t * 9) * .15 + Math.sin(t * 13) * .1; }); }
      for (const s of [-1, 1]) { batch.add(M.velvet, new T.Vector3(s * 2, .5, W1 - 4.5), [1.3, 1, 1.2], 0); batch.add(M.velvet, new T.Vector3(s * 2, 1.2, W1 - 4), [1.3, 1, .3], 0); }
      batch.add(M.darkWood, new T.Vector3(0, .5, W1 - 4.8), [1.4, .08, .8], 0);
    } else if (id === 'forbidden') {
      // iron gate at hall end of the corridor
      const gate = new T.Group(); gate.position.set(0, 0, COR0 + 2); G.parent.add(gate);
      const bars = new T.Group(); gate.add(bars);
      for (let x = -CORW; x <= CORW + .01; x += .35) { const b = new T.Mesh(new T.CylinderGeometry(.03, .03, 6), M.iron); b.position.set(x, 3, 0); bars.add(b); const tip = new T.Mesh(new T.ConeGeometry(.06, .2, 6), M.iron); tip.position.set(x, 6.1, 0); bars.add(tip); }
      for (const y of [.6, 3, 5.4]) { const r = new T.Mesh(new T.BoxGeometry(CORW * 2, .06, .06), M.iron); r.position.y = y; bars.add(r); }
      const chainMat = M.iron;
      for (let k = 0; k < 12; k++) { const ln = new T.Mesh(new T.TorusGeometry(.07, .015, 5, 10), chainMat); ln.position.set(-1 + k * .17, 3 + Math.sin(k / 11 * Math.PI) * -.4, .05); ln.rotation.y = k % 2 ? Math.PI / 2 : 0; bars.add(ln); }
      const hit = new T.Mesh(new T.BoxGeometry(CORW * 2, 6, .4), new T.MeshBasicMaterial({ visible: false })); hit.position.y = 3; gate.add(hit);
      hit.userData = { kind: 'gate', label: 'A sealed iron gate. Click to unseal the Forbidden Archives' }; W.clickables.push(hit);
      W.gate = { bars, hit };
      // dark tomes floating
      for (let k = 0; k < 14; k++) {
        const b = new T.Mesh(new T.BoxGeometry(.34, .48, .08), new T.MeshStandardMaterial({ color: 0x1a0c0a, roughness: .5, emissive: 0x200404 }));
        const p = new T.Vector3(rr(-4, 4), rr(2.5, 8), rr(W0 + 8, W1 - 4)); b.position.copy(p); G.add(b);
        W.animated.push(t => { b.position.y = p.y + Math.sin(t * .5 + k) * .3; b.rotation.y = t * .2 + k; b.rotation.x = Math.sin(t * .3 + k) * .4; });
      }
      for (const s of [-1, 1]) for (let z = W0 + 6; z < W1; z += 8) { const cnd = new T.Mesh(new T.CylinderGeometry(.04, .04, .3, 8), M.bust); cnd.position.set(s * 5.5, 1.3, z); G.add(cnd); const fl = new T.Mesh(new T.SphereGeometry(.04, 6, 6), new T.MeshBasicMaterial({ color: 0xff7030 })); fl.position.set(s * 5.5, 1.5, z); G.add(fl); batch.add(M.iron, new T.Vector3(s * 5.5, .6, z), [.2, 1.2, .2], 0); }
      const altar = new T.Mesh(new T.BoxGeometry(2, 1, 1.2), M.stoneTrim); altar.position.set(0, .5, cz + 4); G.add(altar); solidBox(i, -1.3, 1.3, cz + 3.1, cz + 4.9);
    }
  }

  function buildDust(n) {
    const pos = new Float32Array(n * 3), sd = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      let p;
      if (k < n * .55) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 15; p = [Math.sin(a) * r, rr(.5, 26), Math.cos(a) * r]; }
      else { const wi = Math.floor(rnd() * WINGS.length); const v = toWorld(wi, rr(W0 + 1, W1 - 1), rr(-6, 6), rr(.5, 12)); p = [v.x, v.y, v.z]; }
      pos.set(p, k * 3); sd[k] = rnd();
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new T.BufferAttribute(sd, 1));
    const pts = new T.Points(g, dustMaterial(W.renderer.getPixelRatio())); pts.frustumCulled = false; W.scene.add(pts); W.dust = pts;
  }

  // ---------- region / collision ----------
  function regionAt(x, z) {
    const r = Math.hypot(x, z);
    if (r < HR - 1.3) return { id: 'hall', maxY: GAL[2] + EYE + 4 };
    for (let i = 0; i < WINGS.length; i++) {
      const { along, lat } = toLocal(i, x, z);
      if (along > COR0 - 1 && along < COR1 + .6 && Math.abs(lat) < CORW - .4) {
        if (WINGS[i].id === 'forbidden' && !W.gateOpen && along > COR0 + 1.6) return null;
        return { id: WINGS[i].id, maxY: 4.4, corridor: true, wing: i, along };
      }
      if (along >= COR1 + .6 && along < W1 - 1 && Math.abs(lat) < WW - 1.6) return { id: WINGS[i].id, maxY: 10, wing: i, along, lat };
    }
    return null;
  }
  function obstacle(x, z) {
    if (Math.hypot(x, z) < 4.9) return true; // stair + desk
    return false;
  }
  // furniture in the wings, in wing coordinates (lat = across, along = into the wing): boxes and circles
  const solidBox = (i, x0, x1, z0, z1) => W.solids.push({ i, x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) });
  const solidCircle = (i, x, z, r) => W.solids.push({ i, x, z, r });
  function inFurniture(x, z) {
    const r = regionAt(x, z); if (!r || r.wing == null || r.corridor) return false;
    const { along, lat } = toLocal(r.wing, x, z);
    for (const o of W.solids) {
      if (o.i !== r.wing) continue;
      if (o.r != null ? Math.hypot(lat - o.x, along - o.z) < o.r : lat > o.x0 && lat < o.x1 && along > o.z0 && along < o.z1) return true;
    }
    return false;
  }
  function canStand(x, z, y) { const r = regionAt(x, z); if (!r || y > r.maxY) return false; if (y < 3 && askBlocked(x, z)) return false;
    // walking into a table or exhibit is blocked; stepping out of one (if you ever start inside) is always allowed
    if (y < 3.2 && inFurniture(x, z) && !inFurniture(W.pos.x, W.pos.z)) return false; if (obstacle(x, z) && y < 17 && Math.hypot(x, z) <= Math.hypot(W.pos.x, W.pos.z)) return false; return true; }

  // ---------- camera travel ----------
  function travelPath(pts, finalYaw, onDone, dur) {
    if (pts.length < 2) { W.yaw = finalYaw; onDone && onDone(); return; }
    if (reducedMotion.matches) {
      W.pos.copy(pts[pts.length-1]); W.yaw=finalYaw; W.pitch=W.pitchT||0;
      if (onDone) onDone();
      return;
    }
    const curve = new T.CatmullRomCurve3(pts, false, 'centripetal');
    const len = curve.getLength();
    W.travel = { curve, t: 0, dur: dur || Math.min(3.4, Math.max(1, len / 13)), y0: W.yaw, p0: W.pitch, finalYaw, onDone };
  }
  function roomPoint(id, along) {
    if (id === 'hall') return new T.Vector3(0, EYE, 9);
    const i = WINGS.findIndex(w => w.id === id); return toWorld(i, along, 0, EYE);
  }
  function hallArc(pts, from, to, r) {
    let d = to - from; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const n = Math.max(1, Math.ceil(Math.abs(d) / .7));
    for (let k = 0; k <= n; k++) { const a = from + d * k / n; pts.push(new T.Vector3(Math.sin(a) * r, EYE, Math.cos(a) * r)); }
  }
  function travelTo(id) {
    if (W.openBook) closeBook();
    if (W.travel) return;
    const cur = regionAt(W.pos.x, W.pos.z) || { id: 'hall' };
    const pts = [W.pos.clone()];
    let ang;
    if (cur.id !== 'hall') {
      const i = cur.wing;
      if (id === cur.id) { pts.push(toWorld(i, W0 + 2.5, 0, EYE)); return travelPath(dedupe(pts), wingYaw(i)); }
      pts.push(toWorld(i, COR1 - 1, 0, EYE), toWorld(i, HR - 2.5, 0, EYE)); ang = wingAngle(i);
    } else {
      ang = Math.atan2(W.pos.x, W.pos.z);
      if (Math.hypot(W.pos.x, W.pos.z) < 9 || W.pos.y > EYE + .3) pts.push(new T.Vector3(Math.sin(ang) * 10.5, EYE, Math.cos(ang) * 10.5));
    }
    if (id === 'hall') {
      pts.push(new T.Vector3(Math.sin(ang) * 11, EYE, Math.cos(ang) * 11));
      return travelPath(dedupe(pts), yawFacing(-Math.sin(ang), -Math.cos(ang)));
    }
    const j = WINGS.findIndex(w => w.id === id); if (j < 0) return;
    if (id === 'forbidden' && !W.gateOpen) { W.gateOpen = true; animateGate(); }
    hallArc(pts, ang, wingAngle(j), 10.5);
    pts.push(toWorld(j, HR - 2.5, 0, EYE), toWorld(j, COR1 - 1, 0, EYE), toWorld(j, W0 + 2.5, 0, EYE));
    travelPath(dedupe(pts), wingYaw(j));
  }
  const wingYaw = i => { const a = wingAngle(i); return yawFacing(Math.sin(a), Math.cos(a)); };
  function dedupe(pts) { return pts.filter((p, k) => k === 0 || p.distanceTo(pts[k - 1]) > .5); }

  function animateGate() {
    if (!W.gate) return;
    const b = W.gate.bars; const y0 = b.position.y; const t0 = performance.now();
    W.gate.hit.userData.label = 'The gate stands open';
    const step = () => { const t = Math.min(1, (performance.now() - t0) / 1800); b.position.y = y0 + ease(t) * 5.6; if (t < 1) requestAnimationFrame(step); };
    step();
  }

  // ---------- books: focus & open ----------
  function findBookObj(id) {
    if (W.room === 'hall') return W.books.get('float:' + id);
    return W.books.get(W.room + ':' + id) || null;
  }
  function focusBook(g) {
    if (W.openBook) return;
    const f = g.userData.float; if (f) f.paused = true;
    g.updateMatrixWorld();
    const wp = new T.Vector3(); g.getWorldPosition(wp);
    const n = new T.Vector3(0, 0, 1).applyQuaternion(g.getWorldQuaternion(new T.Quaternion())); n.y = 0; n.normalize();
    const target = wp.clone().addScaledVector(n, f ? 1.4 : 1.05); target.y = Math.max(EYE * .9, wp.y + .15);
    if (f) target.y = wp.y + .1;
    const pts = dedupe([W.pos.clone(), W.pos.clone().lerp(target, .5), target]);
    const yaw = yawFacing(-n.x, -n.z);
    const pitch = Math.atan2(wp.y - target.y, wp.distanceTo(target)) ;
    if (pts.length < 2) pts.push(target.clone().add(new T.Vector3(0, .001, 0)));
    W.pitchT = pitch;
    travelPath(pts, yaw, () => openBookAnim(g), 1.2);
  }
  function openBookAnim(g) {
    W.openBook = g; const h = g.userData.hinge, t0 = performance.now();
    const step = () => { if (W.openBook !== g) return; const t = reducedMotion.matches ? 1 : Math.min(1, (performance.now() - t0) / 900); h.rotation.y = -ease(t) * 2.6; if (t < 1) requestAnimationFrame(step); else W.cb.openBook && W.cb.openBook(g.userData.id); };
    step();
  }
  function closeBook() {
    const g = W.openBook; if (!g) return; W.openBook = null;
    const h = g.userData.hinge, r0 = h.rotation.y, t0 = performance.now();
    const step = () => { if (W.openBook === g) return; const t = reducedMotion.matches ? 1 : Math.min(1, (performance.now() - t0) / 700); h.rotation.y = r0 * (1 - ease(t)); if (t < 1) requestAnimationFrame(step); else if (g.userData.float) g.userData.float.paused = false; };
    step();
  }

  // ---------- input ----------
  function bindInput(el) {
    const down = { x: 0, y: 0, t: 0, id: null, look: false };
    el.addEventListener('pointerdown', e => {
      down.x = e.clientX; down.y = e.clientY; down.t = performance.now(); down.id = e.pointerId; down.look = true; down.lx = e.clientX; down.ly = e.clientY;
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
    });
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      W.mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); W.mouseClient = [e.clientX, e.clientY];
      if (down.look && e.pointerId === down.id && !W.travel && !W.openBook) {
        const sens = (e.pointerType === 'touch' ? .006 : .0035) * (W.fov / 62) * W.sens; W.levelT = false;
        W.yaw -= (e.clientX - down.lx) * sens; W.pitch -= (e.clientY - down.ly) * sens; W.pitch = Math.max(-1.3, Math.min(1.3, W.pitch));
        down.lx = e.clientX; down.ly = e.clientY;
      }
    });
    const up = e => {
      if (e.pointerId !== down.id) return; down.look = false; down.id = null;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (moved < 7 && performance.now() - down.t < 450) {
        const r = el.getBoundingClientRect(); W.mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
        click();
      }
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', () => { W.mouse.set(-9, -9); });
    el.addEventListener('wheel', e => { e.preventDefault(); W.fovT = Math.max(24, Math.min(78, W.fovT + e.deltaY * .03)); }, { passive: false });
  }
  function bindKeyboard() {
    addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea,select')) return; W.keys[e.code] = true; if (e.code === 'KeyF' && W.running && !e.repeat) setFly(!W.fly); if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && W.running) e.preventDefault(); });
    addEventListener('keyup', e => { W.keys[e.code] = false; });
    addEventListener('blur', () => { W.keys = {}; });
  }
  function pick() {
    W.ray.setFromCamera(W.mouse, W.camera); W.ray.far = 40;
    const hits = W.ray.intersectObjects(W.targets, true);
    for (const h of hits) { let o = h.object; const root = o.userData.root || o; if (root.userData && root.userData.kind) { if (root.userData.kind === 'gate' && W.gateOpen) continue; return root; } }
    return null;
  }
  function click() {
    if (W.travel) return;
    const o = pick(); if (!o) { if (W.openBook) { closeBook(); } return; }
    const d = o.userData;
    if (d.kind === 'book') { if (W.openBook) closeBook(); focusBook(o); }
    else if (d.kind === 'door') travelTo(d.room);
    else if (d.kind === 'portal') goToPortal();
    else if (d.kind === 'lore') W.cb.lore && W.cb.lore(d.frag);
    else if (d.kind === 'key') { if (d.entry && d.entry.visible) W.cb.key && W.cb.key(d.key); }
    else if (d.kind === 'gate') { W.gateOpen = true; animateGate(); W.cb.toast && W.cb.toast('The gate rises. The Forbidden Archives are open.'); }
    else if (d.kind === 'shelf') W.cb.shelf && W.cb.shelf(d.room);
    else if (d.kind === 'ask') W.cb.ask && W.cb.ask(d.ask);
  }

  // ---------- loop ----------
  function updateTargets() {
    W.targets = W.clickables.filter(o => {
      const d = o.userData;
      if (d.kind === 'book') return d.float ? W.room === 'hall' : d.room === W.room;
      return d.kind !== 'shelf' || d.room === W.room;
    });
  }
  const frustum = new T.Frustum(), viewProjection = new T.Matrix4();
  function updateWings(reg) {
    W.camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(W.camera.projectionMatrix, W.camera.matrixWorldInverse));
    W.wings.forEach(({ group, entry, portal, detail, far }, i) => {
      const { along, lat } = toLocal(i, W.pos.x, W.pos.z);
      // Extend the diagonal between opposite corridor corners back into the hall.
      const width = CORW + .3;
      const limit = width * (1 + 2 * Math.max(0, COR0 - along) / (W0 - COR0));
      group.parent.visible = reg?.wing === i || frustum.intersectsSphere(entry);
      group.visible = reg?.wing === i || (along < COR0 && Math.abs(lat) <= limit && frustum.intersectsSphere(portal));
      detail.visible = reg?.wing === i;
      far.visible = !detail.visible;
    });
    if (W.wingLight) {
      const wing = W.wings[reg?.wing];
      W.wingLight.intensity = wing ? wing.intensity * Math.min(1, Math.max(0, (reg.along - COR0) / 10)) : 0;
      if (wing) { W.wingLight.position.copy(wing.lightPos); W.wingLight.color.setHex(wing.color); }
    }
  }
  const localEye = new T.Vector3();
  function frame(now) {
    if (!W.running) return;
    W.frameId = requestAnimationFrame(frame);
    if (document.hidden) return;
    const elapsed = Math.max(0, (now - W.lastT) / 1000), dt = Math.min(.05, elapsed); W.lastT = now; const t = now / 1000;
    W.fpsN++; W.fpsT += elapsed; if (W.fpsT > .5) { W.fps = Math.round(W.fpsN / W.fpsT); W.fpsN = 0; W.fpsT = 0; W.cb.fps && W.cb.fps(W.fps); }
    // movement
    if (W.travel) {
      const tr = W.travel; tr.t += dt / tr.dur; const u = Math.min(1,tr.t), k=u*u*(3-2*u);
      const p = tr.curve.getPointAt(k); W.pos.copy(p);
      const tan = tr.curve.getTangentAt(Math.min(.999, k)); const ty = Math.abs(tan.x) + Math.abs(tan.z) > .05 ? yawFacing(tan.x, tan.z) : tr.finalYaw;
      const target = lerpAng(ty, tr.finalYaw, ease(Math.max(0, (u-.55)/.45)));
      W.yaw = lerpAng(W.yaw, target, 1 - Math.exp(-dt * 9)); W.pitch += ((W.pitchT ?? 0) - W.pitch) * Math.min(1, dt * 4);
      if (tr.t >= 1) { W.travel = null; W.yaw = tr.finalYaw; const cb = tr.onDone; if (cb) cb(); else W.pitchT = 0; }
    } else if (!W.openBook) {
      W.pitchT = undefined;
      if (W.levelT) { W.pitch += -W.pitch * Math.min(1, dt * 5); if (Math.abs(W.pitch) < .002) { W.pitch = 0; W.levelT = false; } }
      const k = W.keys; let fx = 0, fz = 0;
      if (k.KeyW || k.ArrowUp) fz += 1; if (k.KeyS || k.ArrowDown) fz -= 1; if (k.KeyA || k.ArrowLeft) fx -= 1; if (k.KeyD || k.ArrowRight) fx += 1;
      fx += W.move.x; fz += W.move.y;
      const sp = (k.ShiftLeft || k.ShiftRight || W.run ? 9 : 4.5);
      const fwd = new T.Vector3(-Math.sin(W.yaw), 0, -Math.cos(W.yaw)), right = new T.Vector3(Math.cos(W.yaw), 0, -Math.sin(W.yaw));
      const want = fwd.multiplyScalar(fz).add(right.multiplyScalar(fx)); if (want.lengthSq() > 1) want.normalize(); want.multiplyScalar(sp);
      W.vel.lerp(want, Math.min(1, dt * 8));
      const nx = W.pos.x + W.vel.x * dt, nz = W.pos.z + W.vel.z * dt;
      if (canStand(nx, W.pos.z, W.pos.y)) W.pos.x = nx; else W.vel.x = 0;
      if (canStand(W.pos.x, nz, W.pos.y)) W.pos.z = nz; else W.vel.z = 0;
      let vy = W.vert; if (k.Space || k.KeyE) vy += 1; if (k.KeyC || k.KeyQ) vy -= 1;
      if (vy && !W.fly) setFly(true);
      if (W.fly && vy) { const ny = Math.max(EYE, W.pos.y + vy * 4 * dt); const r = regionAt(W.pos.x, W.pos.z); if (r && ny <= r.maxY) W.pos.y = ny; }
      if (!W.fly && W.pos.y > EYE) W.pos.y = Math.max(EYE, W.pos.y - Math.max(2, (W.pos.y - EYE) * 2.2) * dt); // walking: glide back down to the floor
    }
    W.camera.position.copy(W.pos); W.camera.rotation.set(W.pitch, W.yaw, 0, 'YXZ');
    if (W.fov !== W.fovT) {
      W.fov += (W.fovT-W.fov)*(1-Math.exp(-dt*9));
      if (Math.abs(W.fovT-W.fov)<.01) W.fov=W.fovT;
      W.camera.fov=W.fov; W.camera.updateProjectionMatrix();
    }
    // room tracking
    const reg = regionAt(W.pos.x, W.pos.z); const rid = reg ? reg.id : W.room;
    if (window.Ask) Ask.update('world', W.camera, W.renderer.domElement, W.travel || W.openBook ? null : askEntries(rid));
    if (W.loreList.length) updateLore(performance.now() / 1000, rid);
    updateWings(reg);
    if (W.lastShelfPos.distanceToSquared(W.pos) > .04) {
      W.lastShelfPos.copy(W.pos);
      const radius = { low: 1.55, medium: 3.8, high: 5, ultra: 7 }[W.q];
      for (const mesh of W.shelves) {
        // Project the far end of each wall section onto the doorway.
        const wall = mesh.userData.wall;
        if (wall) {
          const {along, lat} = toLocal(wall.i, W.pos.x, W.pos.z);
          const x = wall.side * lat;
          const far = mesh.position.z + Math.max(Math.abs(mesh.boundingBox.min.x), mesh.boundingBox.max.x) + .3;
          if (along < W0 - 1 && x + (WW - .7 - x) * (W0 - along) / (far - along) > CORW + .5) {
            mesh.visible = false;
            continue;
          }
        }
        localEye.copy(W.pos).applyMatrix4(mesh.userData.local);
        const box = mesh.boundingBox;
        const distance = box.distanceToPoint(localEye), near = distance < radius;
        const side = localEye.x > box.max.x+1 ? 1 : localEye.x < box.min.x-1 ? -1 : 0;
        const height = localEye.y > box.max.y+1 ? 1 : localEye.y < box.min.y-1 ? -1 : 0;
        mesh.visible = localEye.z > -.05;
        mesh.geometry = near ? Bindings.folio : W.q==='low' && distance>9 && localEye.z>distance*.6 ? Bindings.spines : Bindings.distantShape(side,height);
        mesh.material = near ? Bindings.material : Bindings.farMaterial;
      }
    }
    if (rid !== W.room) { W.room = rid; updateTargets(); W.cb.room && W.cb.room(rid); }
    if (W.q!=='low' || !W.lastMapTime || now-W.lastMapTime>=80) {
      W.cb.map?.(W.pos, W.yaw, W.room);
      W.lastMapTime=now;
    }
    const fogT = W.room === 'forbidden' ? .05 : .011; W.scene.fog.density += (fogT - W.scene.fog.density) * Math.min(1, dt * 2);
    // floaters & animations
    for (const f of W.floaters) {
      const far=!f.paused && f.g.position.distanceToSquared(W.pos)>20;
      if (f.far!==far) {
        f.far=far;
        for (const part of f.g.children) part.visible=part===f.proxy ? far : !far;
      }
      if (f.paused) continue;
      if (!reducedMotion.matches) {
        f.a += f.sp * dt;
        f.bob += dt;
      }
      const drift = Math.sin(f.bob*.8);
      f.g.position.set(Math.sin(f.a)*f.r, f.y+drift*.18, Math.cos(f.a)*f.r);
      f.g.rotation.set(Math.sin(f.bob*.5)*.08, f.a+.1*drift, .05*Math.cos(f.bob*.7));
    }
    for (const wing of W.wings) if (wing.group.visible) for (const fn of wing.animate) fn(t);
    for (const s of W.shafts) s.material.uniforms.uTime.value = t;
    if (W.portal && W.room === 'hall') { W.portal.animate(t); const d = W.pos.distanceTo(W.portal.centre);
      if (d > 3.2) W.portal.armed = true; else if (d < 1.25 && !W.travel) enterPortal(); }
    if (W.dust) W.dust.material.uniforms.uTime.value = t;
    // hover
    const o = (W.travel || W.mouse.x < -2) ? null : pick();
    if (o !== W.hovered) {
      if (W.hovered?.userData.frontMat) W.moving.add(W.hovered);
      W.hovered = o; if (o?.userData.frontMat) W.moving.add(o);
      W.renderer.domElement.style.cursor = o ? 'pointer' : 'grab';
      W.cb.hover && W.cb.hover(o ? o.userData : null, W.mouseClient);
    }
    for (const book of W.moving) {
      const d = book.userData, target = book === W.hovered ? 1 : 0;
      d.lift += (target - d.lift) * (1 - Math.exp(-dt * 10));
      if (Math.abs(d.lift-target)<.002) { d.lift=target; W.moving.delete(book); }
      d.frontMat.emissive.setRGB(.12*d.lift,.065*d.lift,.018*d.lift);
      book.scale.setScalar(1+.055*d.lift);
      if (!d.float && !reducedMotion.matches) book.position.z = d.restZ - .16*d.lift;
    }
    W.renderer.toneMappingExposure = .9 * W.light;
    // Lower 3D resolution in steps only after sustained slow frames.
    if (W.q !== 'ultra' && elapsed > 0 && elapsed < .25) {
      W.sampleTime += elapsed;
      if (++W.sampleFrames === 20) {
        const floor = W.q==='low' ? .52 : .66;
        if (W.sampleTime > .52 && W.renderer.getPixelRatio() > floor+.01) {
          const ratio = Math.max(floor, W.renderer.getPixelRatio()*.82);
          W.renderer.setPixelRatio(ratio);
          W.composer?.setPixelRatio(ratio);
        }
        W.fastSamples = W.sampleTime < .36 ? W.fastSamples+1 : 0;
        const maxRatio = Math.min(devicePixelRatio || 1, QUALITY[W.q].dpr);
        if (W.fastSamples >= 8 && W.renderer.getPixelRatio() < maxRatio) {
          const ratio = Math.min(maxRatio,W.renderer.getPixelRatio()+.1);
          W.renderer.setPixelRatio(ratio);
          W.composer?.setPixelRatio(ratio);
          W.fastSamples=0;
        }
        W.sampleFrames = W.sampleTime = 0;
      }
    }
    if (W.composer) { W.finalPass.uniforms.uTime.value = t; W.finalPass.uniforms.uExposure.value = .78 * W.light; W.composer.render(dt); } else W.renderer.render(W.scene, W.camera);
  }
  function setFly(on) { W.fly = !!on; W.cb.fly && W.cb.fly(W.fly); }
  const lerpAng = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };

  // ---------- public API ----------
  function build(container, q) {
    W.q = q; const Q = QUALITY[q]; W.fastSamples=0;
    if (W.renderer) { W.bloom?.dispose(); W.finalPass?.dispose(); W.composer?.dispose(); W.renderer.dispose(); W.renderer.forceContextLoss && W.renderer.forceContextLoss(); W.renderer.domElement.remove(); }
    W.moving = new Set(); W.hovered = null; W.clickables = []; W.books = new Map(); W.floaters = []; W.animated = []; W.shafts = []; W.gate = null; W.personalGroup = null; W.wings = []; W.askList = []; W.loreList = []; W.keyList = []; W.askSolids = []; W.askDesk = null; W.solids = [];
    if (W.texBuilt !== Q.tex) { W.texScale = Q.tex; makeTextures(); W.texBuilt = Q.tex; W.covers = new Map(); }
    seed = 7;
    const usePost = Q.post && window.THREE_ADDONS;
    const R = new T.WebGLRenderer({ antialias: Q.aa && !usePost, powerPreference: 'high-performance' });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, Q.dpr)); R.setSize(container.clientWidth, container.clientHeight);
    R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = usePost ? T.NoToneMapping : T.ACESFilmicToneMapping; R.toneMappingExposure = .9;
    R.shadowMap.enabled = Q.shadows; R.shadowMap.type = T.PCFSoftShadowMap;
    // Only the fixed hall architecture casts into the sun map.
    R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = Q.shadows;
    container.appendChild(R.domElement); R.domElement.style.cursor = 'grab'; R.domElement.style.touchAction = 'none';
    W.renderer = R;
    const S = new T.Scene(); W.scene = S; S.background = TEX.sky; S.fog = new T.FogExp2(0x1a120a, .011);
    W.camera = new T.PerspectiveCamera(W.fov, container.clientWidth / container.clientHeight, .05, 200);
    W.M = mats();
    // Warm candle-lit balance. Low has no point lights, so its fill is warmer rather than brighter.
    S.add(Q.lights ? new T.HemisphereLight(0xc9d6f2, 0x8a6248, .66) : new T.HemisphereLight(0xffdcb0, 0x5e3f2a, .95));
    S.add(new T.AmbientLight(0xffe0c0, Q.lights ? .17 : .22));
    const sun = new T.DirectionalLight(0xffe3bb, Q.lights ? .92 : .8); sun.position.set(22, 50, 12); sun.target.position.set(0, 0, 0); S.add(sun); S.add(sun.target);
    if (Q.shadows) { sun.castShadow = true; sun.shadow.mapSize.set(Q.shadowMap || 2048, Q.shadowMap || 2048); const c = sun.shadow.camera; c.left = -20; c.right = 20; c.top = 20; c.bottom = -20; c.near = 20; c.far = 80; sun.shadow.bias = -.0005; }
    const batch = new BoxBatch();
    W.shelves = []; W.nearCount = 0;
    buildHall(W.M, batch);

    W.wingLight = addPointLight(new T.Vector3(), 0xffffff, 0, 34);
    W.corridorArch=archBand(CORW*2+.4,3,.25,0,.3);
    W.wingArch=archBand(WW*2+.6,7,.35,0,.4);
    WINGS.forEach((_, i) => buildWing(i, W.M));
    if (W.loreFound) W.loreList.forEach(e => e.found = W.loreFound.has(e.frag));
    batch.build(S, Q.shadows);
    S.updateMatrixWorld(true);
    for (const mesh of W.shelves) {
      mesh.computeBoundingBox();
      mesh.userData.local = mesh.matrixWorld.clone().invert();
      mesh.boundingSphere = mesh.boundingBox.getBoundingSphere(new T.Sphere());
    }
    W.lastShelfPos = new T.Vector3(Infinity,0,0);
    buildDust(Q.dust);
    if (Q.env && W.hallEnv) {
      const env=W.hallEnv;
      [W.M.marble, W.M.brass, W.M.glass, W.M.wood, W.M.floor, W.M.darkWood, W.M.iron].forEach(m => { m.envMap = env; m.envMapIntensity = m === W.M.brass || m === W.M.marble ? 1 : .4; m.needsUpdate = true; });
    }
    if (W.gateOpen && W.gate) W.gate.bars.position.y = 5.6;
    W.sampleFrames = W.sampleTime = 0;
    W.composer = W.finalPass = W.bloom = null;
    if (usePost) {
      const A = window.THREE_ADDONS, size = R.getDrawingBufferSize(new T.Vector2());
      const rt = new T.WebGLRenderTarget(size.x, size.y, { type: T.HalfFloatType, samples: Q.samples || 0 });
      const comp = new A.EffectComposer(R, rt);
      comp.setSize(container.clientWidth, container.clientHeight);
      comp.addPass(new A.RenderPass(S, W.camera));
      // Blur only needs a fraction of the scene resolution.
      class SoftBloom extends A.UnrealBloomPass {
        setSize(w,h) { super.setSize(Math.max(32,w*.5),Math.max(32,h*.5)); }
      }
      const bloom = new SoftBloom(new T.Vector2(size.x / 2, size.y / 2), Q.bloom, .55, .92); comp.addPass(bloom);
      const fin = new A.ShaderPass(finalShader()); comp.addPass(fin);
      W.composer = comp; W.finalPass = fin; W.bloom = bloom;
    }
    bindInput(R.domElement);
    setPersonal(W.personal);
    W.cb.built && W.cb.built({ meshes: countMeshes(), near: W.nearCount || 0 });
  }
  function countMeshes() { let n = 0; W.scene.traverse(o => { if (o.isMesh) n++; }); return n; }
  function setPersonal(ids) {
    W.personal = ids || [];
    if (!W.personalGroup) return;
    for (const c of [...W.personalGroup.children]) { W.personalGroup.remove(c); W.clickables = W.clickables.filter(x => x !== c); }
    for (const k of [...W.books.keys()]) if (k.startsWith('personal:')) W.books.delete(k);
    const arr = W.personal.map(id => BOOKS.find(b => b.id === id)).filter(Boolean).slice(0, 14);
    W.personalPlace(arr, W.personalGroup);
    updateTargets();
  }

  window.World = {
    QUALITY, ROOMS, WINGS,
    async init(container, opts) {
      W.cb = opts || {};
      try { await Promise.race([document.fonts && document.fonts.load('600 24px "Cinzel"'), new Promise(r => setTimeout(r, 2500))]); } catch (_) {}
      // Prefiltered 128px hall cubemap in Three's packed CubeUV layout.
      try {
        const env=await new T.TextureLoader().loadAsync('/assets/tex/hall-env.jpg');
        env.mapping=T.CubeUVReflectionMapping;
        env.flipY=false; env.colorSpace=T.SRGBColorSpace;
        env.generateMipmaps=false; env.minFilter=T.LinearFilter;
        W.hallEnv=env;
      } catch { W.hallEnv=null; }
      build(container, opts.quality || 'medium');
      bindKeyboard();
      W.yaw = yawFacing(0, -1); W.pos.set(0, EYE, 13.5);
      addEventListener('resize', () => this.resize());
      this.resume();
    },
    resize() {
      const c = W.renderer.domElement.parentElement;
      if (!c || !c.clientWidth || !c.clientHeight) return;
      W.renderer.setSize(c.clientWidth, c.clientHeight);
      if (W.composer) W.composer.setSize(c.clientWidth, c.clientHeight);
      W.camera.aspect = c.clientWidth / c.clientHeight; W.camera.updateProjectionMatrix();
    },
    setQuality(q) {
      if (!W.running) { W.pendingQuality = q; return; }
      if (q !== W.q) build(W.renderer.domElement.parentElement, q);
    },
    resume() {
      if (W.running) return;
      W.running = true;
      if (W.pendingQuality) { this.setQuality(W.pendingQuality); W.pendingQuality = null; }
      this.resize(); W.lastT = performance.now(); W.frameId = requestAnimationFrame(frame);
    },
    pause() { W.running = false; cancelAnimationFrame(W.frameId); W.keys = {}; window.Ask && Ask.clear('world'); },
    // the Personal Library desk carries the reader's name
    setDeskName(name) { W.deskName = name; if (W.askDesk && W.askDesk.setName) W.askDesk.setName(name); },
    travelTo, closeBook, goToPortal,
    // which pages of the Library's story have been found: found ones lose their glow but stay readable
    setLoreFound(set) { W.loreFound = set; for (const e of W.loreList || []) e.found = set.has(e.frag); },
    setKeys(set) { W.keysTaken = set; },
    // back from The Forbidden: standing on the landing in front of the portal, facing out into the hall
    leavePortal() { const P = W.portal; if (!P) return; P.armed = false; W.travel = null; W.vel.set(0, 0, 0); if (!W.fly) setFly(true); W.pos.copy(P.front); W.yaw = yawFacing(P.dir.x, P.dir.z); W.pitch = -.2; W.pitchT = -.2; },
    openBookById(id) {
      const b = BOOKS.find(x => x.id === id); if (!b || W.travel) return;
      const go = () => { const g = findBookObj(id) || W.books.get(b.room + ':' + id); if (g) focusBook(g); };
      if (findBookObj(id)) return go();
      travelTo(b.room);
      if (W.travel) { const prev = W.travel.onDone; W.travel.onDone = () => { prev && prev(); W.pitchT = 0; setTimeout(go, 60); }; } else go();
    },
    setPersonal, setMove(x, y) { W.move.x = x; W.move.y = y; }, setVert(v) { W.vert = v; }, setFly, setRun(on) { W.run = !!on; }, get fly() { return !!W.fly; },
    zoom(d) { W.fovT = Math.max(24, Math.min(78, W.fovT + d)); },
    setLight(v) { W.light = Math.max(.4, Math.min(1.8, +v || 1)); },
    setSensitivity(v) { W.sens = Math.max(.3, Math.min(2.5, +v || 1)); },
    resetView() { if (W.openBook) closeBook(); W.fovT = 62; W.levelT = true; W.move.x = W.move.y = 0; },
    goHome() {
      if (W.openBook) closeBook(); if (W.travel) return; W.fovT = 62;
      const home = () => { const pts = dedupe([W.pos.clone(), new T.Vector3(0, EYE, 13.5)]); W.vel.set(0, 0, 0); if (W.fly) setFly(false); travelPath(pts.length > 1 ? pts : [W.pos.clone(), new T.Vector3(0, EYE, 13.51)], yawFacing(0, -1), () => { W.pitchT = 0; W.levelT = true; }, 1.4); };
      if (W.room !== 'hall') { travelTo('hall'); if (W.travel) { W.travel.onDone = () => setTimeout(home, 30); return; } }
      home();
    },
    state() { return { pos: W.pos.clone(), yaw: W.yaw, room: W.room, fps: W.fps, gateOpen: W.gateOpen, fly: !!W.fly, run: !!W.run, openBook: !!W.openBook, travel: !!W.travel, fov: W.fovT }; },
    layout: { HR, COR0, COR1, CORW, W0, W1, WW, wingAngle, toWorld },
    _W: W
  };
})();
