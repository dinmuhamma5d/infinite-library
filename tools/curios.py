"""Build the windowsill collection with Blender 4.5. Z up, front faces -Y."""
import bpy, math
from math import sin, cos, pi
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name,hexcode,rough=.65,metal=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=tuple((v/255)**2.2 for v in bytes.fromhex(hexcode))+(1,)
    m.roughness=rough
    m.metallic=metal
    return m
gold=material('Antique brass','dcaa59',.32,.48)
oak=material('Smoked oak','653825',.42)
jade=material('Celadon','317876',.25)
ivory=material('Bone china','fff0d3',.25)
def put(o,m):
    o.data.materials.append(m)
    pieces.append(o)
    return o
def mesh(m,verts,faces):
    data=bpy.data.meshes.new(m.name)
    data.from_pydata(verts,[],faces)
    o=bpy.data.objects.new(m.name,data)
    bpy.context.collection.objects.link(o)
    for f in data.polygons:f.use_smooth=True
    return put(o,m)
def turn(m,x,y,profile,n=24):
    v=[(x+r*cos(i*2*pi/n),y+r*sin(i*2*pi/n),z) for z,r in profile for i in range(n)]
    f=[]
    for j in range(len(profile)-1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n
            f.append((a,b,b+n,a+n))
    return mesh(m,v,f)
def cord(m,pts,r=.004,loop=False):
    data=bpy.data.curves.new('Welt','CURVE')
    data.dimensions='3D';data.bevel_depth=r;data.bevel_resolution=0
    spline=data.splines.new('POLY');spline.points.add(len(pts)-1)
    for a,p in zip(spline.points,pts):a.co=(*p,1)
    spline.use_cyclic_u=loop
    o=bpy.data.objects.new('Trim',data);bpy.context.collection.objects.link(o)
    return put(o,m)
def stud(m,p,r):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=4,radius=r,location=p)
    return put(bpy.context.object,m)
