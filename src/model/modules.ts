import { architectureParts } from './architecture'
import { environmentParts } from './environment'
import { layers,type Layer } from '../config/scene'
import type { Part } from './types'

export const allParts=[...architectureParts,...environmentParts]
// The same independent layer modules drive the live scene and exported registry.
export const modelModules=Object.fromEntries(layers.map(({id})=>[id,allParts.filter(part=>part.layer===id)])) as Record<Layer,Part[]>
export const partById=new Map(allParts.map(part=>[part.id,part]))
