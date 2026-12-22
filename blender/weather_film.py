"""Build a Cycles shot from the browser export and the untouched V0.7 master."""
import argparse
import json
import math
import random
import sys
from pathlib import Path
import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('shot', type=Path)
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('--preview', action='store_true')
parser.add_argument('--render', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
shot = json.loads(args.shot.read_text(encoding='utf-8-sig'))
if shot['version'] != 1 or shot['model'] != 'Longchuan-v0.7-pbr.blend':
    raise ValueError('Unsupported scene reference')
if args.output.exists() or args.output.suffix.lower() != '.blend':
    raise ValueError('Choose a new .blend path for the shot')
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/ancestral_hall'/shot['model']))
s = bpy.context.scene
def xyz(v):
    return Vector((v[0],-v[2],v[1]))
def linear(hex_color):
    rgb=[int(hex_color[i:i+2],16)/255 for i in (1,3,5)]
    return [(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in rgb]
def linked(name,data):
    obj=bpy.data.objects.new(name,data)
    s.collection.objects.link(obj)
    return obj
def lamp(name,kind,pos,color,energy):
    light=bpy.data.lights.new(name,kind)
    light.color=linear(color)
    light.energy=energy
    obj=linked(name,light)
    obj.location=pos
    return obj
for o in s.objects:
    if o.type=='LIGHT':
        o.hide_render=True
    if o.type=='MESH':
        o.hide_render=not shot['visible'].get(o.get('layer'),True) or (shot['mode']=='walk' and o.name.startswith(('M01.entry.leaf','M01.paint.')))
cam=linked('Weather camera',bpy.data.cameras.new('Weather camera'))
c=shot['camera']
forward,up=xyz(c['forward']).normalized(),xyz(c['up']).normalized()
cam.matrix_world=Matrix((forward.cross(up),up,-forward)).transposed().to_4x4()
cam.location=xyz(c['position'])
cam.data.sensor_fit='VERTICAL'
cam.data.lens=cam.data.sensor_height/(2*math.tan(math.radians(c['fov'])/2))
cam.data.clip_start=.08
cam.data.clip_end=3400
cam.data.dof.use_dof=shot['focus']>0
cam.data.dof.focus_distance=max(.1,shot['focus'])
cam.data.dof.aperture_fstop=4.0
s.camera=cam
s.render.engine='CYCLES'
s.cycles.samples=8 if args.preview else 128
s.cycles.use_denoising=True
s.cycles.max_bounces=8
s.cycles.volume_bounces=2
s.render.resolution_x=640 if args.preview else 2560
s.render.resolution_y=round(s.render.resolution_x/c['aspect'])
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.film_transparent=False
s.view_settings.view_transform='AgX'
s.view_settings.exposure=math.log2(shot.get('exposure',1.0))
sun=lamp('Weather key','SUN',(0,0,20),shot['light']['color'],shot['light']['intensity'])
sun.rotation_euler=(-xyz(shot['light']['direction'])).to_track_quat('-Z','Y').to_euler()
sun.data.angle=math.radians(12 if shot['weather'] in ('overcast','rain') else 1.2)
night=shot['solar']['altitude']<0
if night and shot['visible']['timber']:
    for x in (0,-4,4,-7.35,7.35):
        bulb=lamp('Gate lantern','POINT',(x,-.42,3.93),'#ffe3cb',12)
        bulb.data.shadow_soft_size=.16

world=bpy.data.worlds.new('Weather sky')
world.use_nodes=True
s.world=world
nodes=world.node_tree.nodes
links=world.node_tree.links
nodes.clear()
bg=nodes.new('ShaderNodeBackground')
links.new(bg.outputs[0],nodes.new('ShaderNodeOutputWorld').inputs['Surface'])
# Reconstruct the same linear equirectangular sky as the real-time background.
import numpy as np
w,h=768,384
lat=((np.arange(h)[:,None]+.5)/h-.5)*np.pi
lon=((np.arange(w)[None,:]+.5)/w-.5)*2*np.pi
x,y,z=np.cos(lat)*np.cos(lon),np.sin(lat),np.cos(lat)*np.sin(lon)
v=np.maximum(y,0)
east,up,south=shot['solar']['direction']
toward=np.maximum(0,x*east+y*up+z*south)
xx,zz=x/(v+.48),z/(v+.48)
n=.48*np.sin(xx*6+v*3+np.sin(zz*7))+.30*np.cos(v*11-zz*8+np.sin(xx*9))+.14*np.sin(xx*23+zz*18)+.08*np.cos(xx*41-v*34)
cloud=np.clip((n+shot.get('cloud',.3)*.96-.36)/.63,0,1)
cloud=cloud**2*(3-2*cloud)
upper=np.array(linear(shot['sky']))
lower=np.array(linear(shot['horizon']))
day=shot.get('day',0 if night else 1)
rgb=(lower+(upper-lower)*(v**.51)[:,:,None])*(1-cloud[:,:,None]*.78)+lower*cloud[:,:,None]*.78
rgb=rgb*day+np.array(linear('#142135'))*(1-day)
rgb*=np.where(y<0,.32+.68*np.exp(y*8),1)[:,:,None]
glow=day*(1-cloud*.89)*(.45*toward**100+5*toward**7500)*shot.get('skySun',2.6)/3
rgb+=np.where(y>0,glow,0)[:,:,None]*np.array(linear(shot['light']['color']))
rgba=np.ones((h,w,4),dtype=np.float32)
rgba[:,:,:3]=rgb
hdr=bpy.data.images.new('Weather · sky radiance',w,h,alpha=True,float_buffer=True)
hdr.pixels.foreach_set(rgba.ravel())
hdr.pack()
env=nodes.new('ShaderNodeTexEnvironment')
env.image=hdr
links.new(env.outputs[0],bg.inputs[0])
bg.inputs[1].default_value=max(.18,shot['diffuse']*1.25)
s.view_settings.use_curve_mapping=abs(shot['grade'])>.001
if s.view_settings.use_curve_mapping:
    curves=s.view_settings.curve_mapping
    curves.initialize()
    curves.white_level=(1/(1+.075*shot['grade']),1,1/(1-.09*shot['grade']))

# Bounded air participates in true shadowed scattering in Cycles.
bpy.ops.mesh.primitive_cube_add(size=2,location=(0,20,14))
volume=bpy.context.object
volume.name='Atmosphere · local air'
volume.scale=(140,140,20)
volume.display_type='WIRE'
fog=bpy.data.materials.new('Air scatter')
fog.use_nodes=True
fog.node_tree.nodes.clear()
scatter=fog.node_tree.nodes.new('ShaderNodeVolumeScatter')
scatter.inputs['Density'].default_value=shot['fog']*.42+shot['scatter']*.045
scatter.inputs['Anisotropy'].default_value=.34
out=fog.node_tree.nodes.new('ShaderNodeOutputMaterial')
fog.node_tree.links.new(scatter.outputs[0],out.inputs['Volume'])
volume.data.materials.append(fog)

height=(ROOT/'data/rendering/exposure.bin').read_bytes()
import numpy as np
img=bpy.data.images.new('Weather · exposed surface',320,384,alpha=True,float_buffer=True)
img.colorspace_settings.name='Non-Color'
pixels=np.ones((384,320,4),dtype=np.float32)
pixels[:,:,:3]=np.frombuffer(height,dtype=np.uint8).reshape(384,320,1)/255
img.pixels.foreach_set(pixels.ravel())
img.pack()
def weather_material(mat,clip):
    mat.use_nodes=True
    tree=mat.node_tree
    def node(kind):return tree.nodes.new(kind)
    def feed(dst,src):
        if isinstance(src,bpy.types.NodeSocket):tree.links.new(src,dst)
        else:dst.default_value=src
    def mathnode(op,a,b):
        n=node('ShaderNodeMath');n.operation=op
        feed(n.inputs[0],a);feed(n.inputs[1],b)
        return n.outputs[0]
    geom=node('ShaderNodeNewGeometry')
    split=node('ShaderNodeSeparateXYZ')
    feed(split.inputs[0],geom.outputs['Position'])
    x,y,z=split.outputs
    coords=node('ShaderNodeCombineXYZ')
    feed(coords.inputs[0],mathnode('MULTIPLY_ADD',x,1/80))
    # Normalised coordinates match the south-increasing Three.js z grid.
    uv=coords.inputs[0].links[0].from_node
    uv.inputs[2].default_value=.5
    v=mathnode('MULTIPLY_ADD',y,-1/96)
    v.node.inputs[2].default_value=66/96
    feed(coords.inputs[1],v)
    tex=node('ShaderNodeTexImage');tex.image=img;tex.interpolation='Closest';tex.extension='CLIP'
    feed(tex.inputs[0],coords.outputs[0])
    top=mathnode('MULTIPLY_ADD',tex.outputs[0],25.5)
    top.node.inputs[2].default_value=-2.24
    wet=mathnode('MULTIPLY',mathnode('GREATER_THAN',z,top),shot['wet'])
    for bs in list(tree.nodes):
        if bs.type!='BSDF_PRINCIPLED':continue
        for name,factor in [('Base Color',.27),('Roughness',.76)]:
            sock=bs.inputs[name]
            src=sock.links[0].from_socket if sock.is_linked else sock.default_value
            weight=mathnode('SUBTRACT',1,mathnode('MULTIPLY',wet,factor))
            if name=='Roughness':feed(sock,mathnode('MULTIPLY',src,weight))
            else:
                mul=node('ShaderNodeVectorMath');mul.operation='SCALE'
                feed(mul.inputs[0],src if sock.is_linked else tuple(src)[:3]);feed(mul.inputs[3],weight)
                feed(sock,mul.outputs[0])
    if clip:
        out=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL' and n.is_active_output)
        src=out.inputs['Surface'].links[0].from_socket
        mix=node('ShaderNodeMixShader');feed(mix.inputs[0],mathnode('GREATER_THAN',x,shot['cut']))
        feed(mix.inputs[1],src);feed(mix.inputs[2],node('ShaderNodeBsdfTransparent').outputs[0])
        feed(out.inputs['Surface'],mix.outputs[0])
grey=bpy.data.materials.new('Inspection grey')
grey.diffuse_color=(.51,.50,.47,1)
variants={}
for obj in list(s.objects):
    if obj.type!='MESH' or obj==volume:continue
    for slot in obj.material_slots:
        mat=grey if shot['material']=='grey' else slot.material
        if not mat:continue
        clip=shot['section'] and obj.get('layer')!='environment'
        key=(mat.name,clip)
        if key not in variants:
            variants[key]=mat.copy()
            weather_material(variants[key],clip)
        slot.link='OBJECT'
        slot.material=variants[key]
if shot['rain']>0:
    rng=random.Random(71)
    curve=bpy.data.curves.new('Rain streaks','CURVE');curve.dimensions='3D';curve.bevel_depth=.004
    edges=json.loads((ROOT/'data/rendering/drips.json').read_text())
    for i in range(6200):
        x,top,z=rng.choice(edges) if i<800 else (rng.uniform(-39,39),23,rng.uniform(-65,29))
        floor=height[int((z+66)*4)*320+int((x+40)*4)]*.1-1.97
        if top<=floor:continue
        h=rng.uniform(floor,top)
        line=curve.splines.new('POLY');line.points.add(1)
        line.points[0].co=(x,-z,h,1);line.points[1].co=(x,-z,max(floor,h-.13),1)
    streak=linked('Weather rain and eave drips',curve)
    water=bpy.data.materials.new('Water drops');water.use_nodes=True
    bs=next(n for n in water.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    bs.inputs['Transmission Weight'].default_value=.95;bs.inputs['IOR'].default_value=1.333
    curve.materials.append(water)
args.output.parent.mkdir(exist_ok=True,parents=True)
s.render.filepath=str(args.output.with_suffix('.png').resolve())
bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()),compress=True)
if args.render:bpy.ops.render.render(write_still=True)
