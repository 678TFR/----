import bpy,sys
from mathutils import Vector as V
from pathlib import Path
root=Path(__file__).resolve().parent
out=root.parent/'reports/refined-views'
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
args=sys.argv[sys.argv.index('--')+1:]
def shot(name,eye,at,lens=32,scale=0):
    if args and not any(name.startswith(a) for a in args):return
    cam.location=eye;cam.rotation_euler=(V(at)-V(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO' if scale else 'PERSP'
    cam.data.lens=lens
    if scale:cam.data.ortho_scale=scale
    s.render.resolution_x,s.render.resolution_y=(640,640) if scale else (1200,800)
    s.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
shot('01-overview',(42,-36,47),(0,26,2),36)
shot('02-gate',(0,-20,4.3),(0,1,4.8),28)
shot('03-gate-inside',(0,1.5,2.5),(0,7,3.2),22)
shot('04-court',(0,8.6,2.55),(0,22,4.43),23)
shot('05-hall',(-1,23.3,3.23),(0,35,4.6),23)
shot('06-rear-court',(0,39.2,3.25),(0,45,4.6),17)
shot('07-rear-hall',(0,45,3.44),(0,51,3.63),22)
shot('08-frame',(1,26,3.4),(2,31,8.7),21)
shot('09-lotus',(6.47,24.55,2.41),(8.68,24.64,2.53),37)
shot('10-corridor',(7.7,10,2.54),(8.87,20,2.61),26)
shot('11-houses',(-24,-8,3.1),(-17,1,2.8),24)
shot('12-paving',(-1.2,-5.1,1.44),(1.6,-1.9,.17),31)
shot('13-tiles',(2,-1.8,9.55),(3.7,1.43,8.4),49)
shot('14-wall',(15,1,8.76),(10.85,4,7),26)
shot('15-tree',(.7,16,2.5),(3.8,19,2.4),31)
shot('16-openwork',(7.43,24.23,3.93),(8.68,24.23,3.93),31)
shot('17-annex',(20,32,2.8),(20,43,3.2),23)
shot('18-tenon',(2.3,20.6,4.96),(3.4,22.5,5.94),44)
for label,cat,loc,size in [
 ('lion-west','stone_lions',(-3.2,1.68,1.84),2.13),('lion-east','stone_lions',(3.2,1.68,1.84),2.13),
 ('wall','horse_head_walls',(10.85,4,4.1),10),('tree','vegetation',(3.8,19,2.65),3.9),
 ('roof','roof_tiles',(0,4,9),12.5),('door','wood_carvings',(8.68,24.24,3.2),3.83),
 ('base','stone_carvings',(3.4,27,1.67),1.28),('bracket','wood_carvings',(3.906,22.5,5.754),1.23)]:
    if args and not any(label.startswith(a) for a in args):continue
    for o in s.objects:
        if o==cam:continue
        o.hide_render=o.get('category')!=cat or (o.location-V(loc)).length>size*.49
        if label=='roof':o.hide_render=o.hide_render or o.location.z<7.9
        if label=='wall':o.hide_render=o.hide_render or o.get('space')!='M01'
        if label=='door':o.hide_render=o.hide_render or abs(o.location.y-loc[1])>.1
    for direction,v in [('front',(0,-1,.03)),('side',(1,0,.03)),('rear',(0,1,.03)),('45',(.83,-.83,.46))]:
        if label=='door':v=(-v[1]*-1,-v[0],v[2])
        shot(label+'-'+direction,V(loc)+V(v)*size*1.8,loc,scale=size)

