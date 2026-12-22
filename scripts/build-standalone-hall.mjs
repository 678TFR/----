import fs from 'node:fs'
import path from 'node:path'
import {build} from 'esbuild'
import {MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier} from 'meshoptimizer'

const output = '宗祠独立交互平台'
const template = fs.readFileSync('standalone/hall.html', 'utf8')
const textures = {}
for (const name of fs.readdirSync('assets/materials/pbr')) {
  const folder = 'assets/materials/pbr/' + name + '/far'
  for (const file of fs.readdirSync(folder)) {
    const type = file.endsWith('.png') ? 'image/png' : 'image/jpeg'
    textures['../../' + folder + '/' + file] = 'data:' + type + ';base64,' + fs.readFileSync(folder + '/' + file).toString('base64')
  }
}
const result = await build({
  entryPoints: ['standalone/hall.ts'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  write: false,
  plugins: [{
    name: 'embed-local-textures',
    setup(builder) {
      builder.onLoad({filter: /[\\/]src[\\/]model[\\/]pbr\.ts$/}, args => {
        const source = fs.readFileSync(args.path, 'utf8')
        const contents = source.replace(/^const paths = .*$/m, 'const paths = ' + JSON.stringify(textures) + ' as Record<string,string>')
        if (contents === source) throw new Error('PBR texture imports did not match')
        return {contents, loader: 'ts', resolveDir: path.dirname(args.path)}
      })
      builder.onLoad({filter: /[\\/]src[\\/]model[\\/]atmosphere\.ts$/}, args => {
        const dataUrl = name => 'data:application/octet-stream;base64,' + fs.readFileSync('data/rendering/standalone/' + name).toString('base64')
        const contents = fs.readFileSync(args.path, 'utf8')
          .replace(/import heightUrl from .*\r?\n/, 'const heightUrl=' + JSON.stringify(dataUrl('exposure.bin')) + '\n')
          .replace("new URL('../../data/rendering/sky-probes.bin',import.meta.url)", JSON.stringify(dataUrl('sky-probes.bin')))
        return {contents, loader:'ts', resolveDir:path.dirname(args.path)}
      })
    }
  }]
})
const models = []
const ids = new Set()
const lightweight = {}
let fullTriangles=0, lightweightTriangles=0
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready])
for (const name of ['core', 'M03', 'M04', 'M05']) {
  const buffer = fs.readFileSync('assets/models/regions/' + name + '.glb')
  const end=20+buffer.readUInt32LE(12)
  const doc = JSON.parse(buffer.subarray(20,end)), bin=buffer.subarray(end+8)
  function decode(index) {
    const accessor=doc.accessors[index], view=doc.bufferViews[accessor.bufferView].extensions.EXT_meshopt_compression
    const raw=new Uint8Array(view.count*view.byteStride)
    MeshoptDecoder.decodeGltfBuffer(raw,view.count,view.byteStride,bin.subarray(view.byteOffset,view.byteOffset+view.byteLength),view.mode,view.filter)
    return {raw,stride:view.byteStride}
  }
  for (const node of doc.nodes) {
    const {id, space, category} = node.extras
    if (space === 'ENV' || ['vegetation','stone_lions'].includes(category) || ids.has(id)) throw new Error('Unexpected asset: ' + id)
    ids.add(id)
    const primitive=doc.meshes[node.mesh].primitives[0]
    const count=doc.accessors[primitive.indices].count
    fullTriangles+=count/3
    lightweightTriangles+=count/3
    if(count>600) {
      const position=decode(primitive.attributes.POSITION)
      const index=decode(primitive.indices)
      const indices=index.stride===2?new Uint32Array(new Uint16Array(index.raw.buffer)):new Uint32Array(index.raw.buffer)
      const target=Math.max(300,Math.floor(indices.length*.22/3)*3)
      const [reduced]=MeshoptSimplifier.simplify(indices,new Float32Array(position.raw.buffer),3,target,.025)
      if (reduced.length < indices.length) {
        const raw=index.stride===2?new Uint8Array(new Uint16Array(reduced).buffer):new Uint8Array(reduced.buffer)
        const packed=MeshoptEncoder.encodeGltfBuffer(raw,reduced.length,index.stride,'TRIANGLES')
        lightweight[id]=[reduced.length,index.stride,Buffer.from(packed).toString('base64')]
        lightweightTriangles-=(indices.length-reduced.length)/3
      }
    }
  }
  models.push('<script type="application/octet-stream" id="asset-' + name + '">' + buffer.toString('base64') + '</script>')
}
if (ids.size !== 1056) throw new Error('Unexpected model count: ' + ids.size)
models.push('<script type="application/json" id="asset-lod">'+JSON.stringify(lightweight)+'</script>')
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const html = template.replace('<!-- MODEL_DATA -->', () => models.join('\n')).replace('<!-- VIEWER_SCRIPT -->', () => '<script>' + js + '</script>')
fs.mkdirSync(output, {recursive: true})
const file = path.join(output, '打开胡氏宗祠.html')
fs.writeFileSync(file, html)
console.log(file, ids.size + ' components', (fs.statSync(file).size / 1024 / 1024).toFixed(1) + ' MiB')
console.log({fullTriangles,lightweightTriangles,lightweightNodes:Object.keys(lightweight).length})
