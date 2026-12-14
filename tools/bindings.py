"""Run with Blender 4.5 (or bpy) to rebuild the shared, Y-up shelf meshes."""
import bpy, json, pathlib, math
from mathutils import Vector

root = pathlib.Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
palette = {}
for name, color in [('Morocco',(.21,.035,.018)),('Paper',(.86,.68,.41)),('Brass',(.88,.49,.12)),('Glass',(1,.71,.28))]:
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
        edge.segments=1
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
        obj.location.x+= .32 if i==1 else .86 if i>1 else 0
        obj.location.z+= .4 if i>1 else .25
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'tools'/'Bindings.blend'),compress=True)
print({k:len(v[1])//3 for k,v in assets.items()})
