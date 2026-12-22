"""Render the six inspection views from the material-only master, using neutral daylight."""
import bpy, sys
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
source=ROOT/'blender/ancestral_hall/Longchuan-v0.7-pbr.blend'
bpy.ops.wm.open_mainfile(filepath=str(source))
s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=12;s.cycles.use_denoising=True
s.render.resolution_x=1100;s.render.resolution_y=720;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.film_transparent=False
cam=bpy.data.objects.new('Material review',bpy.data.cameras.new('Material review'));s.collection.objects.link(cam);s.camera=cam
cam.data.clip_start=.04;cam.data.clip_end=3400

def xyz(v):return (v[0],-v[2],v[1])
views=[
    ('wall',(-12.2,4.4,1.3),(-10.85,4.8,-3),43),
    ('roof',(8.9,10.99,4.3),(3.5,8.66,-.95),43),
    ('carving',(7.28,2.48,-25.4),(8.68,2.41,-25.12),37),
    ('lion',(1.6,2.3,-3.4),(3.2,1.85,-1.68),43),
    ('paving',(6,1.2,7.8),(4,.02,9),38),
    ('timber',(1.2,3.7,-24.9),(0,6.15,-22.5),32),
    ('overview',(45,38,45),(0,2,-24),40),
]
fill=bpy.data.lights.new('Neutral inspection fill','AREA');fill.color=(1,.99,.97);fill.shape='DISK';fill.size=1.8
fill_obj=bpy.data.objects.new('Neutral inspection fill',fill);s.collection.objects.link(fill_obj)
only=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for name,eye,target,lens in views:
    if only and name not in only:continue
    cam.location=xyz(eye);cam.rotation_euler=(Vector(xyz(target))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=lens
    # Controlled neutral fill for roofed spaces and the narrow side alley.
    distance=(Vector(xyz(target))-cam.location).length
    fill_obj.location=cam.location+Vector((-.4,.3,.55));fill_obj.rotation_euler=cam.rotation_euler
    fill.energy=distance*distance*12 if name in ('carving','lion','timber','wall') else distance*distance*4 if name=='roof' else 0
    s.render.filepath=str(ROOT/'reports/materials'/('blender-'+name+'.png'))
    print('RENDER',name,flush=True)
    bpy.ops.render.render(write_still=True)


