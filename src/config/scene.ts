export type Vec3 = [number, number, number]
export type Layer = 'roof' | 'walls' | 'timber' | 'doors' | 'stone' | 'carvings' | 'furniture' | 'environment'
export const layers: {id:Layer;label:string;detail:string}[] = [
  {id:'roof',label:'屋顶',detail:'瓦面 · 屋脊'}, {id:'walls',label:'墙体',detail:'白墙 · 马头墙'},
  {id:'timber',label:'木构',detail:'梁柱 · 屋架'}, {id:'doors',label:'门窗',detail:'仪门 · 隔扇'},
  {id:'stone',label:'石材',detail:'台基 · 踏步'}, {id:'carvings',label:'雕刻',detail:'梁托 · 木雕'},
  {id:'furniture',label:'陈设',detail:'祭龛 · 供案 · 展陈'}, {id:'environment',label:'周边环境',detail:'水街 · 民居'}
]

// Three.js uses Y-up; north is -Z. Dimensions from stage-1 are used where available.
// Size and positions of the rear court, rear hall and side annex are working assumptions.
export const sections = {
  gate: {id:'M01',name:'门楼',front:0,back:-8,width:22,floor:.95,eaves:5.7,ridge:10.5},
  court:{id:'M02',name:'前天井',front:-8,back:-22,width:13,floor:.95},
  hall:{id:'M03',name:'享堂',front:-22,back:-39,width:22,floor:1.55,eaves:6.85,ridge:9.3},
  rearCourt:{id:'M04',name:'后天井',front:-39,back:-44,width:13,floor:1.55},
  rear:{id:'M05',name:'寝楼',front:-44,back:-54,width:22,floor:1.85,eaves:7.8,ridge:10.2},
  annex:{id:'M06',name:'特祭祠（占位）',front:-29,back:-47,width:7,floor:1.2}
} as const

export interface Landmark {id:string;name:string;subtitle:string;position:Vec3;target:Vec3;walk:Vec3;direction:Vec3;status:string}
export const landmarks:Landmark[]=[
  {id:'overview',name:'全景总览',subtitle:'三进 · 中轴布局',position:[45,38,45],target:[0,2,-24],walk:[0,1.65,6],direction:[0,1.5,-6],status:'村落研究'},
  {id:'M01',name:'门楼 · 仪门',subtitle:'第一进 · 五凤楼',position:[0,7.3,30],target:[0,4.7,-1],walk:[0,1.65,6],direction:[0,2,-4],status:'文献 + 影像'},
  {id:'M02',name:'前天井',subtitle:'石道 · 东西廊庑',position:[10,8,-10],target:[0,2,-19],walk:[0,2.6,-9.1],direction:[0,3.8,-26],status:'文献 + 多向影像'},
  {id:'M03',name:'享堂 · 正厅',subtitle:'第二进 · 木构祭厅',position:[0,3.55,-23.8],target:[0,3.4,-34],walk:[0,3.2,-24.5],direction:[0,4.8,-37],status:'文献 + 影像'},
  {id:'M04',name:'后天井',subtitle:'后院 · 狭长露天',position:[8,8,-35],target:[0,3,-44],walk:[-4.9,3.2,-40.1],direction:[2.5,4.15,-43.9],status:'布局确认 · 尺寸推定'},
  {id:'M05',name:'寝楼',subtitle:'第三进 · 两层',position:[0,3.65,-45.5],target:[0,3.3,-51],walk:[2.2,3.5,-51.7],direction:[-1.5,3.65,-43.5],status:'布局确认 · 内部推定'},
  {id:'M06',name:'特祭祠',subtitle:'东侧附属空间',position:[30,17,-20],target:[16,2,-37],walk:[0,3.2,-33],direction:[16,2,-37],status:'候选位置 · 体块占位'},
  {id:'creek',name:'龙川水街',subtitle:'双岸 · 临溪街巷',position:[18,2.68,16.1],target:[-6,2.6,5],walk:[12,1.65,19.3],direction:[-7,2,10],status:'实拍 · 岸线推定'},
  {id:'bridge',name:'石拱桥',subtitle:'玉带水 · 登源河口',position:[7,2.45,14.4],target:[21.44,1.35,12.48],walk:[21.44,3.07,12.46],direction:[-12,2.6,11],status:'桥位参考 OSM · 桥型推定'},
  {id:'valley',name:'龙川河谷',subtitle:'村落 · 山水形势',position:[117,207,132],target:[-43,0,-21],walk:[0,1.65,5],direction:[0,3,20],status:'DEM · 村落推定'},
]
export const sceneConfig={background:'#e5e9e8',fogNear:220,fogFar:2430,eyeHeight:1.65,sectionDefault:1.2,origin:[0,0,0] as Vec3}


// Optional material inspection cameras, kept separate from the existing heritage route.
export const materialViews = [
  {id:'mat-wall',name:'暖灰白墙',subtitle:'灰泥斑驳 · 雨痕',position:[-12.2,4.4,1.3],target:[-10.85,4.8,-3]},
  {id:'mat-roof',name:'青瓦与压顶',subtitle:'深青灰 · 瓦片搭接',position:[8.9,10.99,4.3],target:[3.5,8.66,-.95]},
  {id:'mat-carving',name:'享堂荷花木雕',subtitle:'老木纹理 · 浮雕',position:[7.28,2.48,-25.4],target:[8.68,2.41,-25.12]},
  {id:'mat-paving',name:'水街石板路',subtitle:'青石 · 磨损与苔藓',position:[6,1.2,7.8],target:[4,.02,9]},
  {id:'mat-timber',name:'享堂梁柱',subtitle:'木纹 · 风化色差',position:[1.2,3.7,-24.9],target:[0,6.15,-22.5]},
] as const satisfies readonly {id:string;name:string;subtitle:string;position:Vec3;target:Vec3}[]

