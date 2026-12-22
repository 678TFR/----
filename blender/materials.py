"""Material-only V0.7 study using the unmodified V0.6 scene and local CC0 maps."""
import bpy, hashlib, json, re, sys
from pathlib import Path
from collections import Counter
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT/'blender/ancestral_hall/Longchuan-v0.6.blend'
OUTPUT = ROOT/'blender/ancestral_hall/Longchuan-v0.7-pbr.blend'
TEXTURES = ROOT/'assets/materials/pbr'
PROFILES = json.loads((ROOT/'data/architecture/pbr-settings.json').read_text(encoding='utf-8-sig'))
SOURCES = json.loads((ROOT/'data/architecture/pbr-textures.json').read_text(encoding='utf-8-sig'))
REPORTS = ROOT/'reports/materials'


def digest():
    h=hashlib.sha256(); counts=Counter(); vertices=faces=0
    for obj in sorted((o for o in bpy.context.scene.objects if o.type=='MESH'),key=lambda o:o.name):
        h.update(obj.name.encode()); h.update(str(tuple(tuple(row) for row in obj.matrix_world)).encode())
        h.update(str(tuple(obj.get(k) for k in ('partId','space','layer','category','lod'))).encode())
        m=obj.data; counts[obj.get('category','unknown')]+=1
        vertices+=len(m.vertices);faces+=len(m.polygons)
        for collection,prop,dim,dtype in [(m.vertices,'co',3,np.float32),(m.loops,'vertex_index',1,np.int32),(m.polygons,'loop_start',1,np.int32),(m.polygons,'loop_total',1,np.int32)]:
            arr=np.empty(len(collection)*dim,dtype); collection.foreach_get(prop,arr);h.update(arr.tobytes())
    return {'sha256':h.hexdigest(),'objects':sum(counts.values()),'vertices':vertices,'polygons':faces,'categories':dict(counts)}


def profile_for(o, name):
    if o.name.startswith('M01.paint.'):return None
    if o.get('category')=='stone_lions':return 'lion'
    if name=='Exterior_env_slate':return 'paving'
    if name=='Exterior_env_terrain':return 'soil'
    if name=='Exterior_env_fabric':
        if re.match(r'ENV\.(home|district|boundary|joinery|crossing)',o.name):return 'fabric'
        if re.match(r'ENV\.(lanes|terraces|garden)',o.name):return 'soil'
        if o.name.startswith('ENV.plank'):return 'wood'
        return None
    for tests,profile in [('plaster','plaster'),('roof|ridge','tile'),('woodLight','woodLight'),('carving','carving'),('wood','wood'),('paving','paving'),('stone','stone')]:
        if re.search(tests,name):return profile
    return None


def srgb(hex_value):
    rgb=[int(hex_value[i:i+2],16)/255 for i in (1,3,5)]
    return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb)


def texture_map(name, filename, color):
    path=TEXTURES/name/filename
    image=bpy.data.images.get(str(path.relative_to(ROOT)))
    if image is None:
        image=bpy.data.images.load(str(path));image.name=str(path.relative_to(ROOT));image.colorspace_settings.name='sRGB' if color else 'Non-Color'
        image.pack()
    return image


