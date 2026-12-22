/// <reference types="vite/client" />
import * as THREE from 'three'
import settings from '../../data/architecture/pbr-settings.json'
import sources from '../../data/architecture/pbr-textures.json'

type Profile = keyof typeof settings
type TextureName = keyof typeof sources
type Quality = 'near' | 'far'
type Maps = {color:THREE.Texture; normal:THREE.Texture; surface:THREE.Texture}
const paths = import.meta.glob('../../assets/materials/pbr/*/*/*.{jpg,png}', { eager:true, query:'?url', import:'default' }) as Record<string,string>
const luminance = 'vec3(.2126,.7152,.0722)'
const loader = new THREE.TextureLoader()
const textures = new Map<string,Maps>()

export function setFinishFiltering(level:number){
  for(const maps of textures.values()){
    for(const tex of Object.values(maps)){
      if(tex.anisotropy!==level){tex.anisotropy=level;tex.needsUpdate=true}
    }
  }
}
function textureSet(name:TextureName, quality:Quality):Maps {
  const key = `${name}/${quality}`
  const existing = textures.get(key)
  if(existing) return existing
  function load(file:string, color=false){
    const url=paths[`../../assets/materials/pbr/${key}/${file}`]
    if(!url) throw new Error(`Missing PBR texture ${key}/${file}`)
    const t=loader.load(url)
    t.wrapS=t.wrapT=THREE.RepeatWrapping
    t.anisotropy=8
    t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
    return t
  }
  const maps={color:load('color.jpg',true),normal:load('normal.jpg'),surface:load('surface.png')}
  textures.set(key,maps)
  return maps
}

function profileFor(mesh:THREE.Mesh, name:string):Profile|undefined {
  const {id,category}=mesh.userData
  if(/^M01\.paint\./.test(id))return undefined
  if(category==='stone_lions')return 'lion'
  if(name==='Exterior_env_slate')return 'paving'
  if(name==='Exterior_env_terrain')return 'soil'
  if(name==='Exterior_env_fabric'){
    if(/^ENV\.(home|district|boundary|joinery|crossing)/.test(id))return 'fabric'
    if(/^ENV\.(lanes|terraces|garden)/.test(id))return 'soil'
    if(/^ENV\.plank/.test(id))return 'wood'
    return undefined
  }
  if(/plaster/.test(name))return 'plaster'
  if(/roof|ridge/.test(name))return 'tile'
  if(/woodLight/.test(name))return 'woodLight'
  if(/carving/.test(name))return 'carving'
  if(/wood/.test(name))return 'wood'
  if(/paving/.test(name))return 'paving'
  if(/stone/.test(name))return 'stone'
}

