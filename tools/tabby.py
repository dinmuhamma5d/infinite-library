"""Blender 4.5. Build an articulated tabby. Local modelling axes are Y up, +Z forward."""
import bpy, math
from math import sin,cos,pi,sqrt
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
colors={'Fur':'e88a39','Bib':'fff0cf','Stripe':'9c4626','Rose':'e18d83','Ink':'38232a','Iris':'7fba80','Spark':'ffffff','Whisker':'fbdfbe'}
mats={}
for name,c in colors.items():
    m=bpy.data.materials.new(name)
    m.diffuse_color=tuple((v/255)**2.2 for v in bytes.fromhex(c))+(1,)
    m.roughness=.2 if name in ['Ink','Iris'] else .87
    mats[name]=m
verts=[];faces=[];paint=[]
def rings(rows,mat,flip=False):
    start=len(verts);n=len(rows[0])
    for row in rows:verts.extend((x,-z,y) for x,y,z in row)
    for j in range(len(rows)-1):
        for i in range(n):
            a=start+j*n+i;b=start+j*n+(i+1)%n
            f=(a,b,b+n,a+n)
            faces.append(f[::-1] if flip else f)
            paint.append(mat(j,i) if callable(mat) else mat)
def oval(mat,x,y,z,w,h,d,n=16,k=10):
    rows=[]
    for j in range(k+1):
        b=pi*(j/k-.5)
        rows.append([(x+w*cos(b)*cos(i*2*pi/n),y+h*sin(b),z+d*cos(b)*sin(i*2*pi/n)) for i in range(n)])
    rings(rows,mat,True)
def stroke(mat,pts,r):
    rows=[]
    for j,p in enumerate(pts):
        t=(Vector(pts[min(j+1,len(pts)-1)])-Vector(pts[max(0,j-1)])).normalized()
        u=t.orthogonal().normalized();v=t.cross(u)
        rows.append([Vector(p)+(u*cos(i*pi/3)+v*sin(i*pi/3))*r*(1-.64*j/(len(pts)-1)) for i in range(6)])
    rings(rows,mat)
def shade(data,name):
    # Blend markings on the continuous surface instead of attaching raised strips.
    colors=data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
    for v in data.vertices:
        x,negz,y=v.co
        z=-negz
        if name=='Tail':
            gain=1-.43*math.exp(-(((-z/.0175+1)%5-2)/1.24)**2) if z>-.34 else 1
        elif name=='Torso':
            h=math.atan2(y-.021,abs(x))
            depth=max(0,min(1,(1.57-h)/1.85))
            band=5.45*(z+.09)/.428+.19*sin(4*depth+z*17)+.24*depth
            width=.175*(1-depth**2)+.018
            ink=math.exp(-((band-round(band))/width)**2)*(1-depth**5)
            gain=.94+.12*sin(h)-.39*ink
        else:
            # Three tapered forehead markings and shorter cheek stripes.
            ink=0
            if z>0 and y>.026:
                for k in [-1,0,1]:
                    ink+=math.exp(-((x-k*(.011+.24*y))/.006)**2)*min(1,(y-.026-.012*abs(k))*48)
            if abs(x)>.057 and z>.012:
                for a in [-.023,-.005]:
                    ink+=math.exp(-((y-a-.27*(abs(x)-.057))/.005)**2)*min(1,(abs(x)-.057)*42)
            gain=1-.53*max(0,ink)
        colors.data[v.index].color=(gain,gain**1.6,gain**1.85,1)

def finish(name,offset):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces)
    slots=list(dict.fromkeys(paint))
    for c in slots:data.materials.append(mats[c])
    for f,c in zip(data.polygons,paint): f.material_index=slots.index(c);f.use_smooth=True
    if name in ('Torso','Face','Tail'):shade(data,name)
    obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj)
    if name in ('Foreleg','Hindleg','EarL','EarR'):
        bpy.context.view_layer.objects.active=obj
        sub=obj.modifiers.new('Soft contours','SUBSURF')
        sub.levels=1
        bpy.ops.object.modifier_apply(modifier=sub.name)
    obj['rest']=offset
    verts.clear();faces.clear();paint.clear()
