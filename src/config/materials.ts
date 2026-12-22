import type { MeshStandardMaterialParameters } from 'three'
export type MaterialKey='plaster'|'wood'|'woodLight'|'roof'|'ridge'|'stone'|'paving'|'carving'|'ground'|'water'|'plant'|'glass'|'neighbor'
export const materials:Record<MaterialKey,MeshStandardMaterialParameters>={
  plaster:{color:'#ede9df',roughness:.96},wood:{color:'#b7b0a2',roughness:.91},woodLight:{color:'#cbc4b6',roughness:.87},
  roof:{color:'#b0afa7',roughness:.97},ridge:{color:'#a5a49b',roughness:.89},stone:{color:'#d0ccc1',roughness:.96},
  paving:{color:'#d5d0c4',roughness:.97},carving:{color:'#a7a094',roughness:.92},ground:{color:'#dcd8cc',roughness:1},
  water:{color:'#afbcb4',roughness:.62,metalness:.03},plant:{color:'#a8b0a0',roughness:1},glass:{color:'#d3d2c7',roughness:.75},neighbor:{color:'#d9d4c8',roughness:.98}
}
