"""BryanF • studio collection. Run with Blender 4.3+ in background mode.
blender -b -t 4 -P scripts/blender/beth-studio.py -- <output_folder> [pixel_width] [piece]
"""
import sys
from math import sin, cos, pi, copysign
from pathlib import Path
import bpy
from mathutils import Vector, Matrix

args=sys.argv[sys.argv.index('--')+1:]
dest=Path(args[0]).absolute()
dest.mkdir(exist_ok=True,parents=True)
size=int(args[1]) if len(args)>1 else 960
piece=args[2] if len(args)>2 else 'orbit'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=8 if size<950 else 52
sc.cycles.use_denoising=False
sc.cycles.max_bounces=6
sc.cycles.sample_clamp_indirect=4.0
sc.cycles.adaptive_threshold=.025
sc.render.film_transparent=True
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_x=size
sc.render.resolution_y=int(size*.84) if piece=='orbit' else size
sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-.36
world=bpy.data.worlds.new('Obsidian')
world.use_nodes=True
sc.world=world
world.node_tree.nodes['Background'].inputs[0].default_value=(.045,.05,.082,1)
def look(o,at=(0,0,0)):
    o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,0,18))
cam=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=8.48 if piece=='orbit' else 7.6
sc.camera=cam

def area(pos,power,w,h,col,roll=0):
    bpy.ops.object.light_add(type='AREA',location=pos)
    light=bpy.context.object
    look(light)
    light.rotation_euler.rotate_axis('Z',roll)
    light.data.energy=power
    light.data.color=col
    light.data.shape='RECTANGLE'
    light.data.size=w
    light.data.size_y=h
white=(.94,.97,1)
acid=(.56,1,.005)
uv=(.24,.035,1)
area((-4.7,5.2,4.1),900,4.8,1.25,white,.35)
area((4.5,3.2,2.6),640,1.35,5.5,white,-.52)
area((0,-3.3,-4.0),940,7,1.2,acid,.15)
area((-5.5,-2.8,1.2),1140,1.5,6.5,uv,-.4)
area((4.8,-4.2,3),670,3,2.2,uv,-.3)
area((2.5,4.8,-2.5),760,4,2,acid,.64)
area((.5,1.8,7.6),495,6,.42,white,-.58)
area((1,-5,1.6),395,5,.6,white,-.4)
area((-3.2,1.1,-3),570,1.4,6,white,.7)
def metal(name,color,met=1,rough=.15,coat=.35,glow=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    for k,val in {'Base Color':(*color,1),'Metallic':met,'Roughness':rough,'Coat Weight':coat,'Coat Roughness':.08,'Emission Color':(*color,1),'Emission Strength':glow}.items():
        bs.inputs[k].default_value=val
    return m
silver=metal('Palladium',(.85,.88,.93),1,.146,.5)
dark=metal('Titanium',(.065,.065,.083),.92,.16,.55)
lime=metal('Peridot',(.49,.95,.005),.58,.178,.6,.14)
neon=metal('Lime light',(.51,1,.001),.22,.19,.23,.66)
violet=metal('Amethyst',(.24,.046,.9),.69,.18,.52,.24)
def mesh(name,pts,faces,mat):
    data=bpy.data.meshes.new(name)
    data.from_pydata(pts,[],faces)
    data.materials.append(mat)
    data.update()
    ob=bpy.data.objects.new(name,data)
    sc.collection.objects.link(ob)
    for p in data.polygons: p.use_smooth=True
    return ob

# A set of milled continuous bands, with an identical pitch and phase.
def path(t):
    return Matrix.Rotation(.52,3,'Z') @ Vector((3.04*cos(t)+.16*cos(3*t+.28),
        1.79*sin(t)+.18*sin(3*t-.15),1.55*sin(t)+.32*cos(2*t)))
def band(name,center,span,thickness,mat):
    u,v=464,52
    pts=[];faces=[]
    def signed(x): return copysign(abs(x)**.48,x)
    for i in range(u):
        t=2*pi*i/u
        origin=path(t)
        along=(path(t+.001)-path(t-.001)).normalized()
        normal=along.cross(Vector((0,0,1))).normalized()
        normal=Matrix.Rotation(2*t+.38*sin(3*t+.2)+.33,3,along)@normal
        up=along.cross(normal)
        for j in range(v):
            a=2*pi*j/v
            pts.append(origin+normal*(center+span*.5*signed(cos(a)))+up*thickness*signed(sin(a)))
            x=i*v; y=(i+1)%u*v
            faces.append((x+j,x+(j+1)%v,y+(j+1)%v,y+j))
    return mesh(name,pts,faces,mat)
if piece=='orbit':
    band('Palladium',-.62,.54,.27,silver)
    band('Shadow',-.303,.069,.23,dark)
    band('Tracer',-.22,.064,.267,neon)
    band('Blade',.149,.65,.275,lime)
    band('Sidewall',.525,.076,.219,dark)
    band('Rim',.716,.275,.267,silver)
    band('Edge',.899,.058,.238,violet)
else:
    frame=[(8,8),(548,8),(821,280),(692,521),(849,719),(600,1008),(313,1008),
        (361,887),(546,887),(705,714),(592,592),(466,592),(497,474),(576,474),
        (678,305),(508,126),(114,126),(114,606),(196,606),(161,708),(8,708)]
    slash=[(369,343),(439,343),(290,810),(210,810)]
    def badge(shape,z,d,bevel,mat):
        data=bpy.data.curves.new('Badge','CURVE')
        data.dimensions='2D';data.fill_mode='BOTH';data.extrude=d
        data.bevel_depth=bevel;data.bevel_resolution=7
        a=data.splines.new('POLY');a.points.add(len(shape)-1)
        for p,(x,y) in zip(a.points,shape):
            p.co=((x-425)/170,(508-y)/170,0,1)
        a.use_cyclic_u=True
        ob=bpy.data.objects.new('BryanF',data)
        sc.collection.objects.link(ob)
        data.materials.append(mat)
        ob.rotation_euler=(.22,-.4,-.18)
        ob.location=ob.rotation_euler.to_matrix()@Vector((0,0,z))
    badge(frame,-.45,.18,.055,silver)
    badge(frame,-.16,.054,.043,violet)
    badge(frame,.21,.17,.10,silver)
    badge(slash,.2,.55,.07,neon)

sc.render.filepath=str(dest/(piece+'.png'))
bpy.ops.render.render(write_still=True)
