import * as T from 'three'
import {presets,type Weather} from '../config/weather'
function noise(x:number,y:number,z:number){
  return Math.sin(x*6+y*3+Math.sin(z*7))*.48+Math.cos(y*11-z*8+Math.sin(x*9))*.30+Math.sin(x*23+z*18)*.14+Math.cos(x*41-y*34)*.08
}
export function makeSky(weather:Weather,dir:T.Vector3,day:number,high:boolean){
  const p=presets[weather],w=high?512:256,h=w/2
  const data=new Uint16Array(w*h*4)
  const sky=new T.Color(p.sky),horizon=new T.Color(p.horizon),night=new T.Color('#142135')
  if(weather==='night'&&day>.2){sky.set(presets.clear.sky);horizon.set(presets.clear.horizon)}
  const c=new T.Color(),light=new T.Color(p.light)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const lat=((j+.5)/h-.5)*Math.PI,lon=((i+.5)/w-.5)*2*Math.PI
    const y=Math.sin(lat),x=Math.cos(lat)*Math.cos(lon),z=Math.cos(lat)*Math.sin(lon)
    const v=Math.max(0,y),sun=Math.max(0,x*dir.x+y*dir.y+z*dir.z)
    c.copy(horizon).lerp(sky,Math.pow(v,.51))
    const cloud=T.MathUtils.smoothstep(noise(x/(v+.48),v,z/(v+.48))+p.cloud*.96,.36,.99)
    c.lerp(horizon,cloud*.78).lerp(night,1-day)
    c.multiplyScalar(y<0?.32+.68*Math.exp(y*8):1)
    if(y>0){const glow=day*(1-cloud*.89)*(Math.pow(sun,100)*.45+Math.pow(sun,7500)*5)*p.sun/3;c.r+=light.r*glow;c.g+=light.g*glow;c.b+=light.b*glow}
    const k=(j*w+i)*4
    data[k]=T.DataUtils.toHalfFloat(c.r);data[k+1]=T.DataUtils.toHalfFloat(c.g);data[k+2]=T.DataUtils.toHalfFloat(c.b);data[k+3]=15360
  }
  const t=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
  t.mapping=T.EquirectangularReflectionMapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true
  return t
}