def material_for(profile, attribute, axis, preserve, quality):
    p=PROFILES[profile];name=p['texture'];mean=SOURCES[name]['mean']
    mat=bpy.data.materials.new('PBR_'+profile+'_'+attribute+'_'+str(axis)+'_'+quality)
    mat.use_nodes=True;mat.diffuse_color=(*srgb(p['color']),1);mat.roughness=p['roughness']
    nodes=mat.node_tree.nodes;links=mat.node_tree.links
    nodes.clear()
    def node(kind,label,x=0,y=0):
        n=nodes.new(kind);n.label=label;n.location=(x,y);return n
    def feed(socket,value):
        if isinstance(value,bpy.types.NodeSocket):links.new(value,socket)
        else:socket.default_value=value
    def scalar(op,a,b=0,label=''):
        n=node('ShaderNodeMath',label or op);n.operation=op;feed(n.inputs[0],a);feed(n.inputs[1],b);return n.outputs[0]
    def vec(op,a,b=None,label=''):
        n=node('ShaderNodeVectorMath',label or op);n.operation=op;feed(n.inputs[0],a)
        if b is not None:feed(n.inputs[3] if op=='SCALE' else n.inputs[1],b)
        return n.outputs[0]
    def split(a):
        n=node('ShaderNodeSeparateXYZ','Separate axes');feed(n.inputs[0],a);return tuple(n.outputs)
    def combine(a,b,c):
        n=node('ShaderNodeCombineXYZ','Combine axes')
        for i,v in enumerate((a,b,c)):feed(n.inputs[i],v)
        return n.outputs[0]
    def mix(a,b,f,label):
        n=node('ShaderNodeMixRGB',label);n.blend_type='MIX';feed(n.inputs[0],f);feed(n.inputs[1],a);feed(n.inputs[2],b);return n.outputs[0]
    def bw(value):
        n=node('ShaderNodeRGBToBW','Pigment luminance');feed(n.inputs[0],value);return n.outputs[0]
    def color_texture(filename,coord,label,color=False,box=True,asset=None):
        n=node('ShaderNodeTexImage',label,-650,0);n.image=texture_map(asset or name,filename,color);n.extension='REPEAT';n.projection='BOX' if box else 'FLAT';n.projection_blend=.25;feed(n.inputs['Vector'],coord);return n.outputs['Color']
    texcoord=node('ShaderNodeTexCoord','Local metres',-1000,200).outputs['Object']
    # Local x/y/z are Blender axes; choose the long timber direction as projected vertical.
    perm=((0,1,2),(2,1,0),(0,2,1))[axis]
    xyz=split(texcoord);coord=combine(*(xyz[i] for i in perm))
    uniform=1/p['meters'];coord=vec('MULTIPLY',coord,(uniform,uniform,uniform*(.55 if name=='wood' else 1)),label='Texture metres')
    basefile=SOURCES[name]['basecolor'] if quality=='near' else 'far/color.jpg'
    normalfile=SOURCES[name]['normal'] if quality=='near' else 'far/normal.jpg'
    vertex=None;layers=[]
    if attribute:
        pigment=node('ShaderNodeVertexColor','Original vertex pigment',-1000,-180);pigment.layer_name=attribute
        vertex=pigment.outputs['Color']
    if profile=='fabric' and vertex is not None:
        value=bw(vertex);r,g,b=split(vertex)
        wood=scalar('MULTIPLY',scalar('LESS_THAN',value,.23),scalar('GREATER_THAN',r,scalar('MULTIPLY',b,1.45)))
        tile=scalar('MULTIPLY',scalar('LESS_THAN',value,.22),scalar('SUBTRACT',1,wood))
        brick=scalar('MULTIPLY',scalar('LESS_THAN',value,.55),scalar('SUBTRACT',1,scalar('MAXIMUM',wood,tile)))
        layers=[('tile',tile,.9),('wood',wood,2.),('brick',brick,1.)]
    def layered(texture,filename,v,label,color=False,box=True):
        for asset,mask,scale in layers:
            other=color_texture(filename,vec('SCALE',v,scale),asset+' '+label,color,box,asset)
            if color:other=vec('MULTIPLY',other,tuple(1/max(.008,m) for m in SOURCES[asset]['mean']))
            texture=mix(texture,other,mask,'Material by original surface pigment')
        return texture
    base_tex=color_texture(basefile,coord,'Base Color · sRGB',True)
    relative=vec('MULTIPLY',base_tex,tuple(1/max(.008,m) for m in mean),'Neutralize source lighting')
    relative=layered(relative,'far/color.jpg',coord,'Base Color',True)
    neutral=bw(relative);relative=mix(neutral,relative,.24,'Keep subtle hue variance')
    relative=vec('MAXIMUM',relative,(.35,.35,.35));relative=vec('MINIMUM',relative,(1.75,1.75,1.75))
    variation=mix((1,1,1,1),relative,p['colorDetail'],'Reference color modulation')
    if vertex is not None:
        if preserve:base=vertex
        else:
            ratio=scalar('DIVIDE',bw(vertex),p['reference']);ratio=scalar('MINIMUM',scalar('MAXIMUM',ratio,.53),1.45)
            base=vec('SCALE',srgb(p['color']),ratio,'Existing component variation')
    else:base=srgb(p['color'])
    color=vec('MULTIPLY',base,variation,'Calibrated base color')
    if quality=='near':
        ao=bw(color_texture(SOURCES[name]['ao'],coord,'Ambient Occlusion · linear'))
        rough=bw(color_texture(SOURCES[name]['roughness'],coord,'Roughness · linear'))
        height=bw(color_texture(SOURCES[name]['height'],coord,'Height · linear'))
    else:
        packed=color_texture('far/surface.png',coord,'AO / Roughness / Height · linear')
        packed=layered(packed,'far/surface.png',coord,'Surface data')
        ao,rough,height=split(packed)
    occlusion=scalar('ADD',scalar('MULTIPLY',scalar('SUBTRACT',ao,1),p['ao']*.55),1)
    color=vec('SCALE',color,occlusion,'Subtle crevice AO')
    if profile=='paving':
        noise=node('ShaderNodeTexNoise','Local damp patches');feed(noise.inputs['Vector'],texcoord);feed(noise.inputs['Scale'],1.6);feed(noise.inputs['Detail'],2.)
        damp=scalar('MINIMUM',scalar('MAXIMUM',scalar('MULTIPLY',scalar('SUBTRACT',noise.outputs['Fac'],.45),3.2),0),1)
        color=vec('SCALE',color,scalar('SUBTRACT',1,scalar('MULTIPLY',damp,.14)))
        rough=scalar('SUBTRACT',rough,scalar('MULTIPLY',damp,.18))
    roughness=scalar('ADD',p['roughness'],scalar('MULTIPLY',scalar('SUBTRACT',rough,.7),.55))
    roughness=scalar('MINIMUM',scalar('MAXIMUM',roughness,.48),.99)
    # Triplanar normal slopes in object coordinates, transformed back to world space.
    normal=node('ShaderNodeNewGeometry','Geometry normal').outputs['Normal']
    transform=node('ShaderNodeVectorTransform','World to object normal');transform.vector_type='NORMAL';transform.convert_from='WORLD';transform.convert_to='OBJECT';feed(transform.inputs[0],normal)
    xyz=split(transform.outputs[0]);nperm=[xyz[i] for i in perm]
    weights=[scalar('POWER',scalar('ABSOLUTE',x),5) for x in nperm]
    total=scalar('ADD',scalar('ADD',weights[0],weights[1]),weights[2]);weights=[scalar('DIVIDE',x,scalar('MAXIMUM',total,.00001)) for x in weights]
    coords=split(coord);slopes=[]
    for i,(u,v) in enumerate(((1,2),(0,2),(0,1))):
        uv=combine(coords[u],coords[v],0)
        normal_color=color_texture(normalfile,uv,'Normal GL · axis '+str(i),box=False)
        normal_color=layered(normal_color,'far/normal.jpg',uv,'Normal GL',box=False)
        rgb=split(normal_color)
        slope=[0,0,0]
        slope[u]=scalar('SUBTRACT',scalar('MULTIPLY',rgb[0],2),1);slope[v]=scalar('SUBTRACT',scalar('MULTIPLY',rgb[1],2),1)
        slopes.append(vec('SCALE',combine(*slope),weights[i]))
    local_slope=split(vec('ADD',vec('ADD',slopes[0],slopes[1]),slopes[2]))
    local_slope=combine(*(local_slope[perm.index(i)] for i in range(3)))
    tr=node('ShaderNodeVectorTransform','Object to world relief');tr.vector_type='VECTOR';tr.convert_from='OBJECT';tr.convert_to='WORLD';feed(tr.inputs[0],local_slope)
    micro=vec('NORMALIZE',vec('ADD',normal,vec('SCALE',tr.outputs[0],p['normal'])))
    bump=node('ShaderNodeBump','Micro-height only',700,-180);feed(bump.inputs['Height'],height);feed(bump.inputs['Distance'],p['height']);feed(bump.inputs['Strength'],1.);feed(bump.inputs['Normal'],micro)
    bs=node('ShaderNodeBsdfPrincipled','Dielectric PBR',950,100);feed(bs.inputs['Base Color'],color);feed(bs.inputs['Roughness'],roughness);feed(bs.inputs['Metallic'],0.);feed(bs.inputs['Normal'],bump.outputs['Normal'])
    out=node('ShaderNodeOutputMaterial','Surface',1300,100);feed(out.inputs['Surface'],bs.outputs['BSDF'])
    # Arrange upstream nodes by dependency depth so the graph remains editable.
    levels={}
    def level(n):
        if n.name not in levels:levels[n.name]=1+max([level(l.from_node) for socket in n.inputs for l in socket.links] or [-1])
        return levels[n.name]
    rows=Counter()
    for n in nodes:
        col=level(n);n.location=(col*220,-rows[col]*200);rows[col]+=1
    mat['source_texture']='https://polyhaven.com/a/'+json.loads((ROOT/'references/materials/pbr-sources.json').read_text())[name]['asset']
    mat['geometry_displacement']=False
    return mat