// The original GLB has no UVs. Projection uses positions and normals only;
// each map's texel scale is in metres and no vertex is displaced.
const projection = `
  varying vec3 finishPoint;
  varying vec3 finishNormal;
  vec3 weights(vec3 n) {
    vec3 w=pow(abs(normalize(n)),vec3(5.));
    return w/max(.0001,w.x+w.y+w.z);
  }
  vec3 projectMap(sampler2D map, vec3 p, vec3 w) {
    return texture2D(map,p.yz).rgb*w.x+texture2D(map,p.xz).rgb*w.y+texture2D(map,p.xy).rgb*w.z;
  }
  vec3 slope(vec2 uv, vec2 sampleNormal, vec3 n) {
    vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);
    vec2 st0=dFdx(uv),st1=dFdy(uv);
    vec3 t=cross(q1,n)*st0.x+cross(n,q0)*st1.x;
    vec3 b=cross(q1,n)*st0.y+cross(n,q0)*st1.y;
    float inv=inversesqrt(max(1.e-12,max(dot(t,t),dot(b,b))));
    return (t*sampleNormal.x+b*sampleNormal.y)*inv;
  }
  vec3 projectNormal(sampler2D map, vec3 p, vec3 w, vec3 n) {
    return slope(p.yz,texture2D(map,p.yz).rg*2.-1.,n)*w.x
      +slope(p.xz,texture2D(map,p.xz).rg*2.-1.,n)*w.y
      +slope(p.xy,texture2D(map,p.xy).rg*2.-1.,n)*w.z;
  }
  vec3 heightBump(vec3 n,float h) {
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 r1=cross(dy,n),r2=cross(n,dx);
    float det=dot(dx,r1);
    return normalize(abs(det)*n-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)+1.e-8*n);
  }
`
function assignFinish(material:THREE.MeshStandardMaterial, key:Profile, quality:Quality, axis:number, preserveColor:boolean){
  const p=settings[key]
  const name=p.texture as TextureName
  const map=textureSet(name,quality)
  const mixed=key==='fabric'
  const additional=mixed?(['tile','wood','brick'] as const).map(k=>({key:k,maps:textureSet(k,quality),mean:sources[k].mean})):[]
  material.color.set('white')
  material.metalness=0
  material.roughness=p.roughness
  material.customProgramCacheKey=()=>`longchuan-pbr-${key}-${quality}-${axis}-${preserveColor}`
  material.onBeforeCompile=shader=>{
    const uniforms=shader.uniforms
    uniforms.finishColor={value:map.color};uniforms.finishNormalMap={value:map.normal};uniforms.finishSurface={value:map.surface}
    uniforms.finishTarget={value:new THREE.Color(p.color)}
    uniforms.finishMean={value:new THREE.Vector3(...sources[name].mean as [number,number,number])}
    for(const v of additional){
      uniforms[`${v.key}Color`]={value:v.maps.color};uniforms[`${v.key}Normal`]={value:v.maps.normal};uniforms[`${v.key}Surface`]={value:v.maps.surface};uniforms[`${v.key}Mean`]={value:new THREE.Vector3(...v.mean as [number,number,number])}
    }
    const perm=['xyz','yxz','xzy'][axis]
    shader.vertexShader='varying vec3 finishPoint;\nvarying vec3 finishNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n finishPoint=position.${perm};finishNormal=normal.${perm};`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>\n${projection}
      uniform sampler2D finishColor,finishNormalMap,finishSurface;
      uniform vec3 finishTarget,finishMean;
      ${additional.map(v=>`uniform sampler2D ${v.key}Color,${v.key}Normal,${v.key}Surface;uniform vec3 ${v.key}Mean;`).join('\n')}
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 pigment=diffuseColor.rgb;
      vec3 w=weights(finishNormal), uvw=finishPoint/${p.meters.toFixed(4)};
      ${key==='wood'||key==='woodLight'||key==='carving'?'uvw.y*=.55;':''}
      vec3 tex=projectMap(finishColor,uvw,w)/max(finishMean,vec3(.008));
      vec3 surface=projectMap(finishSurface,uvw,w);
      int finishKind=0;
      ${mixed?`float value=dot(pigment,${luminance});
      if(value<.23 && pigment.r>pigment.b*1.45) finishKind=2;
      else if(value<.22) finishKind=1;
      else if(value<.55) finishKind=3;
      if(finishKind==1){tex=projectMap(tileColor,uvw*.9,w)/tileMean;surface=projectMap(tileSurface,uvw*.9,w);}
      if(finishKind==2){tex=projectMap(woodColor,uvw*2.,w)/woodMean;surface=projectMap(woodSurface,uvw*2.,w);}
      if(finishKind==3){tex=projectMap(brickColor,uvw,w)/brickMean;surface=projectMap(brickSurface,uvw,w);}`:''}
      vec3 variation=mix(vec3(dot(tex,${luminance})),tex,.24);
      ${preserveColor?'vec3 base=pigment;':`vec3 base=finishTarget*${material.vertexColors?`clamp(dot(pigment,${luminance})/${p.reference.toFixed(4)},.53,1.45)`:'1.'};`}
      ${key==='plaster'?`float streak=pow(.5+.5*sin(finishPoint.x*8.+finishPoint.z*7.+1.8*sin(finishPoint.y*.7)),10.); variation*=1.-.09*streak;`:''}
      diffuseColor.rgb=base*mix(vec3(1.),clamp(variation,.35,1.75),${p.colorDetail.toFixed(3)});
      ${key==='paving'?`float damp=smoothstep(.45,.76,.5+.5*sin(finishPoint.x*2.2+sin(finishPoint.z*4.))*sin(finishPoint.z*1.7+1.4)); diffuseColor.rgb*=1.-.14*damp; surface.g-=.18*damp;`:''}
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+(surface.g-.70)*.55,.48,.99);`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 relief=projectNormal(finishNormalMap,uvw,w,normal);
      ${mixed?`if(finishKind==1)relief=projectNormal(tileNormal,uvw*.9,w,normal);
      if(finishKind==2)relief=projectNormal(woodNormal,uvw*2.,w,normal);
      if(finishKind==3)relief=projectNormal(brickNormal,uvw,w,normal);`:''}
      normal=normalize(normal+relief*${p.normal.toFixed(3)});
      normal=heightBump(normal,surface.b*${p.height.toFixed(5)});
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>\n reflectedLight.indirectDiffuse*=mix(1.,surface.r,${p.ao.toFixed(3)});`)
  }
}

export function createFinishMaterials(scene:THREE.Object3D,lite=false){
  const finishes=new Map<THREE.Mesh, {pbr:THREE.MeshStandardMaterial;grey:THREE.MeshStandardMaterial}>()
  const variants=new Map<string,THREE.MeshStandardMaterial>()
  const grey=new THREE.MeshStandardMaterial({color:'#bdbbb4',roughness:.93,side:THREE.DoubleSide})
  const greyEnvironment=grey.clone()
  scene.traverse(object=>{
    if(!(object instanceof THREE.Mesh)||!(object.material instanceof THREE.MeshStandardMaterial))return
    const original=object.material, profile=profileFor(object,original.name)
    const environment=object.userData.category==='environment'
    const quality:Quality=lite?'far':environment&&!/^ENV\.(court|bank|arch)\./.test(object.userData.id)?'far':'near'
    const preserveColor=environment&&profile!=='paving' || object.userData.id.startsWith('M01.paint.')
    let axis=0
    if(profile&&settings[profile].texture==='wood'){
      object.geometry.computeBoundingBox()
      const s=object.geometry.boundingBox!.getSize(new THREE.Vector3())
      if(s.x>s.y&&s.x>s.z)axis=1
      if(s.z>s.x&&s.z>s.y)axis=2
    }
    const variant=`${original.uuid}/${profile}/${quality}/${axis}/${preserveColor}`
    let pbr=variants.get(variant)
    if(!pbr){
      pbr=original.clone();pbr.side=THREE.DoubleSide
      if(profile)assignFinish(pbr,profile,quality,axis,preserveColor)
      variants.set(variant,pbr)
    }
    finishes.set(object,{pbr,grey:environment?greyEnvironment:grey})
  })
  return finishes
}



