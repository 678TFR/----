"""Bake sky visibility and a one-bounce visibility estimate at metre-spaced probes."""
import bpy, math, sys
from mathutils import Vector
from pathlib import Path

root=Path(__file__).resolve().parents[1]
standalone='--standalone' in sys.argv
bpy.ops.wm.open_mainfile(filepath=str(root/'blender/ancestral_hall'/('Longchuan-v0.11.blend' if standalone else 'Longchuan-v0.7-pbr.blend')))
if standalone:
    for obj in list(bpy.context.scene.objects):
        if obj.get('space')=='ENV':
            bpy.data.objects.remove(obj,do_unlink=True)
scene=bpy.context.scene
deps=bpy.context.evaluated_depsgraph_get()
n=24
dirs=[]
for i in range(n):
    z=(i+.5)/n
    phi=i*math.pi*(3-math.sqrt(5))
    r=math.sqrt(1-z*z)
    dirs.append(Vector((r*math.cos(phi),r*math.sin(phi),z)))
result=bytearray()
for k in range(61):
    for j in range(13):
        for i in range(35):
            origin=Vector((-15+i,57-k,-.25+j))
            opened=0
            bounced=0
            for idx,d in enumerate(dirs):
                hit,loc,normal,obj_index,obj,matrix=scene.ray_cast(deps,origin,d,distance=100)
                if not hit:
                    opened+=1
                    continue
                # Sky-lit surfaces return a small fraction of incident sky radiance.
                if idx%3==0 and (loc-origin).length<15:
                    if normal.dot(d)>0:normal.negate()
                    secondary=dirs[(idx*7+i+j)%n]
                    if normal.dot(secondary)>.04 and not scene.ray_cast(deps,loc+normal*.025,secondary,distance=100)[0]:
                        bounced+=1
            result.extend((round(255*opened/n),round(255*bounced/(n//3))))
folder=root/'data/rendering'/('standalone' if standalone else '')
folder.mkdir(exist_ok=True)
(folder/'sky-probes.bin').write_bytes(result)
print('Sky/bounce probes',len(result)//2)