def setup_review(scene):
    scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=True
    world=bpy.data.worlds.new('Neutral daylight');world.use_nodes=True
    bg=world.node_tree.nodes.new('ShaderNodeBackground');bg.inputs[0].default_value=(.64,.71,.79,1);bg.inputs[1].default_value=.85
    output=world.node_tree.nodes.new('ShaderNodeOutputWorld');world.node_tree.links.new(bg.outputs[0],output.inputs[0])
    scene.world=world
    light=bpy.data.lights.new('Material daylight','SUN');light.energy=2.2;light.angle=.09;light.color=(1,.985,.96)
    sun=bpy.data.objects.new('Material daylight',light);scene.collection.objects.link(sun);sun.rotation_euler=Vector((34,29,-54)).to_track_quat('-Z','Y').to_euler()
    scene.view_settings.view_transform='AgX';scene.view_settings.look='None';scene.view_settings.exposure=0;scene.view_settings.gamma=1
    scene.render.resolution_x=1200;scene.render.resolution_y=800;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    camera=bpy.data.objects.new('Neutral material overview',bpy.data.cameras.new('Neutral material overview'))
    scene.collection.objects.link(camera);camera.location=(45,-45,38)
    camera.rotation_euler=(Vector((0,24,2))-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.lens=45;camera.data.clip_end=3400;scene.camera=camera


if __name__=='__main__':
    bpy.ops.wm.open_mainfile(filepath=str(BASE));bpy.context.preferences.filepaths.save_version=0
    scene=bpy.context.scene;before=digest();materials={};counts=Counter()
    if '--verify' in sys.argv:
        bpy.ops.wm.open_mainfile(filepath=str(OUTPUT));after=digest();assert before==after
        used=[m for m in bpy.data.materials if m.name.startswith('PBR_') and m.users]
        images=[i for i in bpy.data.images if i.name.startswith('assets')]
        assert used and images and all(i.packed_file for i in images)
        print('REOPEN VERIFIED',after,len(used),'PBR variants',len(images),'packed images',flush=True)
        sys.exit(0)
    for o in scene.objects:
        if o.type!='MESH' or not o.data.materials:continue
        original=o.data.materials[0];profile=profile_for(o,original.name)
        if not profile:continue
        name=PROFILES[profile]['texture'];env=o.get('category')=='environment'
        quality='far' if env and not re.match(r'ENV\.(court|bank|arch)\.',o.name) else 'near'
        attr=o.data.color_attributes.active_color
        attribute=attr.name if attr else ''
        preserve=env and profile!='paving'
        dims=o.dimensions;axis=0
        if name=='wood':
            if dims.x>max(dims.y,dims.z):axis=1
            elif dims.y>max(dims.x,dims.z):axis=2
        key=(profile,attribute,axis,preserve,quality)
        if key not in materials:materials[key]=material_for(*key)
        o.data.materials[0]=materials[key];counts[profile]+=1
    setup_review(scene)
    after=digest();assert before==after,(before,after)
    REPORTS.mkdir(exist_ok=True)
    (REPORTS/'geometry-invariance.json').write_text(json.dumps({'baseline':before,'materialStudy':after,'assigned':dict(counts),'materialVariants':len(materials)},indent=2),encoding='utf8')
    print('MESH INVARIANCE',before,'PBR',dict(counts),len(materials),flush=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT),compress=True)
    print('SAVED',OUTPUT,flush=True)





