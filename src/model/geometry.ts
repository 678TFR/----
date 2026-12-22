import * as THREE from 'three'
import type { Part } from './types'

// A lofted roof skin with a concave pitch and subtly lifted corner eaves.
export function roofGeometry(w:number,h:number,d:number,hip:number,upturn:number,ridgeUpturn=.20){
  const points:number[]=[];const indices:number[]=[];const nx=32,nz=18
  for(let j=0;j<=nz;j++){
    const t=(j/nz)*2-1;const a=Math.abs(t);const half=w/2*(1-hip*(1-a));
    for(let i=0;i<=nx;i++){
      const u=i/nx*2-1;const corner=Math.pow(Math.abs(u),4)
      const y=h*Math.pow(1-a,1.45)+upturn*Math.pow(a,3.5)*corner+ridgeUpturn*Math.pow(1-a,3)*corner
      points.push(u*half,y,t*d/2)
    }
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,e=c+1;indices.push(a,c,b,b,c,e)}
  // Give the roof a thin closed shell so cutaway views expose actual roof thickness.
  const topCount=points.length/3,topIndices=[...indices]
  for(let i=0;i<topCount;i++)points.push(points[i*3],points[i*3+1]-.14,points[i*3+2])
  for(let i=0;i<topIndices.length;i+=3)indices.push(topIndices[i]+topCount,topIndices[i+2]+topCount,topIndices[i+1]+topCount)
  const perimeter:number[]=[];for(let i=0;i<=nx;i++)perimeter.push(i);for(let j=1;j<=nz;j++)perimeter.push(j*(nx+1)+nx);for(let i=nx-1;i>=0;i--)perimeter.push(nz*(nx+1)+i);for(let j=nz-1;j>0;j--)perimeter.push(j*(nx+1))
  for(let i=0;i<perimeter.length;i++){const a=perimeter[i],b=perimeter[(i+1)%perimeter.length];indices.push(a,b,b+topCount,a,b+topCount,a+topCount)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals();return g
}
export function geometryFor(part:Part):THREE.BufferGeometry {
  const [x,y,z]=part.size
  switch(part.shape){
    case 'roof':return roofGeometry(x,y,z,Number(part.meta?.hip??.1),Number(part.meta?.upturn??.4),Number(part.meta?.ridgeUpturn??.20))
    case 'cylinder':return new THREE.CylinderGeometry(x/2*.92,x/2,y,12)
    case 'cone':return new THREE.ConeGeometry(x/2,y,12)
    case 'sphere':return new THREE.SphereGeometry(.5,12,10).scale(x,y,z)
    case 'beam':return new THREE.CylinderGeometry(x/2,x/2,new THREE.Vector3(...part.from!).distanceTo(new THREE.Vector3(...part.to!)),9)
    default:return new THREE.BoxGeometry(x,y,z)
  }
}
export function transformFor(part:Part){
  if(part.shape==='beam'){
    const a=new THREE.Vector3(...part.from!),b=new THREE.Vector3(...part.to!);const position=a.clone().add(b).multiplyScalar(.5);const quaternion=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),b.sub(a).normalize());return {position,quaternion}
  }
  return {position:new THREE.Vector3(...part.position),quaternion:new THREE.Quaternion().setFromEuler(new THREE.Euler(...(part.rotation??[0,0,0])))}
}
