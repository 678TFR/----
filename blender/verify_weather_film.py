"""Read-only checks of the saved Cycles shot and original building meshes."""
import sys,json,math
from pathlib import Path
import bpy
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'blender'))
from materials import digest
s=bpy.context.scene
shot=json.loads((root/'reports/rendering/shot.json').read_text())
assert s.render.engine=='CYCLES' and s.cycles.samples==128
assert len([o for o in s.objects if o.name.startswith('Atmosphere · local air')])==1
assert s.camera.data.dof.use_dof and abs(s.camera.data.dof.focus_distance-shot['focus'])<1e-4
assert abs(2*math.atan(s.camera.data.sensor_height/(2*s.camera.data.lens))-math.radians(shot['camera']['fov']))<.001
# Exclude only the added, bounded scattering medium from the in-memory digest.
bpy.data.objects.remove(s.objects['Atmosphere · local air'],do_unlink=True)
actual=digest()
expected=json.loads((root/'reports/materials/geometry-invariance.json').read_text())['baseline']
assert actual['sha256']==expected['sha256']
images=[i for i in bpy.data.images if i.type=='IMAGE' and i.users and i.name!='Render Result']
assert images and all(i.packed_file for i in images),[i.name for i in images if not i.packed_file]
report={'geometrySHA256':actual['sha256'],'buildingMeshes':actual['objects'],'packedImages':len(images),'samples':s.cycles.samples,'cameraFocus':s.camera.data.dof.focus_distance,'width':s.render.resolution_x,'height':s.render.resolution_y}
(root/'reports/rendering/cycles-check.json').write_text(json.dumps(report,indent=2))
print(report)
