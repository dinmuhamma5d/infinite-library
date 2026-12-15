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
def finish(name,offset):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces)
    slots=list(dict.fromkeys(paint))
    for c in slots:data.materials.append(mats[c])
    for f,c in zip(data.polygons,paint): f.material_index=slots.index(c);f.use_smooth=True
    obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj)
    obj['rest']=offset
    verts.clear();faces.clear();paint.clear()
# Tapered haunches, waist and shoulders with staggered tabby markings.
profile=[(-.094,.001,.001,.006),(-.081,.058,.062,.012),(-.046,.094,.093,.014),(0,.105,.103,.014),(.065,.099,.099,.01),(.13,.089,.088,.01),(.21,.097,.099,.016),(.261,.094,.101,.021),(.303,.069,.08,.032),(.334,.001,.001,.044)]
def coat(j,i):
    a=(i+.5)*pi/16
    if sin(a)<-.55 or j>=31:return 'Bib'
    return 'Stripe' if (j+int(abs(cos(a))*2))%5==1 and sin(a)>.04 else 'Fur'
rows=[]
for j,(a,b) in enumerate(zip(profile,profile[1:])):
    for k in range(4):
        z,w,h,y=[x+(v-x)*k/4 for x,v in zip(a,b)]
        rows.append([(w*cos(i*pi/16),y+h*sin(i*pi/16),z) for i in range(32)])
rings(rows,coat)
finish('Torso',(0,.17,-.12))
oval('Fur',0,0,0,.101,.084,.087,32,20)
for s in [-1,1]:
    oval('Bib',s*.023,-.028,.074,.033,.024,.023)
    for j in range(3):
        stroke('Whisker',[(s*.033,-.025+j*.005,.095),(s*.082,-.03+j*.012,.1),(s*(.145-.008*j),-.054+.021*j,.09)],.00125)
    for j in range(2):
        stroke('Stripe',[(s*.094,-.018+j*.018,.024),(s*.081,-.018+j*.018,.051),(s*.056,-.019+j*.018,.07)],.004)
    stroke('Ink',[(0,-.029,.098),(s*.012,-.036,.097),(s*.022,-.033,.096)],.0018)
oval('Bib',0,-.048,.063,.032,.018,.021)
oval('Rose',0,-.015,.098,.013,.008,.006)
stroke('Ink',[(0,-.02,.099),(0,-.03,.098)],.0016)
for i in [-1,0,1]:
    stroke('Stripe',[(i*.026,.081,.008),(i*.024,.068,.048),(i*.017,.043,.074)],.007)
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
    oval('Ink',0,0,.011,.009,.017,.005)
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
    r=(.026-.009*j/24)*min(1,(24-j)*.66)
    rows.append([(r*cos(i*pi/6),r*sin(i*pi/6),-j*.0175) for i in range(12)])
rings(rows,lambda j,i:'Bib' if j>=20 else 'Stripe' if j%5<2 else 'Fur',True)
finish('Tail',(0,.205,-.19))
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/models/tabby.glb'),export_format='GLB',export_yup=True,export_extras=False)
for o in list(bpy.context.scene.objects):
    x,y,z=o['rest'];o.location=(x,-z,y)
    if o.name.endswith('leg'):
        other=o.copy();bpy.context.collection.objects.link(other);other.location.x=-x
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'tools/Tabby.blend'),compress=True)
