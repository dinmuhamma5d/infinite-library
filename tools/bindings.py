"""Run with Blender 4.5 (or bpy) to rebuild the shared, Y-up shelf meshes."""
import bpy, json, pathlib, math
from mathutils import Vector

root = pathlib.Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
palette = {}
for name, color in [('Morocco',(.21,.035,.018)),('Paper',(.86,.68,.41)),('Brass',(.88,.49,.12)),('Glass',(1,.71,.28)),('Walnut',(.12,.042,.019)),('Hide',(.025,.125,.103))]:
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color,1)
    m.metallic = .78 if name=='Brass' else 0
    palette[name] = m

out = {}
def collect(label, mat):
    obj = bpy.context.object
    obj.name = label+' • '+mat
    obj.data.materials.append(palette[mat])
    out.setdefault(label, []).append(obj)
    return obj

def block(label, mat, center, size, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = collect(label,mat)
    obj.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        edge=obj.modifiers.new('Bound edges','BEVEL')
        edge.width=bevel
        edge.segments=3 if mat=="Hide" else 1
        bpy.ops.object.modifier_apply(modifier=edge.name)

# Rounded leather spine and raised gilt ribs, facing -Y.
def arc(z0,z1,offset,metal=False):
    verts=[]
    for z in (z0,z1):
        for k in range(7):
            t=(k-3)*.39
            verts.append((.058*math.sin(t),-.149-.021*math.cos(t)-offset,z))
    faces=[(k,k+1,k+8,k+7) for k in range(6)]
    mesh=bpy.data.meshes.new('Curved binding')
    mesh.from_pydata(verts,[],faces)
    obj=bpy.data.objects.new('Spine',mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    collect('folio','Brass' if metal else 'Morocco')
    if not metal:
        for p in mesh.polygons: p.use_smooth=True

block('folio','Paper',(0,0,0),(.091,.307,.476))
for x in [-.0505,.0505]:
    block('folio','Morocco',(x,.005,0),(.009,.33,.5),.002)
arc(-.25,.25,0)
for z in [-.218,-.158,.062,.20]:
    arc(z-.004,z+.004,.0018,True)
block('distant','Morocco',(0,0,0),(.11,.34,.5))
for z,r1,r2,h in [(-.31,.16,.19,.064),(.31,.19,.16,.064),(.38,.16,.048,.08),(.447,.034,.008,.064),(-.365,.065,.15,.05)]:
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=r1,radius2=r2,depth=h,location=(0,0,z))
    collect('lantern','Brass')
for k in range(6):
    a=k*math.pi/3
    block('lantern','Brass',(.15*math.cos(a),.15*math.sin(a),0),(.018,.018,.58))
bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=.139,depth=.565)
collect('glow','Glass')

# Furniture dimensions in metres, front towards the reader (+Z in Three).
def piece(kind,mat,x,y,z,w,h,d,b=0):
    block(kind+mat,mat,(x,-z,y),(w,d,h),b)

def leg(kind,x,z,h):
    profile=[(0,.027),(.06,.032),(.10,.046),(.17,.035),(.53,.023),(.67,.048),(.72,.05),(.77,.035),(.84,.045),(1,.045)]
    verts=[]; faces=[]
    for j,(level,r) in enumerate(profile):
        for k in range(12):
            a=k*math.pi/6
            verts.append((x+r*math.cos(a),-z+r*math.sin(a),h*level))
            if j:
                i=(j-1)*12+k
                q=(j-1)*12+(k+1)%12
                faces.append((i,q,q+12,i+12))
    mesh=bpy.data.meshes.new('Turned walnut')
    mesh.from_pydata(verts,[],faces)
    obj=bpy.data.objects.new('Leg',mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    collect(kind+'Walnut','Walnut')
    for face in mesh.polygons: face.use_smooth=True
    bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=.047,depth=.014,location=(x,-z,h*.84))
    collect(kind+'Brass','Brass')

def stud(kind,x,y,z,r):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=r,location=(x,-z,y))
    collect(kind+'Brass','Brass')

piece('case','Walnut',0,1.3,-.18,2.4,2.6,.04)
for x in (-1.15,0,1.15):
    piece('case','Walnut',x,1.3,0,.09,2.6,.4,.006)
    piece('case','Walnut',x,1.3,.218,.082,2.42,.038,.009)
    for dx in (-.019,.019):
        piece('case','Brass',x+dx,1.3,.238,.003,2.24,.003)
    for y in (.14,2.45):
        piece('case','Walnut',x,y,.225,.125,.13,.066,.009)
        stud('case',x,y,.257,.026)
for j in range(6):
    y=.1+j*.48
    piece('case','Walnut',0,y,0,2.4,.065,.42,.006)
    piece('case','Brass',0,y,.211,2.38,.005,.003)
for y,w,h,d in [(.05,2.49,.10,.52),(2.56,2.46,.08,.5),(2.625,2.53,.055,.56)]:
    piece('case','Walnut',0,y,0,w,h,d,.011)
piece('case','Brass',0,2.596,0,2.48,.009,.51)

piece('desk','Walnut',0,.757,0,1.78,.066,.90,.013)
piece('desk','Brass',0,.743,0,1.783,.006,.903)
piece('desk','Walnut',0,.655,0,1.61,.142,.755,.008)
for x in (-.75,.75):
    for z in (-.34,.34): leg('desk',x,z,.59)
