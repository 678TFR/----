import * as T from 'three'
import heightUrl from '../../data/rendering/exposure.bin?url'

export const exposure = new Uint8Array(320*384)
const heights=new T.DataTexture(exposure,320,384,T.RedFormat)
const heightReady=fetch(heightUrl).then(async response=>{
  if(!response.ok)throw Error('无法载入遮雨高度图')
  const bytes=new Uint8Array(await response.arrayBuffer())
  if(bytes.length!==exposure.length)throw Error('遮雨高度图尺寸错误')
  exposure.set(bytes);heights.needsUpdate=true
})
const probeBytes=new Uint8Array(35*13*61*2)
const probeMap=new T.Data3DTexture(probeBytes,35,13,61)
probeMap.format=T.RGFormat;probeMap.minFilter=T.LinearFilter;probeMap.magFilter=T.LinearFilter
const probesReady=fetch(new URL('../../data/rendering/sky-probes.bin',import.meta.url)).then(async response=>{
  const bytes=new Uint8Array(await response.arrayBuffer())
  if(!response.ok||bytes.length!==probeBytes.length)throw Error('采光探针数据错误')
  probeBytes.set(bytes);probeMap.needsUpdate=true
})
export const exposureReady=Promise.all([heightReady,probesReady])
export function surfaceHeight(x:number,z:number){
  const i=Math.floor((x+40)*4),j=Math.floor((z+66)*4)
  return i>=0&&i<320&&j>=0&&j<384?exposure[j*320+i]*.1-2:0
}
export const air={
  skyProbes:{value:probeMap},roofHeight:{value:heights},wetness:{value:0},rainRate:{value:0},airTime:{value:0},
  lanternPower:{value:0},scatter:{value:0},sampleCount:{value:6},sunMatrix:{value:new T.Matrix4()},grade:{value:0}
}
const header=`
varying vec3 airPoint;
uniform highp sampler3D skyProbes;
uniform sampler2D roofHeight;
uniform float lanternPower,wetness,rainRate,airTime,scatter,sampleCount,grade;
uniform mat4 sunMatrix;
float cover(vec2 xz){
  vec2 uv=(xz+vec2(40.,66.))/vec2(80.,96.);
  if(any(lessThan(uv,vec2(0.)))||any(greaterThanEqual(uv,vec2(1.))))return -2.;
  return texture2D(roofHeight,uv).r*25.5-2.;
}
float opening(vec2 offset){
  return smoothstep(-.25,.25,airPoint.y+length(offset)*.7+.24-cover(airPoint.xz+offset));
}`
export function applyAtmosphere(mat:T.MeshStandardMaterial){
  const previous=mat.onBeforeCompile, key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'-weather-'+mat.name
  mat.onBeforeCompile=(s,renderer)=>{
    previous.call(mat,s,renderer)
    Object.assign(s.uniforms,air)
    s.vertexShader='varying vec3 airPoint;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n airPoint=(modelMatrix*vec4(transformed,1.)).xyz;\n #ifdef USE_INSTANCING\n airPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n #endif')
    s.fragmentShader=header+'\n'+s.fragmentShader.replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      float openSky=opening(vec2(0.));
      vec3 wn=normalize(cross(dFdx(airPoint),dFdy(airPoint)));
      float pool=smoothstep(.28,.65,.5+.31*sin(airPoint.x*1.7+sin(airPoint.z))+.19*cos(airPoint.z*2.3))*smoothstep(.65,.95,wn.y)*float(airPoint.y<2.);
      float adjacentTop=cover(airPoint.xz+wn.xz*.45);
      float splash=(1.-smoothstep(.22,1.,abs(airPoint.y-adjacentTop)))*(1.-abs(wn.y));
      float surfaceWet=wetness*max(openSky,.65*splash);
      diffuseColor.rgb*=1.-surfaceWet*(.17+.19*pool);
      roughnessFactor=mix(roughnessFactor,mix(.31,.085,pool),surfaceWet);
    `).replace('#include <lights_physical_fragment>',`
      float ripple=rainRate*openSky*pool;
      vec2 cell=fract(airPoint.xz*3.)-.5;
      float ring=cos(44.*length(cell)-airTime*13.)*exp(-5.*length(cell));
      normal=normalize(normal+mat3(viewMatrix)*vec3(cell.x,0.,cell.y)*ripple*ring*.19);
      #include <lights_physical_fragment>
    `).replace('vec3 totalDiffuse =',`
      float skyView=(opening(vec2(3.,0.))+opening(vec2(-3.,0.))+opening(vec2(0.,4.))+opening(vec2(0.,-4.)))*.25;
      float bounce=.19+.81*max(openSky,skyView);
      vec3 probeUV=(airPoint+vec3(15.5,.75,57.5)+wn*.35)/vec3(35.,13.,61.);
      if(all(greaterThan(probeUV,vec3(0.)))&&all(lessThan(probeUV,vec3(1.)))){
        vec2 radiance=${mat.name==='Exterior_env_fabric'?'vec2(max(openSky,skyView),0.)':'texture(skyProbes,probeUV).rg'};
        bounce=.18+.82*sqrt(min(1.,radiance.r+.38*radiance.g));
      }
      reflectedLight.indirectDiffuse*=bounce;
      reflectedLight.indirectSpecular*=bounce;
      vec3 totalDiffuse =`).replace('#include <opaque_fragment>',`
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      vec3 ray=airPoint-cameraPosition;
      float len=min(length(ray),38.);
      if(scatter>.0001 && len>.03 && abs(airPoint.x)<38. && abs(airPoint.z+20.)<49.){
        vec3 stepRay=normalize(ray)*len/sampleCount;
        float lit=0.;
        for(int i=0;i<16;i++){
          if(float(i)>=sampleCount)break;
          vec3 p=airPoint-stepRay*(float(i)+.5);
          vec4 q=sunMatrix*vec4(p,1.);
          if(all(greaterThan(q.xyz,vec3(0.)))&&all(lessThan(q.xyz,vec3(1.))))
            lit+=texture2DCompare(directionalShadowMap[0],q.xy,q.z-.00015);
        }
        outgoingLight+=directionalLights[0].color*(lit/sampleCount)*(1.-exp(-scatter*len))*.13;
      }
      #endif
      ${/silk/i.test(mat.name)?"if(abs(airPoint.z-.138)<.35 && abs(airPoint.y-4.)<.3)outgoingLight+=vec3(.68,.31,.16)*lanternPower;":""}
      outgoingLight*=vec3(1.+grade*.075,1.,1.-grade*.09);
      #include <opaque_fragment>`)
  }
}