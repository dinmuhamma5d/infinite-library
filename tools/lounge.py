"""Build the lounge set with Blender 4.5. Z up, front faces -Y."""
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
wine=material('Merlot velvet','702536',.93)
edge=material('Silk welt','c57952')
gold=material('Antique brass','dcaa59',.32,.48)
oak=material('Smoked oak','653825',.42)
jade=material('Celadon','317876',.25)
ivory=material('Bone china','fff0d3',.25)
tea=material('Assam','932e09',.19)
stone=material('Travertine','c9a57c')
dark=material('Chocolate marble','513025')
def put(o,m):
    o.data.materials.append(m)
    pieces.append(o)
    return o
def box(m,p,size,r=.01,tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p)
    o=put(bpy.context.object,m)
    o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    b=o.modifiers.new('Edge','BEVEL')
    b.width=r;b.segments=4 if r>.03 else 2
    bpy.ops.object.modifier_apply(modifier=b.name)
    o.rotation_euler.x=tilt
    for f in o.data.polygons:f.use_smooth=True
    o.modifiers.new('Normals','WEIGHTED_NORMAL')
    bpy.ops.object.modifier_apply(modifier='Normals')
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
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=5,radius=r,location=p)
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
box(oak,(0,0,.172),(.93,.81,.085),.028)
box(wine,(0,0,.266),(.94,.82,.17),.05)
box(wine,(0,-.06,.413),(.721,.76,.183),.085)
for z in [.383,.45]:
    pts=[]
    for i in range(64):
        a=i*pi/32
        pts.append((.355*math.copysign(abs(cos(a))**.26,cos(a)),-.06+.377*math.copysign(abs(sin(a))**.26,sin(a)),z))
    cord(edge,pts,.004,True)
box(wine,(0,.34,.805),(.92,.21,1.043),.098,-.105)
# Diamond quilting, with compressed folds where the padded panels meet.
box(wine,(0,.254,.865),(.79,.099,.863),.045,-.105)
v=[];f=[]
for j in range(49):
    z=.46+j*.017
    for i in range(49):
        x=(i-24)*.016
        a=x/.192;b=(z-.46)/.204
        puff=abs(sin(pi*(a+b)/2)*sin(pi*(a-b)/2))**.38
        v.append((x,.186+.105*(z-.46)-.079*puff,z))
        if i*j:
            k=len(v)-1;f.append((k-50,k-49,k,k-1))
mesh(wine,v,f)
for j in range(1,4):
    for i in range(-1,2):
        if (i+j)%2==0:stud(gold,(i*.192,.18+.02142*j,.46+j*.204),.018)
for s in [-1,1]:
    x=s*.424
    box(wine,(x,0,.456),(.159,.792,.42),.072)
    box(wine,(x,.212,.948),(.16,.37,.694),.078,-.16)
    box(wine,(x,-.032,.681),(.225,.848,.21),.102)
    cord(edge,[(x+.09*cos(i*pi/16),-.443,.68+.081*sin(i*pi/16)) for i in range(32)],.005,True)
    for i in range(6):stud(gold,(x,-.4,.28+i*.05),.01)
    for y in [-.32,.32]:
        turn(oak,x,y,[(0,.029),(.027,.034),(.048,.026),(.083,.055),(.11,.05),(.118,.036),(.15,.057)],12)
        turn(gold,x,y,[(.008,.032),(.027,.035)],12)
box(jade,(-.034,-.025,.628),(.431,.18,.28),.085,-.34).rotation_euler.y=.12
chair=finish('Wingback')
turn(oak,0,0,[(0,.23),(.022,.23),(.032,.21),(.037,.16),(.066,.133),(.084,.076),(.105,.067),(.147,.085),(.19,.078),(.226,.047),(.31,.041),(.36,.084),(.38,.086),(.4,.063),(.428,.21),(.434,.311),(.47,.328),(.48,.35),(.504,.35),(.51,.336),(.51,0)],48)
for z,r in [(.021,.232),(.09,.078),(.218,.06),(.38,.09),(.48,.352)]:
    turn(gold,0,0,[(z,r),(z+.008,r)],40)
turn(jade,-.09,0,[(.51,.057),(.52,.076),(.55,.094),(.606,.099),(.654,.071),(.66,.061),(.67,.062),(.68,.048),(.688,.012),(.688,0)])
stud(gold,(-.09,0,.7),.017)
turn(gold,-.09,0,[(.659,.064),(.666,.064)])
cord(jade,[(-.17-.072*sin(i*pi/16),0,.646-.096*i/16) for i in range(17)],.011)
cord(jade,[(-.014,0,.561),(.022,0,.584),(.045,0,.642),(.064,0,.652)],.016)
for y in [-.135,.135]:
    x=.14
    turn(ivory,x,y,[(.51,.056),(.519,.082),(.522,.082),(.516,.043),(.516,0)])
    turn(ivory,x,y,[(.517,.027),(.534,.037),(.576,.046),(.588,.046),(.588,.042),(.55,.037)])
    turn(gold,x,y,[(.583,.047),(.589,.047)])
    turn(tea,x,y,[(.578,.043),(.578,0)])
    cord(ivory,[(x+.041+.025*sin(i*pi/12),y,.58-.04*i/12) for i in range(13)],.005)
table=finish('TeaService')

box(dark,(0,-.48,.055),(2.92,1,.11),.025)
box(dark,(0,-.345,1.514),(3.08,.73,.112),.025)
for z,w,d,h,m in [(1.06,2.73,.59,.19,stone),(1.24,2.79,.61,.24,stone),(1.398,2.89,.64,.085,dark),(1.447,3,.68,.036,gold)]:
    box(m,(0,-d/2,z),(w,d,h),.012)
for s in [-1,1]:
    box(stone,(s*.99,-.268,.57),(.72,.536,.94),.012)
    for x in [.79,1.19]:
        x*=s
        turn(stone,x,-.57,[(.12,.133),(.195,.133),(.22,.11),(.24,.114),(.266,.097),(.831,.09),(.86,.105),(.885,.127),(.964,.135)],24)
        for z in [.225,.864]:turn(gold,x,-.57,[(z,.115),(z+.016,.115)])
        for i in range(-3,4):
            a=i*.44
            cord(stone,[(x+r*sin(a),-.57-r*cos(a),z) for z,r in [(.278,.093),(.829,.086)]],.009)
    box(gold,(s*.631,-.559,.538),(.032,.045,.86))
box(gold,(0,-.588,.978),(1.32,.048,.035))
for i in range(-12,13):
    box(dark,(i*.105,-.628,1.351),(.056,.066,.082),.006)
for i in range(-4,5):
    x=i*.27
    box(dark,(x,-.617,1.214),(.126,.031,.126),.008).rotation_euler.y=pi/4
    stud(gold,(x,-.645,1.214),.034)
mantel=finish('Mantel')
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/models/lounge.glb'),export_format='GLB',export_yup=True,export_cameras=False,export_lights=False)
chair.location.x=-1.3;chair.location.y=-1.6
other=chair.copy();bpy.context.collection.objects.link(other)
other.location.x=1.3
chair.rotation_euler.z=.8;other.rotation_euler.z=-.8
table.location.y=-2
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'tools/Lounge.blend'),compress=True)

