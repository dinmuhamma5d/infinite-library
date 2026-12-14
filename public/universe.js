// Knowledge Universe: stable subject orbits, then the direct links of a selection.
window.Universe = (() => {
  const books = IL_BOOKS.filter(b => !b.online), nodes = new Map(), history = [];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function node(id, type, label, color, extra) {
    if (!nodes.has(id)) nodes.set(id, {id,type,label,color,nb:new Set(),...extra});
    return nodes.get(id);
  }
  const rooms = IL_ROOMS.filter(r => !['hall','personal'].includes(r.id)).map(r =>
    node('r:'+r.id, 'room', r.short, r.color, {room:r}));
  for (const b of books) {
    const room = nodes.get('r:'+b.room), book = node('b:'+b.id,'book',b.title,room.color,{book:b});
    const author = node('a:'+b.author,'author',b.author,'#ceb4fa');
    for (const other of [room, author, ...b.concepts.map(c=>node('c:'+c,'concept',c,'#f0cc87'))]) {
      book.nb.add(other); other.nb.add(book);
    }
  }
  const randomBook = {type:'discover',label:'Discover',color:'#ebc987'};
  const stars = Array.from({length:540},()=>[Math.random(),Math.random(),Math.random()]);
  let cv, g, cb, selected, hover, running=false, frame=0, started=0, zoomStart=0, from=1, goal=1;
  let k=1, dx=0, dy=0, spots=[], cx=0, cy=0, layer='book';
  const tau = Math.PI*2, ease = x=>1-(1-x)**3;
  function invalidate() { if (running && !frame) frame=requestAnimationFrame(draw); }
  function place(n,x,y,r,hub=false) {
    spots.push({n,x:cx+dx+x*k,y:cy+dy+y*k,r:r*Math.min(1.6,Math.sqrt(k)),hub});
  }
  function layout(w,h,progress) {
    const small=w<800, top=small?123:80;
    const right=selected&&!small?368:0, bottom=selected&&small?h*.37:52;
    cx=(w-right)/2; cy=top+Math.max(80,h-top-bottom)/2;
    const rx=Math.max(90,cx-(small?43:110)), ry=Math.max(60,cy-top-(small?25:46));
    const radius=Math.min(rx,ry), size=Math.max(14,Math.min(29,radius*.115));
    spots=[];
    if (selected) {
      place(selected,0,0,size,true);
      const links=[...selected.nb], count=links.length;
      links.forEach((n,i)=>{
        const inner=count>15 && i<Math.floor(count*.37), split=count>15?Math.floor(count*.37):0;
        const angle=tau*(inner?i/split:(i-split)/(count-split))-.5*Math.PI;
        const d=(inner?.57:.94)*progress;
        place(n,Math.cos(angle)*rx*d,Math.sin(angle)*ry*d,small?7:10);
      });
    } else {
      place(randomBook,0,0,size*1.16,true);
      rooms.forEach((room,i)=>{
        const a=tau*i/rooms.length-Math.PI/2;
        const x=rx*.87*Math.cos(a)*progress,y=ry*.87*Math.sin(a)*progress;
        place(room,x,y,size,true);
        const satellites = layer==='book' ? [...room.nb] :
          [...new Set([...room.nb].flatMap(book=>[...book.nb].filter(n=>n.type===layer)))];
        const orbit=Math.min(86,Math.max(29,radius*.29));
        satellites.forEach((n,j)=>{
          const angle=j*2.39996+i, d=orbit*(.59+.51*Math.sqrt((j+1)/satellites.length));
          place(n,x+d*Math.cos(angle),y+d*Math.sin(angle),small?2.3:3.6);
        });
      });
    }
  }
  function circle(x,y,r,fill,stroke) {
    g.beginPath();g.arc(x,y,r,0,tau);
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.strokeStyle=stroke;g.stroke()}
  }
  function glow(x,y,r,color) {
    const grad=g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color+'55');grad.addColorStop(1,color+'00');circle(x,y,r,grad);
  }
  const icons = {
    cs:'M-14 -10H14V7H-14ZM0 7V12M-7 12H7M-7 -6L-3 -2L-7 2M0 2H7',
    history:'M-14 -5L0 -13L14 -5ZM-10 -2V9M-4 -2V9M4 -2V9M10 -2V9M-14 12H14',
    philosophy:'M4 -13A13 13 0 1 0 12 7A13 13 0 0 1 4 -13ZM10 -10V-2M6 -6H14',
    math:'M-14 10L0 -14L14 10ZM0 -14V10M0 5H5V10',
    art:'M-4 4Q7 -13 14 -14Q13 -7 0 8ZM-4 4Q-10 2 -10 9L-14 12Q-3 15 0 8',
    forbidden:'M-10 -2H10V13H-10ZM-6 -2V-7A6 6 0 0 1 6 -7V-2M0 3V9',
    author:'M-6 -7A6 6 0 1 0 6 -7A6 6 0 1 0 -6 -7M-12 12A12 10 0 0 1 12 12Z',
    concept:'M0 -15L12 0L0 15L-12 0ZM0 -15V15M-12 0H12'
  };
  function hub(s) {
    const {x,y,r,n}=s, c=n.color;
    glow(x,y,r*4,c);
    circle(x,y,r+6,null,c+'66');circle(x,y,r,'#10141f',c);
    const grad=g.createLinearGradient(x-r,y-r,x+r,y+r);
    grad.addColorStop(0,c+'bc');grad.addColorStop(1,c+'15');circle(x,y,r-2,grad);
    g.save();g.translate(x,y);g.scale(r/24,r/24);
    g.strokeStyle='#fff2d9';g.lineWidth=1.4;
    const icon=icons[n.room?.id || n.type];
    if(icon) g.stroke(new Path2D(icon));
    else if(n.room?.id!=='science'){
      for(const sign of [-1,1]){
        g.beginPath();g.moveTo(0,-7);g.quadraticCurveTo(sign*6,-11,sign*14,-9);
        g.lineTo(sign*14,9);g.quadraticCurveTo(sign*6,7,0,11);g.closePath();g.stroke();
      }
    } else {
      for(let i=0;i<3;i++){
        g.rotate(Math.PI/3);g.beginPath();g.ellipse(0,0,15,5,0,0,tau);g.stroke();
      }
      circle(0,0,2.5,'#fff2d9');
    }
    g.restore();
  }
  function draw(t) {
    frame=0;
    if(!running)return;
    const w=cv.clientWidth,h=cv.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
    if(!w||!h)return;
    if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
    g.setTransform(dpr,0,0,dpr,0,0);
    const p=reduce.matches?1:Math.min(1,Math.max(0,t-started)/480);
    const z=reduce.matches?1:Math.min(1,Math.max(0,t-zoomStart)/200);
    k=from+(goal-from)*ease(z);
    layout(w,h,.64+.36*ease(p));
    const bg=g.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.72);
    bg.addColorStop(0,'#192239');bg.addColorStop(.6,'#10121f');bg.addColorStop(1,'#080810');
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    for(const [a,b,r] of stars) {
      g.fillStyle=r>.85?'#efdfc48a':'#b6c8f83d';g.fillRect(a*w,b*h,r*1.65+.2,r*1.65+.2);
    }
    g.globalAlpha=.2+.8*p;
    let root=spots[0];
    const hubs=spots.filter(s=>s.hub);
    if(!selected) {
      for(const f of [.52,1,1.21]){
        g.strokeStyle='#e5c78524';g.beginPath();g.ellipse(root.x,root.y,Math.abs(hubs[3].x-root.x)*f,Math.abs(hubs[1].y-root.y)*f,0,0,tau);g.stroke();
      }
    }
    for(const s of spots.slice(1)){
      if(s.hub) root=s;
      const a=s.hub?spots[0]:root;
      const active=hover===s.n||hover===a.n;
      g.strokeStyle=active?'#f5d489b0':s.n.color+(selected?'68':s.hub?'51':'3a');
      g.beginPath();g.moveTo(a.x,a.y);
      g.quadraticCurveTo((a.x+s.x)/2+(a.y-s.y)*.1,(a.y+s.y)/2+(s.x-a.x)*.1,s.x,s.y);g.stroke();
      if(s.hub)continue;
      const {x,y,n}=s,r=s.r*(hover===n?1.4:1);
      if(active)glow(x,y,r*4,n.color);
      if(n.type==='book'){
        g.fillStyle=n.color;g.fillRect(x-r*.73,y-r,1.46*r,2*r);
        g.fillStyle='#fff2dcaa';g.fillRect(x-r*.48,y-r,1,2*r);
      }else if(n.type==='author'){
        g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle=n.color;g.fillRect(-r*.72,-r*.72,1.44*r,1.44*r);g.restore();
      }else circle(x,y,r,n.color);
    }
    for(const s of hubs)hub(s);
    const labels=[];
    g.textAlign='center';g.textBaseline='middle';
    for(const s of [...spots].sort((a,b)=>Number(b.n===hover)-Number(a.n===hover)||Number(b.hub)-Number(a.hub))){
      const {n,x,y,r}=s, hot=hover===n;
      if(!s.hub&&!hot&&!selected&&k<1.8)continue;
      const compact=w<800;
      g.font=s.hub?'bold '+(compact?12:15)+'px Georgia':'12px system-ui';
      let label=n.label;
      if(n.type==='room'&&s.hub&&!compact)label+='  ·  '+n.nb.size;
      if(label.length>30&&!hot)label=label.slice(0,28)+'…';
      const width=Math.min(w-18,g.measureText(label).width+16), left=Math.min(w-width-6,Math.max(6,x-width/2)), top=y+r+(s.hub?8:5);
      if(!hot&&!s.hub&&labels.some(b=>left<b[2]&&left+width>b[0]&&top<b[3]&&top+24>b[1]))continue;
      labels.push([left,top,left+width,top+24]);
      g.fillStyle=hot?'#40342a':'#0d101dec';g.beginPath();g.roundRect(left,top,width,23,7);g.fill();
      g.fillStyle=s.hub||hot?'#ffe7b6':'#e0e5f5';g.fillText(label,left+width/2,top+11.5,width-10);
      s.label=[left,top,width];
    }
    g.globalAlpha=1;
    if(p<1||z<1)invalidate();
  }
  function select(n,remember=true) {
    if(n===randomBook)n=nodes.get('b:'+books[Math.floor(Math.random()*books.length)].id);
    if(remember&&selected&&selected!==n)history.push(selected);
    selected=n;hover=null;dx=dy=0;from=goal=k=1;started=performance.now();
    cb.select(n);invalidate();
  }
  function reset(){ history.length=0;select(null,false); }
  function hit(x,y) {
    let nearest=null,dist=Infinity;
    for(const s of spots) {
      const l=s.label;
      if(l&&x>=l[0]&&x<=l[0]+l[2]&&y>=l[1]&&y<=l[1]+23)return s.n;
      const d=Math.hypot(x-s.x,y-s.y);
      if(d<Math.max(10,s.r+4)&&d<dist){nearest=s.n;dist=d}
    }
    return nearest;
  }
  function bind(){
    const pointers=new Map();
    let moved=0;
    const xy=e=>{const rect=cv.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top]};
    const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])||1};
    function scale(x,y,f){
      const prev=k;k=goal=from=Math.max(.5,Math.min(6,k*f));
      dx+=(x-cx-dx)*(1-k/prev);dy+=(y-cy-dy)*(1-k/prev);invalidate();
    }
    cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,xy(e));moved=pointers.size>1?99:0;};
    cv.onpointermove=e=>{
      const [x,y]=xy(e),old=pointers.get(e.pointerId);
      if(!old){const n=hit(x,y);if(n!==hover){hover=n;cv.style.cursor=n?'pointer':'grab';invalidate()}return}
      hover=null;
      const d=pointers.size===2?distance():0;
      pointers.set(e.pointerId,[x,y]);
      if(d){scale(cx,cy,distance()/d);return}
      dx+=x-old[0];dy+=y-old[1];moved+=Math.hypot(x-old[0],y-old[1]);invalidate();
    };
    cv.onpointerup=e=>{
      if(pointers.delete(e.pointerId)&&!pointers.size&&moved<6){
        const n=hit(...xy(e)); if(n)select(n);else reset();
      }
    };
    cv.onpointercancel=e=>pointers.delete(e.pointerId);
    cv.onpointerleave=()=>{hover=null;invalidate()};
    cv.onwheel=e=>{e.preventDefault();scale(...xy(e),Math.exp(-e.deltaY*.0015))};
    new ResizeObserver(invalidate).observe(cv);
  }
  return {
    init(canvas,callbacks){cv=canvas;cb=callbacks;g=cv.getContext('2d');bind()},
    start(){running=true;invalidate()},
    stop(){running=false;cancelAnimationFrame(frame);frame=0},
    zoom(f){from=k;goal=Math.max(.5,Math.min(6,goal*f));zoomStart=performance.now();invalidate()},
    focus(id){if(nodes.has(id))select(nodes.get(id))},
    back(){select(history.pop()||null,false)},
    layer(value){layer=value;reset()},
    search(q){
      q=q.trim().toLowerCase();if(!q)return [];
      const rank=n=>n.label.toLowerCase()===q?0:n.label.toLowerCase().startsWith(q)?1:2;
      return [...nodes.values()].filter(n=>n.label.toLowerCase().includes(q)).sort((a,b)=>rank(a)-rank(b)).slice(0,8);
    },
    reset
  };
})();
