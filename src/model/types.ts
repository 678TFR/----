import type { Vec3,Layer } from '../config/scene'
import type { MaterialKey } from '../config/materials'
export type Shape='box'|'cylinder'|'sphere'|'roof'|'beam'|'cone'|'arch'
export interface Part { id:string; space:string; layer:Layer; shape:Shape; position:Vec3; size:Vec3; rotation?:Vec3; material:MaterialKey; meta?:Record<string,number|string|boolean>; from?:Vec3; to?:Vec3; collision?:boolean }