def finish(name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in pieces:o.select_set(True)
    bpy.context.view_layer.objects.active=pieces[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    o=bpy.context.object
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    o.name=name
    pieces.clear()
    return o
pieces=[]
def ball(m,p,r,scale=(1,1,1),n=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=n//2,radius=r,location=p)
    obj=put(bpy.context.object,m)
    obj.scale=scale
    for f in obj.data.polygons:f.use_smooth=True
    return obj
def ring(m,z,r,rim,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=rim,major_segments=32,minor_segments=5,location=(0,0,z),rotation=rot)
    for polygon in bpy.context.object.data.polygons:polygon.use_smooth=True
    return put(bpy.context.object,m)
def foot(r):
    turn(oak,0,0,[(0,r),(.011,r),(.016,r*.9),(.023,r*.83),(.026,r*.83),(.026,0)],32)
    ring(gold,.012,r*.98,.002)
    ring(gold,.024,r*.83,.002)
def cone(m,p,r,h):
    bpy.ops.mesh.primitive_cone_add(vertices=10,radius1=r,radius2=0,depth=h,location=p)
    put(bpy.context.object,m)
blue=material('Midnight enamel','15436a',.28)
pink=material('Cherry silk','ff9ea1')
amber=material('Honey glass','ffd078',.2)
pearl=material('Mother of pearl','ffdccb',.18)
foot(.081)
turn(gold,0,0,[(.025,.041),(.036,.029),(.045,.016),(.066,.009),(.074,.016)])
ring(gold,.16,.097,.004,(pi/2,0,0))
ring(gold,.16,.091,.003,(0,.2,0))
for i in range(12):
    a=i*pi/6
    stud(gold,(.092*cos(a),.092*sin(a),.16-.018*cos(a)),.004)
finish('Atlas')
for ang in [-.75,.75]:ring(gold,.16,.078,.0027,(pi/2,0,ang))
ring(gold,.16,.084,.003,(.32,-.49,0))
ball(blue,(0,0,.16),.042,n=24)
for i in [-1,0,1]:ring(gold,.16+i*.02,.042 if not i else .037,.0014)
ball(amber,(.072,0,.196),.012)
finish('Orbit')
foot(.074)
turn(gold,0,0,[(.026,.064),(.034,.068),(.043,.057),(.047,.049)],8)
turn(amber,0,0,[(.043,.046),(.056,.052),(.171,.052),(.184,.046)],8)
for j in range(8):
    a=j*pi/4
    cord(gold,[(.054*cos(a),.054*sin(a),z) for z in [.04,.186]],.003)
    for sign in [-1,1]:
        cord(gold,[(.054*cos(a),.054*sin(a),.067),(.054*cos(a+sign*pi/4),.054*sin(a+sign*pi/4),.15)],.0016)
turn(oak,0,0,[(.18,.068),(.19,.069),(.204,.045),(.217,.021),(.227,.02),(.228,0)],8)
for z,r in [(.05,.054),(.175,.054),(.19,.07),(.222,.021)]:ring(gold,z,r,.0025)
ring(gold,.245,.021,.003,(pi/2,0,0))
finish('Lantern')
foot(.061)
turn(jade,0,0,[(.025,.036),(.04,.048),(.075,.056),(.09,.052),(.113,.025),(.14,.018),(.147,.027),(.152,.025),(.152,.016)],32)
for z,r in [(.043,.05),(.052,.052),(.147,.027)]:ring(gold,z,r,.002)
for j in range(8):
    a=j*pi/4
    ball(gold,(.055*cos(a),.055*sin(a),.076),.005,(1,1,1.8),8)
finish('Vase')
for i,(x,y,z) in enumerate([(-.105,0,.243),(-.068,.008,.277),(.022,.02,.288),(.098,.006,.239),(.076,-.02,.204),(-.026,-.036,.225)]):
    cord(oak,[(0,0,.124),(x*.26,y*.3,.181),(x*.63,y,z-.017),(x,y,z)],.0023)
    for k in range(5):
        a=k*pi*.4+i
        ball(ivory if i%2 else pink,(x+.012*cos(a),y,z+.012*sin(a)),.011,(1,.52,.96),8)
    stud(gold,(x,y-.009,z),.006)
    ball(pink,(x*.62,y,z-.015),.009,n=10)
    ball(jade,(x*.53,y,z-.036),.013,(.48,.4,1.45),8).rotation_euler.y=(-1)**i*.87
finish('Blossom')
foot(.094)
turn(blue,0,0,[(.024,.076),(.047,.081),(.056,.086),(.056,0)],32)
ring(gold,.048,.083,.003)
ball(ivory,(0,0,.064),.081,(1,1,.21))
for x,y,z,r in [(-.028,.012,.161,.045),(.024,.023,.197,.052)]:
    cone(blue,(x,y,(z+.066)/2),r,z-.066)
    cone(ivory,(x,y,z-(z-.066)*.17),r*.36,(z-.066)*.36)
for x,y in [(-.055,-.027),(-.029,-.048),(.045,-.034),(.019,-.055)]:
    for j in range(3):cone(jade,(x,y,.089+.015*j),.019-j*.003,.046)
finish('Alps')
foot(.088)
# Fluted scallop, opening towards the reader.
for top in [False,True]:
    vs=[];fs=[]
    for j in range(9):
        t=j/8
        for i in range(49):
            a=(i/48-.5)*2.05
            r=t*(.165+.004*cos(a*36))
            fold=.008*t*cos(a*36)
            x=r*sin(a)*.85
            y=.049-r*cos(a)*(.36 if top else .84)
            z=.043+(.92*r*cos(a*.64) if top else .029*(2*t-1)**2)+fold
            vs.append((x,y,z))
            if i*j:
                k=len(vs)-1;fs.append((k-50,k-49,k,k-1))
    mesh(pearl if top else pink,vs,fs)
    cord(gold,vs[-49:],.002)
ball(ivory,(0,-.018,.087),.041,n=24)
finish('Shell')
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/models/curios.glb'),export_format='GLB',export_yup=True)
for o in bpy.context.scene.objects:
    o.location.x={'Atlas':-.66,'Orbit':-.66,'Lantern':-.33,'Vase':0,'Blossom':0,'Alps':.33,'Shell':.66}[o.name]
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'tools/Curios.blend'),compress=True)
