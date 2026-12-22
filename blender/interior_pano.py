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
s.render.engine='CYCLES'
s.cycles.samples=4
s.cycles.max_bounces=1
s.cycles.use_denoising=True
s.render.use_persistent_data=True
s.render.resolution_x=2048;s.render.resolution_y=1024
cam.data.type='PANO';cam.data.panorama_type='EQUIRECTANGULAR'
s.world=bpy.data.worlds.new('Day');s.world.color=(.86,.89,.92)
m=bpy.data.materials.new('Lime');m.use_nodes=True
bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
bs.inputs['Base Color'].default_value=(.72,.71,.69,1)
bs.inputs['Roughness'].default_value=.92
bs.inputs['Emission Color'].default_value=(.78,.76,.73,1)
ao=m.node_tree.nodes.new('ShaderNodeAmbientOcclusion')
ao.inputs['Distance'].default_value=2
ao.samples=4
scale=m.node_tree.nodes.new('ShaderNodeMath');scale.operation='MULTIPLY';scale.inputs[1].default_value=.29
m.node_tree.links.new(ao.outputs['AO'],scale.inputs[0]);m.node_tree.links.new(scale.outputs[0],bs.inputs['Emission Strength'])
s.view_layers[0].material_override=m
sun=bpy.data.lights.new('Sun','SUN');sun.energy=2.5;sun.angle=.15
lamp=bpy.data.objects.new('Sun',sun);s.collection.objects.link(lamp);lamp.rotation_euler=(.48,.31,.18)
for o in s.objects:
    if o.type=='MESH':o.modifiers.clear()
for name,pos in [('M03',(0,30.5,3.2)),('M01',(0,4,2.6)),('M05',(0,48.5,3.5)),('M02',(0,15,2.68)),('M04',(0,41.5,3.27)),('E02',(13,30.4,3.2)),('W02',(-13,30.4,3.2))]:
    cam.location=pos;cam.rotation_euler=(1.570796327,0,0)
    s.render.filepath=str(out/('pano-'+name+'.png'))
    bpy.ops.render.render(write_still=True)
