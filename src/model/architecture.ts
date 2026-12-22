import type { Vec3, Layer } from '../config/scene'
import type { MaterialKey } from '../config/materials'
import type { Part } from './types'
import { sections } from '../config/scene'

const parts:Part[]=[]
let serial=0
function add(space:string,layer:Layer,shape:Part['shape'],position:Vec3,size:Vec3,material:MaterialKey,extra:Partial<Part>={}) {
  const part:Part={id:`${space}.${layer}.${String(++serial).padStart(4,'0')}`,space,layer,shape,position,size,material,...extra}
  parts.push(part);return part
}
function box(s:string,l:Layer,p:Vec3,d:Vec3,m:MaterialKey,collision=false){return add(s,l,'box',p,d,m,{collision})}
function col(s:string,x:number,z:number,base:number,height:number,r=.18,stone=false){
  box(s,'stone',[x,base+.12,z],[r*3.3,.24,r*3.3],'stone');
  add(s,'timber',stone?'box':'cylinder',[x,base+.24+(height-.24)/2,z],[r*2,height-.24,r*2],stone?'stone':'wood',{collision:true})
  box(s,'timber',[x,base+height-.10,z],[r*3,.22,r*3],'woodLight');
}
function beam(s:string,a:Vec3,b:Vec3,r=.27,m:MaterialKey='wood',l:Layer='timber') {return add(s,l,'beam',[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],[r,Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),r],m,{from:a,to:b})}
function platform(s:string,x:number,z:number,w:number,d:number,base:number) {box(s,'stone',[x,base/2,z],[w,base,d],'stone');box(s,'stone',[x,base-.035,z],[w+.08,.07,d+.08],'paving')}
function stairs(s:string,x:number,z:number,w:number,length:number,from:number,to:number,count:number){
  for(let i=0;i<count;i++){const height=from+(to-from)*(i+1)/count;const step=length/count;box(s,'stone',[x,height/2,z-(i+.5)*step],[w,height,step+.015],'stone')}
}
function roof(s:string,x:number,z:number,w:number,d:number,eave:number,ridge:number,turn=0,l:Layer='roof',hip=.1){
  const rise=ridge-eave,upturn=s==='M01'?.98:.43,ridgeUpturn=s==='M01'?.52:.20
  add(s,l,'roof',[x,eave,z],[w,rise,d],'roof',{rotation:[0,turn,0],meta:{hip,upturn,ridgeUpturn}})
  // Raised ridge and end ridges trace the shape without texture maps.
  const half=w/2; const ridgeHalf=half*(1-hip)
  const pivot=(px:number,pz:number,y:number):Vec3=>[x+px*Math.cos(turn)+pz*Math.sin(turn),eave+y,z-px*Math.sin(turn)+pz*Math.cos(turn)]
  const ridgePoints:Vec3[]=[];for(let i=0;i<=12;i++){const u=-1+i/6;ridgePoints.push(pivot(u*ridgeHalf,0,rise+.10+ridgeUpturn*Math.pow(Math.abs(u),4)))}
  for(let i=1;i<ridgePoints.length;i++)beam(s,ridgePoints[i-1],ridgePoints[i],.16,'ridge',l)
  for(const edge of [-1,1])for(const side of [-1,1]){
    const points:Vec3[]=[];for(let i=0;i<=8;i++){const t=i/8;const yy=rise*Math.pow(1-t,1.45)+upturn*Math.pow(t,3.5)+ridgeUpturn*Math.pow(1-t,3);points.push(pivot(side*(ridgeHalf+(half-ridgeHalf)*t),edge*t*d/2,yy+.08))}
    for(let i=1;i<points.length;i++)beam(s,points[i-1],points[i],.11,'ridge',l)
  }
  if(s==='M01')for(const side of [-1,1]){const points:Vec3[]=[];for(let i=0;i<=16;i++){const u=-1+i/8;points.push(pivot(u*half,side*d/2,upturn*Math.pow(Math.abs(u),4)+.035))}for(let i=1;i<points.length;i++)beam(s,points[i-1],points[i],.12,'ridge',l)}
}
function endWall(s:string,x:number,z:number,len:number,base:number,h:number,layer:Layer='walls'){
  box(s,layer,[x,base+h/2,z],[.38,h,len],'plaster',true)
  box(s,'stone',[x,base+.43,z],[.43,.86,len],'stone')
  for(let i=0;i<4;i++){const segment=len/4;const top=h+(i===0||i===3?.6:1.15);const zz=z-len/2+segment*(i+.5);box(s,layer,[x,base+(h+top)/2,zz],[.42,top-h,segment+.035],'plaster');box(s,'roof',[x,base+top+.06,zz],[.62,.12,segment+.16],'ridge')}
}
function lintel(s:string,x:number,z:number,w:number,base:number,h:number){box(s,'timber',[x,base+h,z],[w,.38,.46],'wood');box(s,'carvings',[x,base+h+.31,z],[w,.23,.36],'carving')}
function facade(s:string,z:number,base:number,width:number,height:number,openCenter:boolean,stoneCols=false){
  const locations=[-9,-5.7,-2.3,2.3,5.7,9];locations.forEach(x=>col(s,x,z,base,height,.24,stoneCols))
  lintel(s,0,z,width-3,base,height)
  for(let j=0;j<5;j++){const a=locations[j],b=locations[j+1],x=(a+b)/2,w=b-a-.45
    if(openCenter&&j===2){ // Gate panels folded back beside the real central opening.
      for(const sign of [-1,1])add(s,'doors','box',[sign*2.02,base+1.46,z-.60],[.12,2.92,1.15],'wood',{rotation:[0,0,0]})
    }else{
      box(s,'doors',[x,base+1.27,z],[w,2.54,.15],'woodLight',true)
      box(s,'doors',[x,base+2.73,z],[w,.13,.20],'wood')
      for(let k=0;k<6;k++)box(s,'doors',[x-w/2+(k+.5)*w/6,base+3.12,z],[.095,.65,.12],'wood')
      box(s,'doors',[x,base+.47,z+.09],[w-.18,.66,.08],'carving')
    }
    for(const side of [-1,1])box(s,'carvings',[x+side*(w/2-.18),base+height-.35,z],[.54,.47,.54],'carving')
  }
  for(const side of [-1,1])box(s,'walls',[side*10.05,base+height*.5,z],[1.75,height,.44],'plaster',true)
}
function frame(s:string,x:number,z:number,base:number,eaves:number,ridge:number,w:number,d:number){
  const ys=eaves-.1; const xs=[x-w*.385,x,x+w*.385];
  for(const q of xs){beam(s,[q,ys,z-d*.43],[q,ys,z+d*.43],.29);beam(s,[q,ys,z-d*.43],[q,ridge-.25,z],.23);beam(s,[q,ys,z+d*.43],[q,ridge-.25,z],.23);beam(s,[q,ys,z],[q,ridge-.25,z],.18)}
  for(const off of [-.35,.35])beam(s,[x-w*.47,eaves+.16,z+d*off],[x+w*.47,eaves+.16,z+d*off],.18)
  beam(s,[x-w*.47,ridge-.25,z],[x+w*.47,ridge-.25,z],.24)
  for(const side of [-1,1])for(const q of [z-d*.37,z,z+d*.37]) col(s,x+side*w*.415,q,base,eaves-base,.22)
}
function corridor(s:string,side:number,front:number,back:number,base:number,roofY:number){
  const length=front-back,center=(front+back)/2,x=side*8.8
  platform(s,x,center,4.1,length,base+.13)
  const n=Math.max(3,Math.round(length/2.65));for(let i=0;i<=n;i++){const z=front-length*i/n;col(s,side*6.55,z,base+.13,roofY-base-.13,.19,true);col(s,side*10.15,z,base+.13,roofY-base-.13,.15,true)}
  beam(s,[side*6.55,roofY-.06,front],[side*6.55,roofY-.06,back],.28);beam(s,[side*10.15,roofY-.06,front],[side*10.15,roofY-.06,back],.23)
  for(let i=0;i<n;i++){const z=front-length*(i+.5)/n;box(s,'doors',[side*10.37,base+1.45,z],[.18,1.45,length/n-.55],'woodLight');for(let j=0;j<4;j++)box(s,'carvings',[side*10.25,base+1.45,z-length/n*.29+j*length/n*.19],[.06,1.22,.09],'carving')}
  roof(s,x,center,length+.75,4.9,roofY,roofY+1.25,Math.PI/2,'roof',.045)
}
// M01: gateway and characteristic five-phoenix silhouette, kept in separately replaceable roof pieces.
{
  const s='M01',c=sections.gate,b=c.floor,zc=(c.front+c.back)/2
  platform(s,0,zc,22,8,b);stairs(s,0,2.65,5.2,2.65,0,b,5)
  for(const z of [c.front-.3,c.back+.4])facade(s,z,b,22,3.95,true,true)
  for(const x of [-10.85,10.85])endWall(s,x,zc,8,b,5.2)
  frame(s,0,zc,b,5.10,7.0,20,7)
  roof(s,0,zc,23.6,9.5,5.0,6.65,0,'roof',.08)
  roof(s,-6.2,zc,8.5,8.6,6.2,8.05,0,'roof',.12);roof(s,6.2,zc,8.5,8.6,6.2,8.05,0,'roof',.12)
  box(s,'timber',[0,7.1,zc],[9.45,1.8,4.7],'woodLight');roof(s,0,zc,10.8,7.3,8.0,9.9,0,'roof',.14)
  for(const x of [-6.2,6.2])box(s,'timber',[x,6.25,zc],[5.4,1.2,4.0],'woodLight')
  for(const side of [-1,1]){
    const z=zc+side*2.28
    box(s,'timber',[0,7.63,z],[9.45,.25,.30],'wood');box(s,'carvings',[0,7.35,z+side*.10],[9.22,.20,.13],'carving')
    for(const x of [-4,-2,0,2,4]){box(s,'carvings',[x,7.72,z+side*.18],[.54,.43,.58],'carving');beam(s,[x,7.32,z],[x,7.90,z+side*.85],.21,'woodLight')}
    for(const x of [-8.6,-6.4,-4.1,4.1,6.4,8.6]){box(s,'carvings',[x,5.95,zc+side*2.9],[.48,.38,.43],'carving');beam(s,[x,5.67,zc+side*2.65],[x,6.15,zc+side*3.35],.18,'wood')}
  }
  for(const x of [-3.2,3.2]){ // recognizable stone lions, low-detail placeholders
    box(s,'stone',[x,.50,1.55],[.95,1.0,1.04],'stone');add(s,'carvings','sphere',[x,1.22,1.56],[.66,.72,.84],'carving');add(s,'carvings','sphere',[x,1.70,1.74],[.55,.57,.57],'carving');add(s,'carvings','sphere',[x,1.52,2.01],[.33,.26,.31],'carving');for(const side of [-1,1]){add(s,'carvings','sphere',[x+side*.19,1.94,1.74],[.19,.21,.17],'carving');box(s,'carvings',[x+side*.20,1.06,1.91],[.25,.24,.37],'carving')}
  }
  for(const x of [-2.73,2.73])add(s,'stone','cylinder',[x,b+.5,-.4],[.47,1,.47],'stone')
}
// M02 open rectangular courtyard: 13 x 14 m, continuous stone path and two covered corridors.
{
  const s='M02';platform(s,0,-15,22,14,.95);box(s,'stone',[0,.993,-15],[2.65,.07,14],'stone');
  for(let z=-8.5;z>-22;z-=1.0)box(s,'stone',[0,1.035,z],[2.6,.025,.045],'woodLight')
  box(s,'stone',[3.8,1.13,-19],[1.75,.36,1.75],'stone');add(s,'furniture','cylinder',[3.8,1.83,-19],[.17,1.1,.17],'wood');add(s,'furniture','sphere',[3.8,2.7,-19],[2.25,1.65,2.05],'plant')
  corridor('E01',1,-8,-22,.95,4.0);corridor('W01',-1,-8,-22,.95,4.0)
  for(const x of [-10.9,10.9])endWall(s,x,-15,14,.95,4.3)
}
// M03, 22 x 17 m central hall with front platform and a continuous axial opening to the rear court.
{
  const s='M03',h=sections.hall,b=h.floor,zc=(h.front+h.back)/2
  platform(s,0,zc,22,17,b);stairs(s,0,-20.6,4.1,1.4,.95,b,4)
  for(const x of [-9.6,-6.2,-3.4,3.4,6.2,9.6])col(s,x,-22.5,b,4.65,.25,true)
  lintel(s,0,-22.5,20,b,4.65)
  for(const x of [-3.4,3.4])for(const z of [-27,-34])col(s,x,z,b,6.05,.31)
  for(const x of [-10.85,10.85]){
    // Split each perimeter wall for a real side doorway into the hall-side bay. No invented internal subdivisions.
    for(const [z,len] of [[-25.3,6.6],[-35.4,7.1]])endWall(s,x,z,len,b,5.6)
    box(s,'walls',[x,b+4.7,-30.2],[.4,2.05,3.7],'plaster');
  }
  frame(s,0,zc,b,6.85,9.3,22,17);roof(s,0,zc,23.7,18.4,6.85,9.3,0,'roof',.055)
  // Open central rear bay and decorative partitions to its sides.
  for(const sign of [-1,1]){
    box(s,'doors',[sign*6.6,b+1.67,-38.65],[8.1,3.34,.18],'woodLight',true)
    for(let i=0;i<8;i++){const x=sign*(2.7+i*.96);box(s,'carvings',[x,b+.95,-38.52],[.76,1.2,.05],'carving');box(s,'doors',[x,b+2.62,-38.52],[.08,.78,.1],'wood')}
    box(s,'furniture',[sign*5.6,b+.42,-35.8],[2.8,.84,.82],'woodLight');box(s,'furniture',[sign*5.6,b+1.16,-36.12],[2.5,.64,.18],'wood')
  }
  box(s,'timber',[0,b+3.64,-38.65],[21.4,.42,.42],'wood')
  for(const side of [-1,1]){
    const ss=side>0?'E02':'W02';platform(ss,side*13,-30.4,4.5,7.5,b);endWall(ss,side*15.2,-30.4,7.5,b,3.7);
    box(ss,'walls',[side*13,b+1.87,-34.15],[4.5,3.74,.35],'plaster',true);box(ss,'walls',[side*13,b+1.87,-26.65],[4.5,3.74,.35],'plaster',true)
    roof(ss,side*13,-30.4,5.1,8.1,b+3.75,b+5.10,0,'roof',.1)
  }
}
// M04 – rear open court; dimensions provisional. Preserve a direct ground-floor route.
{
  const s='M04';platform(s,0,-41.5,22,5,1.55);box(s,'stone',[0,1.585,-41.5],[2.6,.07,5],'stone');corridor('M04E',1,-39,-44,1.55,4.55);corridor('M04W',-1,-39,-44,1.55,4.55);
  for(const x of [-10.9,10.9])endWall(s,x,-41.5,5,1.55,4.3)
  stairs(s,0,-43.05,4.0,.95,1.55,1.85,2)
}
// M05 known two-level rear building: upper floor massing, ground hall open for inspection; no speculative room divisions.
{
  const s='M05',h=sections.rear,b=h.floor,zc=(h.front+h.back)/2
  platform(s,0,zc,22,10,b);facade(s,-44.2,b,22,3.5,true)
  for(const side of [-1,1])endWall(s,side*10.85,zc,10,b,6.05)
  box(s,'walls',[0,b+3.0,-53.82],[21.7,6,.38],'plaster',true)
  box(s,'timber',[0,b+3.75,zc],[21.2,.25,9.2],'woodLight')
  // Provisionally place supports beneath the documented second level, leaving the central passage open.
  for(const z of [-47.0,-51.0]){for(const x of [-4.35,4.35])col(s,x,z,b,3.65,.23);beam(s,[-10.25,b+3.55,z],[10.25,b+3.55,z],.30)}
  for(const x of [-8.8,-5.8,-2.9,0,2.9,5.8,8.8]){box(s,'doors',[x,b+4.95,-44.24],[2.45,1.65,.16],'woodLight');for(let i=0;i<5;i++)box(s,'doors',[x-1.1+i*.55,b+4.95,-44.12],[.08,1.55,.1],'wood')}
  frame(s,0,zc,b,7.8,10.2,22,10);roof(s,0,zc,23.4,11.6,7.8,10.2,0,'roof',.075)
  for(const side of [-1,1])box(s,'furniture',[side*4.6,b+.45,-51.5],[3.0,.9,1.05],'woodLight')
}
// East-side annex footprint is a provisional massing placeholder only.
{
  const s='M06';const b=sections.annex.floor;platform(s,20,-39,7,15,b);for(const x of [16.5,23.5])endWall(s,x,-39,15,b,3.4)
  for(const z of [-31.5,-46.5]){box(s,'walls',[18.1,b+1.7,z],[2.8,3.4,.32],'plaster');box(s,'walls',[21.9,b+1.7,z],[2.8,3.4,.32],'plaster');box(s,'walls',[20,b+3.1,z],[1.4,.65,.32],'plaster')}
  roof(s,20,-39,7.7,15.6,b+3.5,b+5.15,Math.PI/2,'roof',.08)
}

export const architectureParts=parts
