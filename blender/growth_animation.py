import bpy, math, os
from mathutils import Vector
from pathlib import Path
from collections import Counter

root=Path.cwd()
out=root/'reports/growth'
scene=bpy.context.scene
objects=[o for o in scene.objects if o.type=='MESH' and o.get('category') not in ('environment','vegetation') and o.get('space')!='ENV']
for o in list(scene.objects):
    if o not in objects:
        bpy.data.objects.remove(o,do_unlink=True)

fps=24
scene.render.fps=fps
scene.frame_start=1
scene.frame_end=360
stages={
    'stone':(7,43),'walls':(39,96),'timber':(75,149),'doors':(126,181),
    'carvings':(155,214),'roof':(195,265),'furniture':(240,285)
}
counts=Counter()
for o in objects:
    layer=o.get('layer','timber')
    stage=layer if layer in stages else 'timber'
    if o.get('category')=='stone_lions':
        stage='furniture'
    counts[stage]+=1
    begin,end=stages[stage]
    position=o.location.copy()
    scale=o.scale.copy()
    # South-to-north assembly, with independent constructible elements.
    delay=max(0,min(1,position.y/55))*(end-begin-22)
    start=round(begin+delay)
    finish=min(end,start+22)
    bottom=min((o.matrix_world@Vector(c)).z for c in o.bound_box)
    factor=.025
    start_scale=Vector((scale.x,scale.y,scale.z*factor))
    start_pos=position.copy()
    start_pos.z=bottom+(position.z-bottom)*factor
    if stage in ('roof','carvings','furniture'):
        start_scale=scale*.05
        start_pos=position+Vector((0,0,1.5 if stage=='roof' else .4))
    elif stage=='stone':
        start_scale=Vector((scale.x*.65,scale.y*.65,scale.z*factor))
    o.hide_render=True
    o.keyframe_insert(data_path='hide_render',frame=1)
    o.keyframe_insert(data_path='hide_render',frame=start-1)
    o.hide_render=False
    o.keyframe_insert(data_path='hide_render',frame=start)
    o.scale=start_scale
    o.location=start_pos
    o.keyframe_insert(data_path='scale',frame=start)
    o.keyframe_insert(data_path='location',frame=start)
    o.scale=scale
    o.location=position
    o.keyframe_insert(data_path='scale',frame=finish)
    o.keyframe_insert(data_path='location',frame=finish)

bpy.ops.mesh.primitive_plane_add(size=200,location=(0,25,-.12))
floor=bpy.context.object
floor.name='Neutral studio floor'
mat=bpy.data.materials.new('Warm studio backdrop')
mat.diffuse_color=(.57,.55,.50,1)
floor.data.materials.append(mat)

bpy.ops.object.camera_add()
camera=bpy.context.object
scene.camera=camera
camera.data.type='ORTHO'
camera.data.ortho_scale=81
target=Vector((0,25.5,2.3))
for frame,location,ortho in [(1,(61,-39,49),84),(85,(54,-44,46),81),(170,(48,-49,45),79),(265,(37,-57,43),76),(360,(28,-61,38),73)]:
    camera.location=location
    camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.ortho_scale=ortho
    camera.keyframe_insert(data_path='location',frame=frame)
    camera.keyframe_insert(data_path='rotation_euler',frame=frame)
    camera.data.keyframe_insert(data_path='ortho_scale',frame=frame)

scene.render.engine='BLENDER_WORKBENCH'
sh=scene.display.shading
sh.light='STUDIO'
sh.studiolight_rotate_z=.6
sh.color_type='MATERIAL'
sh.show_shadows=True
sh.show_cavity=True
sh.cavity_type='BOTH'
sh.curvature_ridge_factor=1.15
sh.curvature_valley_factor=1.0
sh.show_specular_highlight=True
sh.background_type='WORLD'
scene.world.color=(.36,.36,.36)
scene.display.render_aa='8'
scene.render.resolution_x=1280
scene.render.resolution_y=720
scene.render.resolution_percentage=100
scene.render.film_transparent=False
scene.frame_set(360)
scene.render.image_settings.file_format='PNG'
scene.render.filepath=str(out/'final-preview.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Longchuan-growth.blend'))
bpy.ops.render.render(write_still=True)
print('STAGES',dict(counts),'TOTAL',len(objects),flush=True)
