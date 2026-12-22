import bpy,sys
from mathutils import Vector as V
from pathlib import Path
root=Path(__file__).resolve().parent
out=root.parent/'reports/interior'
out.mkdir(exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(root/'ancestral_hall/Longchuan.blend'))
s=bpy.context.scene
s.render.engine='BLENDER_WORKBENCH'
s.display.render_aa='FXAA'
sh=s.display.shading
sh.light='STUDIO';sh.color_type='MATERIAL';sh.show_cavity=True;sh.cavity_type='BOTH';sh.show_shadows=True
sh.curvature_ridge_factor=1.2;sh.curvature_valley_factor=1.6
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
cam=bpy.data.objects.new('Survey',bpy.data.cameras.new('Survey'));s.collection.objects.link(cam);s.camera=cam
cam.data.clip_start=.02
args=[]
def shot(name,eye,at,lens=32,scale=0):
    if args and not any(name.startswith(a) for a in args):return
    cam.location=eye;cam.rotation_euler=(V(at)-V(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO' if scale else 'PERSP'
    cam.data.lens=lens
    if scale:cam.data.ortho_scale=scale
    s.render.resolution_x,s.render.resolution_y=(640,640) if scale else (1200,800)
    s.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
sh.color_type='SINGLE';sh.single_color=(.71,.69,.65)
shot('01-gate',(0,6.65,2.54),(0,0,3.12),16)
shot('02-court',(0,8.85,2.6),(0,22,4.32),19)
shot('03-hall',(0,23.25,3.2),(0,37,4.43),18)
shot('04-court',(0,39.2,3.24),(0,45,4.21),14)
shot('05-rear',(0,45,3.5),(0,52,3.55),16)
shot('06-lotus',(7.28,25.4,2.48),(8.68,25.12,2.41),35)
shot('07-frame',(-1,25,3.36),(1,31,7.81),19)
shot('08-doors',(2.21,31.2,3.18),(8.68,26.4,4.11),24)
shot('09-base',(2.34,25.9,2.26),(3.4,27,1.82),34)
shot('10-altar',(4.12,33.55,2.83),(5.6,35.8,2.17),26)
shot('11-gallery',(8.01,8.88,2.67),(8.5,18,3.19),19)
shot('12-return',(0,23.6,3.19),(0,7,3.9),23)
shot('13-east',(13.92,32,3.2),(10,29.82,3.5),18)
shot('14-west',(-13.92,32,3.2),(-10,29.82,3.5),18)
shot('15-deer',(4.3,37.02,2.58),(4.62,38.52,2.5),36)
