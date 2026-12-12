"""Blender -b -t 4 --python tools/fontana.py. Build the Fontana del Piccione."""
import bpy
from math import sin, cos, pi, tau
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
stone, cream, shade, blue = 'edd0a3', 'fff1cd', 'bc8265', '187888'
gold, ochre, lemon, ink = 'ffa723', 'cb601e', 'ffdf60', '422237'
parts = []

def finish(color, rot):
    ob = bpy.context.object
    ob.rotation_euler = rot
    data = ob.data
    c = data.color_attributes.new(name="Tint", type="BYTE_COLOR", domain="POINT")
    rgb = [v / 255 for v in bytes.fromhex(color)] + [1]
    for v in c.data:
        v.color_srgb = rgb
    parts.append(ob)

def ball(color, pos, size, rot=(0,0,0), n=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n, ring_count=n//2, location=pos)
    bpy.context.object.scale = size
    bpy.ops.object.shade_smooth()
    finish(color, rot)

def cone(color, pos, r, top, height, n=48, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=top, depth=height, location=pos)
    finish(color,rot)

# Travertine steps, glazed frieze, scalloped upper basin
for z,r,t,h,c in [
    (.07,5.25,5.16,.14,stone),(.19,5.1,5,.1,cream),(.32,4.95,4.86,.18,shade),
    (.52,4.89,4.89,.32,blue),(.7,4.94,4.96,.07,gold),(.8,5.03,5.12,.15,stone),
    (.91,5.17,5.13,.09,cream),(1.05,1.35,1.2,.33,shade),(1.3,1.2,.84,.19,cream),
    (1.5,.84,.66,.28,stone),(2.05,.64,.49,1.1,shade),(2.61,.74,.74,.16,cream),
    (2.76,.66,.99,.14,gold),(3.04,.94,1.92,.48,stone),(3.28,1.94,2,.15,cream),
    (3.4,1.99,1.99,.1,blue),(3.5,2.07,2.05,.12,cream),(3.76,.7,.5,.5,stone),
    (4.02,.58,.64,.12,gold)]:
    cone(c,(0,0,z),r,t,h)
for i in range(96):
    a=tau*(i+.5)/96
    ball(cream if i%2 else lemon,(4.89*sin(a),-4.89*cos(a),.52),(.104,.048,.104),(0,0,a),8)
for i in range(16):
    a=tau*i/16
    cone(cream,(.59*sin(a),.59*cos(a),2.02),.135,.082,1.04,8)
    ball(cream,(1.46*sin(a),-1.46*cos(a),3),(.245,.55,.18),(-.46,0,a),10)
# His Royal Coohighness, a pigeon striking an operatic high note.
for s in [-1,1]:
    ball(ochre,(.26*s,-.11,4.17),(.23,.39,.13))
    for j in [-1,0,1]:
        ball(gold,(.26*s+.115*j,-.37,4.18),(.067,.23,.073),(0,0,.24*j),10)
    for k in range(4):
        ball(ochre if k%2 else gold,(s*(.12+k*.1),.85,4.76),(.16,.88,.13),(.36,0,-s*k*.1),12)
ball(gold,(0,0,4.93),(.84,1, .9),(.25,0,0),28)
ball(lemon,(0,-.55,4.98),(.7,.57,.74),n=24)
for s in [-1,1]:
    ball(ochre,(s*.8,.02,5.16),(.32,.54,.66),(0,s*.71,0))
    for j in range(5):
        a=.37+j*.234
        ball(lemon if j%2==0 else gold,(s*(.69+.66*sin(a)),.03,5.07+.66*cos(a)),(.157,.26,.72-j*.047),(0,s*a,0))
    for j in range(3):
        ball(gold,(s*(.77+.22*j),-.25,5.37-j*.13),(.17,.18,.27),(0,s*.7,0),12)
ball(gold,(0,-.48,5.86),(.64,.66,.66),n=24)
for s in [-1,1]:
    ball(cream,(s*.285,-1,5.96),(.257,.19,.3))
    ball(ink,(s*.24,-1.16,6.01),(.102,.079,.14))
    ball('ffffff',(s*.24+.024,-1.23,6.06),(.033,.023,.04),n=8)
    ball(ochre,(s*.31,-.99,6.24),(.22,.094,.069),(0,-s*.29,0))
cone(ochre,(0,-1.26,5.59),.24,.02,.46,12,(pi*.62,0,0))
cone(gold,(0,-1.29,5.77),.28,.01,.58,12,(pi*.43,0,0))
cone(ochre,(0,-.44,6.46),.32,.42,.18,16)
for j in range(7):
    a=j*tau/7
    cone(gold,(.33*sin(a),-.44+.33*cos(a),6.65),.154,.025,.34,7)
    ball(lemon,(.33*sin(a),-.44+.33*cos(a),6.83),(.061,)*3,n=8)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.join()
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.context.object.name = 'Fontana del Piccione'
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'public/fontana.glb'),
    export_materials='NONE', export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True)
