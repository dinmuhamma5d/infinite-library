// Articulated Blender tabby, with shared geometry and per-cat animation.
(function () {
  'use strict';
  let model;
  let groom;
  // Blender exports root, tip, surface normal and pigment for each strand.
  // Build one tapered triangle per hair, shared across cats and mirrored legs.
  function unpackCoat(T,buffer) {
    const src=new DataView(buffer), groups={}, decoder=new TextDecoder();
    const low=window.Room?._R.q==='low';
    const a=new T.Vector3(), b=new T.Vector3(), n=new T.Vector3(), w=new T.Vector3();
    for(let offset=0;offset<buffer.byteLength;){
      const length=src.getUint8(offset), count=src.getUint32(offset+1,true);
      const key=decoder.decode(new Uint8Array(buffer,offset+5,length));
      offset+=5+length;
      if(offset+count*16>buffer.byteLength) throw Error('Incomplete coat');
      const size=low?Math.ceil(count*.32):count;
      const pos=new Float32Array(size*9), normals=new Float32Array(size*9), colors=new Float32Array(size*9);
      for(let i=0;i<size;i++){
        const p=offset+i*16;
        a.set(src.getInt16(p,true),src.getInt16(p+2,true),src.getInt16(p+4,true)).divideScalar(30000);
        b.set(src.getInt16(p+6,true),src.getInt16(p+8,true),src.getInt16(p+10,true)).divideScalar(30000);
        n.set(src.getInt8(p+12),src.getInt8(p+13),src.getInt8(p+14)).normalize();
        w.subVectors(b,a).cross(n).normalize().multiplyScalar(low ? .0021 : .0014);
        const tone=src.getUint8(p+15)/160;
        for(let j=0;j<3;j++){
          const k=i*9+j*3, sign=j===0?-1:1;
          if(j===2) b.toArray(pos,k);
          else {pos[k]=a.x+sign*w.x; pos[k+1]=a.y+sign*w.y; pos[k+2]=a.z+sign*w.z;}
          n.toArray(normals,k);
          const c=tone*(j===2?1.28:.85);
          colors.set([c,c**1.45,c**1.6],k);
        }
      }
      const geo=new T.BufferGeometry();
      for(const [name,values] of [['position',pos],['normal',normals],['color',colors]])
        geo.setAttribute(name,new T.BufferAttribute(values,3));
      groups[key]=geo;
      offset+=count*16;
    }
    return groups;
  }
  window.makeCat = function (T, opts = {}) {
    const coat = new T.MeshStandardMaterial({ color: opts.coat || 0xd98947, roughness: .85 });
    const light = new T.MeshStandardMaterial({ color: opts.chest || 0xf0dcc0, roughness: .9 });
    const dark = new T.MeshStandardMaterial({ color: 0x1b1410, roughness: .4 });
    const pink = new T.MeshStandardMaterial({ color: 0xd98b8b, roughness: .7 });
    const eyeMat = new T.MeshStandardMaterial({ color: 0x9bbf3a, roughness: .2, emissive: 0x2a3a08, emissiveIntensity: .6 });
    const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };

    const root=new T.Group(); root.name='cat';
    const hips=new T.Group(), head=new T.Group();
    root.add(hips,head);
    const legs=[], eyes=[], ears=[];
    function mount(parent,name,x=0,y=0,z=0) {
      const node=new T.Group(); node.name=name; node.position.set(x,y,z); parent.add(node);
      return node;
    }
    const neck=mesh(new T.SphereGeometry(1,14,10),coat,root);
    const body=mount(hips,'Torso'), face=mount(head,'Face');
    mesh(new T.SphereGeometry(1,12,8),coat,body,0,.015,.12).scale.set(.102,.098,.21);
    mesh(new T.SphereGeometry(.093,16,12),coat,face);
    mesh(new T.SphereGeometry(.039,10,8),light,face,0,-.026,.068);
    mesh(new T.SphereGeometry(.01,8,6),pink,face,0,-.016,.104);
    for(const s of [-1,1]){
      const key=s<0?'L':'R';
      const ear=mount(head,'Ear'+key,s*.052,.04,0); ears.push(ear);
      mesh(new T.ConeGeometry(.035,.08,5),coat,ear,0,.035,0);
      const eye=mount(head,'Eye'+key,s*.039,.011,.076); eyes.push(eye);
      mesh(new T.SphereGeometry(.018,10,8),dark,eye);
      const lid=mesh(new T.TorusGeometry(.021,.0024,5,12,2.18),dark,head,s*.039,.02,.082);
      lid.rotation.z=3.62; eye.userData.lid=lid;
      for(const front of [true,false]){
        const node=mount(root,front?'Foreleg':'Hindleg',s*.055,0,0);
        mesh(new T.CylinderGeometry(.027,.017,.15,8),coat,node,0,-.075,0);
        mesh(new T.SphereGeometry(.022,8,6),light,node,0,-.153,.012);
        legs.push({node,front,phase:(s<0?0:Math.PI)+(front?0:Math.PI*.55)});
      }
    }
    const tail=mount(root,'Tail'), rings=[], tailMeshes=[];
    for(let i=0;i<=24;i++) rings.push(new T.Matrix4());
    const point=new T.Vector3(),rotation=new T.Euler();
    // Each animal owns a deformable tail. All other geometry is shared.
    function rigTail(){
      tailMeshes.length=0;
      tail.traverse(o=>{
        if(!o.isMesh)return;
        const geo=o.geometry=o.geometry.clone();
        const p=geo.attributes.position;
        tailMeshes.push({p,n:geo.attributes.normal,rest:p.clone(),normal:geo.attributes.normal.clone(),
          rows:Array.from({length:p.count},(_,i)=>Math.max(0,Math.min(24,Math.round(-p.getZ(i)/.0175))))});
        o.frustumCulled=false;
      });
    }
    const tube=new T.CylinderGeometry(.015,.025,.42,8,24);
    tube.rotateX(-Math.PI/2); tube.translate(0,0,-.21); mesh(tube,coat,tail);rigTail();
    if(window.THREE_ADDONS?.GLTFLoader){
      model ||= new window.THREE_ADDONS.GLTFLoader().loadAsync('/assets/models/tabby.glb?v=groom1');
      groom ||= fetch('/assets/models/tabby.fur?v=groom1')
        .then(r=>{if(!r.ok) throw Error(r.status);return r.arrayBuffer();})
        .then(data=>unpackCoat(T,data)).catch(e=>{console.warn('Coat unavailable',e);return {};});
      Promise.all([model,groom]).then(([{scene},hair])=>{
        const fibers=new T.MeshLambertMaterial({color:coat.color,vertexColors:true,side:T.DoubleSide});
        // Both sides are lit by the underlying skin normal.
        fibers.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
            T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''));
        };
        for(const node of [body,face,tail,...ears,...eyes,...legs.map(l=>l.node)]){
          const part=scene.getObjectByName(node.name).clone();
          part.traverse(o=>{
            if(!o.isMesh)return;
            if(o.material.name==='Fur')o.material=o.geometry.attributes.color ? marked : coat;
            if(o.material.name==='Bib')o.material=light;

            o.castShadow=true;
          });
          node.clear();node.add(part);
          if (hair[node.name]) {
            const strands=new T.Mesh(hair[node.name],fibers);
            strands.name='Groom';
            node.add(strands);
          }
        }
        rigTail();root.userData.blender=true;
      }).catch(e=>console.warn('Using lightweight cat',e));
    }
    const marked=coat.clone(); marked.vertexColors=true;

    function bendTail(t,sleep,sit,walk,pet) {
      tail.position.set(0,hips.position.y+.03,-.187);
      point.set(0,0,0);
      for(let i=0;i<=24;i++){
        const u=i/24;
        const bend=(1-walk)*Math.min(3.05,u*6.2)+.2*Math.sin(t*1.7-u*4)*(1-sleep);
        const lift=walk*(1.22-.68*u**3) + pet*.18*Math.sin(t*4-u*3);
        const pitch=lift-(1-walk)*(.83+.21*sit)*Math.max(0,1-u*2.3);
        const m=rings[i].makeRotationFromEuler(rotation.set(pitch,-bend,0,'YXZ')).setPosition(point);
        const a=m.elements;
        point.x-=a[8]*.0175;point.y-=a[9]*.0175;point.z-=a[10]*.0175;
      }
      for(const {p,n,rest,normal,rows} of tailMeshes){
        for(let i=0;i<p.count;i++){
          const m=rings[rows[i]];
          point.set(rest.getX(i),rest.getY(i),rest.getZ(i)+rows[i]*.0175).applyMatrix4(m);
          p.setXYZ(i,point.x,point.y,point.z);
          point.fromBufferAttribute(normal,i).transformDirection(m);
          n.setXYZ(i,point.x,point.y,point.z);
        }
        p.needsUpdate=n.needsUpdate=true;
      }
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
      S.t = t;
      if (names.length>1 && S.mode === 'rest' && t > S.until && t > S.petUntil) {               // pick somewhere new
        const choices = names.filter(n => n !== at); plan(choices[Math.floor(Math.random() * choices.length)]);
      }
      if (S.mode === 'walk' && (t>=S.petUntil || S.path[S.seg]?.jump)) {
        const p = S.path[S.seg], from = S.from || (S.from = pos.clone());
        const d = Math.hypot(p.x - from.x, p.z - from.z) + Math.abs(p.y - from.y);
        const dur = p.jump ? .65 : Math.max(.25, d / .7);
        const previous=S.segT;
        S.segT += dt / dur; const k = Math.min(1, S.segT);
        if (p.jump) {                                                          // parabolic hop
          const e = ease(k);
          pos.set(from.x+(p.x-from.x)*e, from.y+(p.y-from.y)*k+1.96*k*(1-k), from.z+(p.z-from.z)*e);
        } else {
          // Ease in when standing up and brake before settling or jumping.
          const start=S.seg===0 || S.path[S.seg-1].jump;
          const stop=S.seg===S.path.length-1 || S.path[S.seg+1].jump;
          const distance=u=>u+u*(1-u)*((stop?u:0)-(start?1-u:0));
          const progress=distance(k);
          S.stride=(S.stride||0)+(progress-distance(previous))*d*Math.PI*2/.30;
          pos.set(from.x+(p.x-from.x)*progress,p.y,from.z+(p.z-from.z)*progress);
        }
        if (d > .01) turnTo(Math.atan2(p.x - from.x, p.z - from.z), 1-Math.exp(-dt*10));
        if (k >= 1) {
          S.seg++; S.segT = 0; S.from = null;
          if (S.seg >= S.path.length) {                                       // arrived
            at = S.target; const sp = spots[at]; S.mode = 'rest'; S.pose = sp.pose; S.until = t + 10 + Math.random() * 14; S.settle = sp.heading;
          }
        }
      }
      if (S.mode === 'rest' && S.settle != null) { turnTo(S.settle, 1-Math.exp(-dt*4)); if (Math.abs(S.settle - heading) < .01) S.settle = null; }
      root.position.copy(pos); root.rotation.y = heading;

      // pose blend: sit (0..1) and sleep (0..1)
      const petting = t < S.petUntil, wantSit = S.pose === 'sit' || (petting && !opts.ledge) ? 1 : 0, wantSleep = petting ? (opts.ledge ? .63 : 0) : S.pose === 'sleep' ? 1 : S.pose === 'loaf' ? .7 : 0;
      S.sit = (S.sit ?? wantSit) + (wantSit - (S.sit ?? wantSit)) * (1-Math.exp(-dt*5));
      S.sleep = (S.sleep ?? wantSleep) + (wantSleep - (S.sleep ?? wantSleep)) * (1-Math.exp(-dt*4));
      const walking=S.mode==='walk' && !petting;
      const leap=walking && S.path[S.seg]?.jump ? Math.sin(Math.PI*S.segT) : 0;
      const blend=(a,b,k)=>a+(b-a)*(1-Math.exp(-dt*k));
      S.walk=blend(S.walk||0,+walking,10);
      S.pet=blend(S.pet||0,+petting,6);
      const {sleep,sit,walk,pet}=S;
      S.breath=(S.breath||0)+dt*(3.1-.9*sleep);
      const breath=Math.sin(S.breath);
      const phase=S.stride||0;
      S.groomBlend=blend(S.groomBlend||0,+(S.mode==='rest' && sit>.9 && !petting && t%19>16),7);
      const bounce=walk*.005*Math.sin(phase*2);
      hips.rotation.z=.034*walk*Math.sin(phase);
      hips.rotation.y=.038*walk*Math.cos(phase);
      hips.position.set(0,.17-.06*sit-.083*sleep+bounce,-.12);
      hips.rotation.x=-.54*sit-.28*leap*Math.cos(Math.PI*S.segT);
      body.scale.y=1-.06*sleep+breath*(.018+.032*sleep);
      const grooming=S.groomBlend;
      for(const {node,front,phase:offset} of legs){
        const a=phase+offset;
        const step=Math.sin(a)*walk*(1-leap);
        const wash=front && node.position.x>0 ? grooming : 0;
        const lift=.045*Math.max(0,Math.cos(a))**2*walk*(1-leap)+.068*leap+wash*.119;
        const y=hips.position.y+(front ? .13*sit:0);
        node.position.y=y;
        node.position.z=(front ? .126:-.12)-(front ? .061:0)*sit;
        node.position.x=Math.sign(node.position.x)*(.055+(front ? .004:-.022)*sleep);
        const reach=.075*step+(front ? .035:.025)*sleep+wash*.084;
        node.rotation.x=-Math.atan2(reach,y-lift);
        node.scale.y=Math.hypot(reach,y-lift)/.17;
        node.scale.x=1+.18*sleep;
      }
      const tilt=grooming*(.52+.1*Math.sin(t*9));
      head.position.set(.096*sleep+.035*sit,.302-.165*sleep+.071*sit+.004*breath+bounce-.069*tilt,.223-.113*sit-.06*sleep);
      neck.position.set(.056*sleep,head.position.y-.061+.04*sleep,head.position.z-.038);
      neck.scale.set(.068,.096-.037*sleep,.072);
      const yaw=petting?S.look:opts.ledge?1.66:.36*Math.sin(t*.84)+sleep*.98;
      head.rotation.order='YXZ';
      head.rotation.y=blend(head.rotation.y,yaw+grooming*.28,7);
      head.rotation.x=blend(head.rotation.x,tilt+.21*sleep-.26*pet+.05*Math.sin(t*1.6),8);
      head.rotation.z=blend(head.rotation.z,.12*sleep+pet*.16*Math.sin(t*3)+.028*Math.sin(phase)*walk,12);
      const blink=Math.max(0,1-Math.abs(t%4.7-2.1)/.13);
      const closed=Math.max(blink,Math.max(0,(sleep-.7)/.3),pet*Math.max(0,Math.sin(t*2.9)));
      eyes.forEach((eye,i)=>{
        eye.scale.y=Math.max(.025,1-closed);
        eye.visible=closed<.86;eye.userData.lid.visible=!eye.visible;
        const twitch=Math.max(0,1-Math.abs((t+i*.23)%6.8-4)/.18);
        ears[i].rotation.z=(i?-1:1)*(.08+.22*sleep+.36*twitch+.1*pet);
      });
      bendTail(t,sleep,sit,walk,pet);
      return true;
    }
    // tapping the cat: it stops, looks at the camera and purrs
    function poke(camPos) {
      if(S.mode==='walk' && S.path[S.seg]?.jump)return;
      S.petUntil = S.t + 4; S.groom = 0;
      if (S.mode === 'rest') S.until = Math.max(S.until, S.t + 6);
      if (camPos) { const local = root.worldToLocal(camPos.clone()); S.look = Math.max(-1.9, Math.min(1.9, Math.atan2(local.x, local.z))); }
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
    return { group: root, tick, poke, hit, get petting() { return S.t<S.petUntil; }, get state() { return { at, mode: S.mode, pose: S.pose, petting: S.t < S.petUntil, pos: pos.clone() }; }, goTo: n => names.length>1 && spots[n] && n!==at && plan(n) };
  };
})();
