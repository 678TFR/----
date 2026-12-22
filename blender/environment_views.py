"""Neutral geometry review for the five environmental sight lines."""
import bpy
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root/'ancestral_hall/Longchuan-v0.6.blend'))
s=bpy.context.scene
s.render.engine='BLENDER_WORKBENCH'
s.display.render_aa='FXAA'
sh=s.display.shading
sh.light='STUDIO';sh.color_type='SINGLE';sh.single_color=(.73,.73,.73)
sh.show_cavity=True;sh.cavity_type='BOTH';sh.show_shadows=True
s.render.resolution_percentage=100
s.render.resolution_x=1280;s.render.resolution_y=720
s.render.image_settings.file_format='PNG'
cam=bpy.data.objects.new('Site review',bpy.data.cameras.new('Site review'))
s.collection.objects.link(cam);s.camera=cam
cam.data.clip_start=.08;cam.data.clip_end=3400
for name,eye,target,lens in [
    ('street',(20,-15,2.55),(-6,-6,2.85),27),
    ('bridge',(7,-13.5,1.21),(21.44,-12.42,.71),32),
    ('roof',(-7,6,12.65),(7,-19,3),24),
    ('sky',(0,15,1.65),(0,6,10.1),15),
    ('valley',(135,-110,145),(-56,24,0),28),
    ('paving',(6,-7.8,1.2),(4,-9,.02),27)]:
    cam.location=eye;cam.rotation_euler=(Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=lens
    s.render.filepath=str(root.parent/'reports/environment'/('clay-'+name+'.png'))
    bpy.ops.render.render(write_still=True)
