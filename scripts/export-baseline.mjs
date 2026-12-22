import { build } from 'esbuild'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { unlink } from 'node:fs/promises'
const generated=resolve('scripts/.export-model.generated.mjs')
try {
  await build({entryPoints:['scripts/export-model.ts'],bundle:true,platform:'node',format:'esm',packages:'external',outfile:generated})
  await import(pathToFileURL(generated).href)
} finally {await unlink(generated).catch(()=>{})}