# Tapered haunches, waist and shoulders with staggered tabby markings.
profile=[(-.094,.001,.001,.006),(-.081,.058,.062,.012),(-.046,.094,.093,.014),(0,.105,.103,.014),(.065,.102,.106,.006),(.13,.092,.099,.005),(.21,.097,.099,.016),(.261,.094,.101,.021),(.303,.069,.08,.032),(.334,.001,.001,.044)]
# Uniform cubic B-spline through the profile keeps both ends rounded.
rows=[]
controls=[profile[0]]*2+profile+[profile[-1]]*2
for j in range(len(controls)-3):
    for k in range(7):
        t=k/7
        weights=[(1-t)**3,4-6*t*t+3*t**3,1+3*t+3*t*t-3*t**3,t**3]
        z,w,h,y=[sum(a*b for a,b in zip(col,weights))/6 for col in zip(*controls[j:j+4])]
        rows.append([(w*cos(i*pi/20),y+h*sin(i*pi/20),z) for i in range(40)])
rings(rows,lambda j,i:'Bib' if sin((i+.5)*pi/20)<-.74 else 'Fur')
finish('Torso',(0,.17,-.12))
oval('Fur',0,0,0,.099,.089,.09,64,36)
for s in [-1,1]:
    oval('Bib',s*.023,-.028,.074,.033,.024,.023)
    for j in range(3):
        stroke('Whisker',[(s*.033,-.025+j*.005,.095),(s*.082,-.03+j*.012,.1),(s*(.145-.008*j),-.054+.021*j,.09)],.00125)
    stroke('Ink',[(0,-.029,.098),(s*.012,-.036,.097),(s*.022,-.033,.096)],.0018)
oval('Bib',0,-.048,.063,.032,.018,.021)
oval('Rose',0,-.015,.098,.013,.008,.006)
stroke('Ink',[(0,-.02,.099),(0,-.03,.098)],.0016)
finish('Face',(0,.31,.194))
for s,key in [(-1,'L'),(1,'R')]:
    for mat,w,h,d,z in [('Fur',.043,.086,.026,0),('Rose',.029,.066,.009,.019)]:
        rows=[]
        for j in range(9):
            t=j/8
            rows.append([(s*.029*t+w*(1-t**1.6)*cos(i*pi/8),t*h,z*(1-.77*t)+d*(1-t)*sin(i*pi/8)) for i in range(16)])
        rings(rows,mat,True)
    finish('Ear'+key,(s*.052,.348,.19))
    oval('Ink',0,0,0,.021,.022,.012)
    oval('Iris',0,-.001,.003,.019,.019,.011)
    oval('Ink',0,0,.011,.006,.017,.005)
    oval('Spark',-.005,.008,.016,.0048,.0048,.002,8,6)
    oval('Spark',.006,-.008,.015,.002,.002,.001,8,5)
    finish('Eye'+key,(s*.039,.321,.27))
for front in [True,False]:
    rows=[]
    for y,w,d,z in [(0,.018,.02,0),(-.022,.035,.04,0),(-.064,.032,.038,.01),(-.096,.023,.025,.002),(-.13,.019,.02,0),(-.156,.018,.019,0)]:
        rows.append([(w*cos(i*pi/7),y,z+d*sin(i*pi/7)) for i in range(14)])
    rings(rows,'Fur')
    if not front:oval('Fur',0,-.045,0,.047,.065,.067)
    oval('Bib',0,-.153,.01,.026,.018,.036)
    for i in [-1,0,1]:oval('Bib',i*.013,-.156,.032,.011,.013,.015,8,5)
    finish('Foreleg' if front else 'Hindleg',(.055,.17,.124 if front else -.12))
rows=[]
for j in range(25):
    r=(.029-.007*j/24)*sqrt(1-max(0,(j-22)/2)**2)
    rows.append([(r*cos(i*pi/6),r*sin(i*pi/6),-j*.0175) for i in range(12)])
