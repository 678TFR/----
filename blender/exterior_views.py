import bpy,sys
from mathutils import Vector as V
from pathlib import Path
root=Path(__file__).resolve().parent
out=root.parent/'reports/exterior'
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
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
def shot(name,eye,at,lens=32,scale=0):
    if args and not any(name.startswith(a) for a in args):return
    cam.location=eye;cam.rotation_euler=(V(at)-V(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO' if scale else 'PERSP'
    cam.data.lens=lens
    if scale:cam.data.ortho_scale=scale
    s.render.resolution_x,s.render.resolution_y=(1200,1200) if scale else (1800,1200)
    s.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
sh.color_type='VERTEX'
s.world=bpy.data.worlds.new('Day')
s.world.color=(.72,.76,.78)
sh.background_type='WORLD'
s.display.render_aa='8'
sh.curvature_ridge_factor=.65
sh.curvature_valley_factor=1.1
def show(category=None):
    for o in s.objects:
        if o==cam:continue
        o.hide_render=(o.get('category')!=category if category else o.get('space')=='ENV')
show()
shot('01-front',(0,-30,3.81),(0,2,5.16),43)
shot('02-side',(-57,21,15),(0,27,4.2),28)
shot('03-back',(9,88,10),(0,49,5.6),41)
shot('04-aerial',(52,4,81),(1,27,4),35)
shot('05-entry',(1.88,-9,2.34),(0,0,3.51),31)
shot('08-eaves',(8.9,-4.3,10.99),(3.5,.95,8.66),42)
shot('09-wall',(14.8,-1.8,8.47),(10.85,2,6.53),39)
show('stone_lions')
for i,label in [(1,'06-east'),(-1,'07-west')]:
    X=3.2*i
    shot(label,(X-i*1.62,-1.4,2.26),(X,1.59,1.854),34)
show()
sh.color_type='SINGLE'
sh.single_color=(.63,.63,.63)
shot('10-clay',(0,-30,3.81),(0,2,5.16),43)
