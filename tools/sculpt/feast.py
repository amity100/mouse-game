"""Bake the dining-room props. Run blender -b -t 2 -P tools/sculpt/feast.py.
Small indexed position/face/palette streams for the faceted renderer.
Blender Z up -> Three Y up. Lengths are in restaurant units (7 cm).
"""
import bpy
import math
import json
from mathutils import Vector
from pathlib import Path
from math import sin, cos, tau

bpy.ops.wm.read_factory_settings(use_empty=True)
out = {}
parts = []
def keep(ob, color):
    parts.append((ob, color))
    return ob

def emit(name):
    positions, faces, colors = [], [], []
    deps = bpy.context.evaluated_depsgraph_get()
    for ob, color in parts:
        item = ob.evaluated_get(deps)
        mesh = item.data
        mesh.calc_loop_triangles()
        start = len(positions) // 3
        for v in mesh.vertices:
            p = item.matrix_world @ v.co
            positions.extend(round(k * 1000) for k in (p.x, p.z, -p.y))
        if color not in colors:
            colors.append(color)
        for tri in mesh.loop_triangles:
            faces.extend(start+i for i in tri.vertices)
            faces.append(colors.index(color))
    out[name] = [positions, faces, colors]
    print(name, len(faces)//4, "triangles")
    for ob, _ in parts:
        bpy.data.objects.remove(ob, do_unlink=True)
    parts.clear()

def cube(x,y,z,w,d,h,c,b=.05):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,y,z))
    ob=keep(bpy.context.object,c)
    ob.dimensions=(w,d,h)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bevel=ob.modifiers.new('Worn edges','BEVEL')
    bevel.width=b
    return ob

def turn(a,b,r,c,n=10,r2=None):
    d=Vector(b)-Vector(a)
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r2 or r,depth=d.length,location=Vector(a)+d*.5)
    ob=keep(bpy.context.object,c)
    ob.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    return ob

def bead(x,y,z,r,c):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=r,location=(x,y,z))
    return keep(bpy.context.object,c)

# Bent walnut service chair with a brass foot rail and red stitched upholstery.
wood='75352a'
trim='c17838'
for x in (-2.52,2.52):
    for y in (-2.24,2.24):
        turn((x*1.08,y*1.07,.04),(x,y,6.2),.235,wood,8,.32)
        turn((x*1.08,y*1.07,0),(x*1.075,y*1.06,.46),.26,trim,8)
        turn((x,y,5.4),(x,y,5.8),.355,trim,8)
    turn((x,-2.24,6.1),(x,-2.82,15),.3,wood,9,.235)
    bead(x,-2.83,15.1,.39,'e7ad50')
    turn((x,-2.4,2.1),(x,2.4,2.1),.16,wood,8)
for y in (-2.32,2.32):
    turn((-2.69,y,1.98),(2.69,y,1.98),.235,wood,9)
    turn((-1.6,y,1.98),(1.6,y,1.98),.242,'c78235',9)
cube(0,0,5.99,5.8,5.3,.65,wood,.11)
cube(0,0,6.53,5.84,5.4,.63,'ad3030',.24)
cube(0,-2.67,12.7,4.9,.62,4.3,wood,.15)
cube(0,-2.33,12.7,4.36,.34,3.7,'a12c26',.12)
for i in range(-3,4):
    bead(i*.77,2.681,6,.085,'f5c571')
emit('chair')

# A turned porcelain plate with cobalt rings and a hand-painted lemon.
def band(r0,h0,r1,h1,c,n=24):
    points=[(r*cos(tau*i/n), r*sin(tau*i/n), h) for r,h in [(r0,h0),(r1,h1)] for i in range(n)]
    faces=[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)]
    mesh=bpy.data.meshes.new('Glaze')
    mesh.from_pydata(points,[],faces)
    ob=bpy.data.objects.new('Rim',mesh)
    bpy.context.collection.objects.link(ob)
    keep(ob,c)
cream='fff2ce'
blue='164b78'
profile=[(.001,.03,cream),(1.03,.03,cream),(1.12,.04,blue),(1.17,.05,cream),(1.64,.19,cream),(1.74,.21,blue),(1.84,.24,cream),(1.9,.24,'ecab39'),(1.94,.18,blue),(1.85,.10,cream),(1.05,-.19,'f8e5c1'),(.9,-.25,blue),(.78,-.25,cream),(.001,-.14,cream)]
for a,b in zip(profile,profile[1:]):
    band(a[0],a[1],b[0],b[1],b[2])
for i in range(12):
    u=tau*i/12
    ob=bead(1.42*cos(u),1.42*sin(u),.145,.093,blue)
    ob.scale=(1.52,.84,.21)
    ob.rotation_euler.z=u+.35
bead(0,0,.045,.54,'ffb319').scale=(1.1,.87,.06)
bead(.46,.45,.06,.3,'3c8548').scale=(1,.6,.08)
emit('porcelain')

# Golden parmigiano wedge, open rind, real cavities and a wax seal.
mesh=bpy.data.meshes.new('Wedge')
poly=[(0,-1.04),(.94,.59),(.5,.82),(0,.89),(-.5,.82),(-.94,.59)]
mesh.from_pydata([(x,y,z) for z in (-.48,.48) for x,y in poly],[],[tuple(reversed(range(6))),tuple(range(6,12))]+[(i,(i+1)%6,6+(i+1)%6,6+i) for i in range(6)])
wedge=bpy.data.objects.new('Formaggio',mesh)
bpy.context.collection.objects.link(wedge)
keep(wedge,'ffce32')
for pos,r in [((.22,.43,.5),.24),((-.31,.23,.48),.144),((0,-.34,.5),.12),((.57,-.04,.064),.185),((-.61,.05,.06),.24),((-.3,-.54,-.17),.119)]:
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=r,location=pos)
    ob=wedge.modifiers.new('Eyes','BOOLEAN')
    ob.object=bpy.context.object
    ob.operation='DIFFERENCE'
wedge.modifiers.new('Soft cut','BEVEL').width=.025
for a,b in zip(poly[1:5],poly[2:]):
    mid=Vector(a).lerp(Vector(b),.5)
    panel=cube(mid.x,mid.y,0,(Vector(b)-Vector(a)).length+.027,.094,.97,'d94918',.026)
    panel.rotation_euler.z=math.atan2(b[1]-a[1],b[0]-a[0])
emit('riserva')
path=Path(__file__).resolve().parents[2]/'src/look/feast.json'
path.write_text(json.dumps(out,separators=(',',':'))+'\n')
