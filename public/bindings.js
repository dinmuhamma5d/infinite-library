// Meshes exported by tools/bindings.py. All shelves share two meshes and one material.
window.makeBindings = function (T, packed) {
  const shapes = {};
  for (const [name, [vertices, indices]] of Object.entries(packed)) {
    const geo = new T.BufferGeometry(), buf = new T.InterleavedBuffer(new Float32Array(vertices), 8);
    for (const [attr, n, start] of [['position',3,0], ['normal',3,3], ['uv',2,6]])
      geo.setAttribute(attr, new T.InterleavedBufferAttribute(buf, n, start));
    geo.setIndex(indices);
    shapes[name] = geo;
  }

  // Each atlas row has a spine, leather board, page edges and raised gold tooling.
  const c = document.createElement('canvas'); c.width = 512; c.height = 4096;
  const g = c.getContext('2d');
  const colors = ['#772f25','#133f40','#503550','#65412b','#243e61','#7b4931','#25332c','#742338','#45302a','#2c5158','#23314a','#57352a','#503544','#6a2920','#214333','#373236'];
  const titles = ['HOMER','PLATO','AUSTEN','DARWIN','WELLS','DANTE','VERNE','POE','LOCKE','HUME','KANT','TWAIN','DOYLE','SWIFT','BYRON','KEATS'];
  colors.forEach((base, i) => {
    g.save(); g.translate(0, i * 256);
    g.fillStyle = base; g.fillRect(0,0,256,256);
    const gloss = g.createLinearGradient(0,0,128,0);
    for (const [x,col] of [[0,'#110908bf'],[.24,'#ffdfaf24'],[.64,'#ffd29008'],[1,'#100809aa']]) gloss.addColorStop(x,col);
    g.fillStyle = gloss; g.fillRect(0,0,128,256);
    g.fillStyle = '#d5bd91'; g.fillRect(256,0,128,256);
    g.fillStyle = '#937e5e'; for (let k=262;k<382;k+=3) g.fillRect(k,0,1,256);
    g.fillStyle = '#291911aa'; g.fillRect(0,31,128,61);
    const gold = i%3 === 1 ? '#d4b37b' : '#efc475';
    g.fillStyle = gold; g.fillRect(384,0,128,256);
    for (const y of [14,26,30,91,95,207,211,236]) g.fillRect(0,y,128,1.5);
    g.strokeStyle = gold; g.lineWidth = 1.5; g.strokeRect(139,10,106,236); g.strokeRect(144,16,96,224);
    g.textAlign = 'center'; g.font = 'bold 20px Georgia'; g.fillText(titles[i],64,64,96);
    g.font = '14px Georgia'; g.fillText(['I','II','III','IV'][i%4],64,225);
    g.translate(64,150); g.scale(2.9,1);
    for (let k=0;k<4+i%4;k++) {
      g.rotate(Math.PI/(4+i%4)); g.strokeRect(-8,-8,16,16);
    }
    g.restore();
  });
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const material = new T.MeshStandardMaterial({map:tex,roughness:.62});
  const farMaterial = new T.MeshBasicMaterial({map:tex,vertexColors:true});
  // Keep the exposed faces of the distant book. Its back is against solid wood.
  const distant = shapes.distant, normals = distant.attributes.normal;
  const colors3 = [];
  for(let i=0;i<normals.count;i++){
    const v = normals.getZ(i)>.5 ? 1.25 : normals.getY(i)>.5 ? .72 : .46;
    colors3.push(v,v*.91,v*.82);
  }
  distant.setAttribute('color',new T.Float32BufferAttribute(colors3,3));
  // At long range the shelf hides the page block. Keep the textured spines.
  const spines = new T.BufferGeometry();
  for (const [name,a] of Object.entries(distant.attributes)) spines.setAttribute(name,a);
  spines.setIndex(Array.from(distant.index.array).filter(i=>normals.getZ(i)>.5));
  const visibleFaces = new Map();
  function distantShape(side, height){
    const key = side*3+height;
    if (!visibleFaces.has(key)) {
      const geo = new T.BufferGeometry(), indices=[];
      for(const [name,a] of Object.entries(distant.attributes))geo.setAttribute(name,a);
      for(const i of distant.index.array){
        if(normals.getZ(i)<0 || normals.getX(i)*side<0 || normals.getY(i)*height<0)continue;
        indices.push(i);
      }
      geo.setIndex(indices);
      visibleFaces.set(key,geo);
    }
    return visibleFaces.get(key);
  }
  material.onBeforeCompile = farMaterial.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      float row = floor(fract(dot(instanceMatrix[3].xyz,vec3(6.71,5.83,9.35))) * 16.);
      vMapUv.y = (row + vMapUv.y)/16.;`);
  };

  function fill(parent, width, height, rows, bays, depth, post, random, detailed) {
    const step = height / rows, bay = width / bays;
    const m = new T.Matrix4(), scale = new T.Vector3(), transforms = [];
    for (let row=0;row<rows;row++) for (let b=0;b<bays;b++) {
      const end = (b+1)*bay-width/2-post/2-.01;
      let x = b*bay-width/2+post/2+.01;
      while (end-x > step*.105) {
        const w = Math.min(end-x, step*(.115+random()*.12)), h = step*(.62+random()*.25);
        const d = depth*(.7+random()*.22);
        const tilt = random()<.12 ? Math.min(.13,(end-x-w)/h) : 0;
        m.makeRotationZ(-tilt).scale(scale.set(w,h,d));
        m.setPosition(x+w/2+tilt*h/2, row*step+h/2+.04, d/2+.025);
        m.toArray(transforms,transforms.length);
        x += w+.006+tilt*h;
      }
    }
    const mesh = new T.InstancedMesh(detailed ? shapes.folio : shapes.distant, detailed ? material : farMaterial, transforms.length/16);
    mesh.instanceMatrix.array.set(transforms);
    mesh.receiveShadow = true; parent.add(mesh);
    return mesh;
  }
  return { ...shapes, spines, fill, material, farMaterial, distantShape };
};