rings(rows,lambda j,i:'Bib' if j>=20 else 'Fur',True)
finish('Tail',(0,.205,-.19))
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/models/tabby.glb'),export_format='GLB',export_yup=True,export_extras=False,export_vertex_color='ACTIVE')
for o in list(bpy.context.scene.objects):
    x,y,z=o['rest'];o.location=(x,-z,y)
    if o.name.endswith('leg'):
        other=o.copy();bpy.context.collection.objects.link(other);other.location.x=-x
# Native Blender hair curves. The web build packs each tapered strand into 16 bytes.
from random import Random
import struct
rng=Random(541)
def y_up(v):
    return (v.x,v.z,-v.y)

def groom(o,count,stream):
    geo=o.data
    geo.calc_loop_triangles()
    triangles=[t for t in geo.loop_triangles if geo.materials[t.material_index].name=='Fur']
    weights=[t.area for t in triangles]
    paint=geo.color_attributes.get('Color')
    positions=[]; radii=[]; packed=bytearray()
    for t in rng.choices(triangles,weights,k=count):
        a,b,c=[geo.vertices[i] for i in t.vertices]
        u,v=rng.random(),rng.random()
        if u+v>1:u,v=1-u,1-v
        base=a.co*(1-u-v)+b.co*u+c.co*v
        normal=(a.normal*(1-u-v)+b.normal*u+c.normal*v).normalized()
        if normal.length<.9:continue
        x,y,z=base
        flow=Vector((.1,1,-.66))
        length=.016
        if o.name=='Face':
            if y<-.038 and abs(x)<.071 and z<.047:continue
            flow=Vector((x*15,.64,z*5-.42))
            length=.011 if z<.04 else .006
        elif o.name.startswith('Ear'):
            flow=Vector((x*8,.1,1));length=.0055
        elif o.name.endswith('leg'):
            flow=Vector((0,.18,-1));length=.006
        elif o.name=='Tail':
            flow=Vector((0,1,0));length=.014
        length*=rng.uniform(.57,1.26)
        tangent=flow-normal.dot(flow)*normal
        direction=(normal*rng.uniform(.43,.94)+tangent+Vector([rng.uniform(-.18,.18) for _ in range(3)])).normalized()
        start=base-normal*.00085
        tip=base+direction*length
        positions.extend((*start,*(start.lerp(tip,.48)+normal*length*.14),*tip))
        radii.extend((.00024,.00015,.000018))
        tone=sum(paint.data[i].color[0]*w for i,w in zip(t.vertices,(1-u-v,u,v))) if paint else 1
        tone=max(.24,min(1.55,tone*rng.uniform(.71,1.25)))
        packed.extend(struct.pack('<6h3bB',*[round(q*30000) for q in (*y_up(start),*y_up(tip))],
                                  *[round(q*127) for q in y_up(normal)],round(tone*160)))
    name=o.name.encode()
    stream.write(struct.pack('<BI',len(name),len(packed)//16)+name+packed)
    hair=bpy.data.hair_curves.new(o.name+' coat')
    hair.add_curves([3]*(len(radii)//3))
    hair.attributes['position'].data.foreach_set('vector',positions)
    hair.attributes.new('radius','FLOAT','POINT').data.foreach_set('value',radii)
    hair.materials.append(mats['Fur'])
    obj=bpy.data.objects.new(o.name+' strands',hair)
    bpy.context.collection.objects.link(obj)
    obj.parent=o
    if o.name.endswith("leg"):
        twin=obj.copy()
        bpy.context.collection.objects.link(twin)
        twin.parent=bpy.data.objects[o.name+".001"]

with (root/'public/assets/models/tabby.fur').open('wb') as stream:
    for name,count in [('Torso',12000),('Face',6800),('EarL',520),('EarR',520),('Foreleg',820),('Hindleg',1050),('Tail',2100)]:
        groom(bpy.data.objects[name],count,stream)


bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'tools/Tabby.blend'),compress=True)
