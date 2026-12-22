"""Sample the uppermost surface of the existing PBR master in Three.js X/Z."""
import bpy, json, sys
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
standalone='--standalone' in sys.argv
bpy.ops.wm.open_mainfile(filepath=str(root/'blender/ancestral_hall'/('Longchuan-v0.11.blend' if standalone else 'Longchuan-v0.7-pbr.blend')))
if standalone:
    for obj in list(bpy.context.scene.objects):
        if obj.get('space')=='ENV':
            bpy.data.objects.remove(obj,do_unlink=True)
scene=bpy.context.scene
deps=bpy.context.evaluated_depsgraph_get()
w,h=320,384
height=bytearray(w*h)
roof=set()
for j in range(h):
    for i in range(w):
        x,z=-40+(i+.5)*.25,-66+(j+.5)*.25
        hit,p,n,_,obj,_=scene.ray_cast(deps,Vector((x,-z,40)),Vector((0,0,-1)),distance=50)
        k=j*w+i
        height[k]=max(0,min(255,round((p.z+2)*10))) if hit else 0
        if hit and obj.get('layer')=='roof' and n.z>.25:
            roof.add(k)
folder=root/'data/rendering'/('standalone' if standalone else '')
folder.mkdir(exist_ok=True)
(folder/'exposure.bin').write_bytes(height)
edges=[]
for k in sorted(roof):
    if k%3:continue
    for step in (1,-1,w,-w):
        a=k+step
        if 0<=a<len(height) and height[k]-height[a]>25:
            edges.append([-40+(a%w+.5)*.25,height[k]/10-2,-66+(a//w+.5)*.25])
            break
(folder/'drips.json').write_text(json.dumps(edges))
print('height cells',len(height),'eave outlets',len(edges))