for x in (-.52,0,.52):
    piece('desk','Walnut',x,.657,.391,.502,.115,.032,.009)
    piece('desk','Brass',x,.657,.413,.112,.026,.014,.004)
    stud('desk',x,.657,.432,.019)
piece('desk','Hide',0,.791,0,.89,.004,.76,.002)
for a in (-1,1):
    piece('desk','Brass',0,.793,a*.363,.86,.001,.003)
    piece('desk','Brass',a*.428,.793,0,.003,.001,.73)

piece('chair','Walnut',0,.325,0,.9,.094,.76,.016)
piece('chair','Hide',0,.446,-.04,.77,.17,.74,.074)
piece('chair','Walnut',0,.865,.382,.91,1.06,.113,.052)
piece('chair','Hide',0,.875,.303,.864,1.02,.195,.092)
piece('chair','Hide',0,.87,.446,.77,.87,.036,.017)
for sign in (-1,1):
    piece('chair','Brass',sign*.36,.87,.465,.005,.82,.003)
    piece('chair','Brass',0,.87+sign*.41,.465,.725,.005,.003)
for x in (-.42,.42):
    for z in (-.29,.29): leg('chair',x,z,.29)
    piece('chair','Hide',x,.547,-.035,.152,.415,.769,.066)
    piece('chair','Hide',x,.738,-.033,.193,.151,.816,.072)
    for y in (.4,.465,.53,.595,.66,.725): stud('chair',x,y,-.42,.011)
for row in range(4):
    for col in range(4-row%2):
        stud('chair',(col-1.5+.5*(row%2))*.18,.65+row*.176,.202,.014)

# Open reading copy. The writing surface shares its UVs with the walking view.
for sign in (-1,1):
    block('openCover','Morocco',(sign*.164,0,0),(.314,.455,.012),.004)
    for edge in (-1,1):
        block('openGilt','Brass',(sign*.162,edge*.219,.006),(.299,.0018,.001))
        block('openGilt','Brass',(sign*.31,edge*.214,.006),(.012,.012,.0015),.0006)
    block('openGilt','Brass',(sign*.312,0,.006),(.0018,.439,.001))
block('openCover','Morocco',(0,0,.002),(.027,.454,.017),.007)
for i in range(6):
    width=.307-i*.0014
    depth=.213-i*.0011
    verts=[]; faces=[]
    for k in range(49):
        x=width*(k-24)/24
        lift=(.011*(1-math.exp(-abs(x)*55))+.005*math.sin(math.pi*abs(x)/width))*i/5
        z=.006+i*.0033+lift
        verts.extend([(x,-depth,z),(x,-depth,z+.00315),(x,depth,z+.00315),(x,depth,z)])
        if k:
            a=(k-1)*4
            for j in range(4):
                b=(j+1)%4
                faces.append((a+j,a+j+4,a+b+4,a+b))
    faces.extend([(0,1,2,3),(195,194,193,192)])
    mesh=bpy.data.meshes.new('Folded signature')
    mesh.from_pydata(verts,[],faces)
    for face in mesh.polygons:
        face.use_smooth=face.normal.z>.8
    obj=bpy.data.objects.new('Leaves',mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    collect('openPages','Paper')

# Split vertices at hard edges and UV seams. Store only unique vertices + indices.
def pack(label,objects):
    data=[]; ids={}; indices=[]
    for obj in objects:
        mesh=obj.data
        mesh.calc_loop_triangles()
        for tri in mesh.loop_triangles:
            for loop in tri.loops:
                v=obj.matrix_world @ mesh.vertices[mesh.loops[loop].vertex_index].co
                n=mesh.corner_normals[loop].vector
                x,y,z=v.x,v.z,-v.y
                u,w=0,0
                if label in ('folio','distant'):
                    x,y,z=x/.11,y/.5,z/.34
                    surface=obj.active_material.name
                    panel=3 if surface=='Brass' else 2 if surface=='Paper' or n.z>.9 else 0 if n.y<-.3 else 1
                    u=(panel+.04+.92*(.5+(x if panel==0 or abs(n.x)<.8 else z)))/4
                    w=.012+.976*(.5+(z if abs(n.z)>.8 else y))
                elif label.startswith('open'):
                    u,w=.5+x/.6,.5-z/.415
                elif label.startswith(('case','desk','chair')):
                    u,w=(z,y) if abs(n.x)>.7 else (x,z) if abs(n.z)>.7 else (x,y)
                key=tuple(round(i,5) for i in (x,y,z,n.x,n.z,-n.y,u,w))
                if key not in ids:
                    ids[key]=len(ids)
                    data.extend(key)
                indices.append(ids[key])
    return [data,indices]

bpy.context.view_layer.update()
assets={label:pack(label,objs) for label,objs in out.items()}
(root/'public'/'bindings.json').write_text(json.dumps(assets,separators=(',',':')))
for i,(label,objs) in enumerate(out.items()):
    for obj in objs:
        if label.startswith('open'):
            obj.location.x+=1
            obj.location.y+=3
            obj.location.z+=.8
            continue
        if label.startswith(('case','desk','chair')):
            obj.location.x+= -2.6 if label.startswith('case') else 1
            obj.location.y+= 1.6 if label.startswith('chair') else 3 if label.startswith('desk') else 2.7
            continue
        obj.location.x+= .32 if i==1 else .86 if i>1 else 0
        obj.location.z+= .4 if i>1 else .25
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'tools'/'Bindings.blend'),compress=True)
print({k:len(v[1])//3 for k,v in assets.items()})
