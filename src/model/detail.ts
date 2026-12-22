import data from '../../data/architecture/environment-registry.json'
import removedParts from '../../data/architecture/removed-scene-parts.json'
import type { Layer, Vec3 } from '../config/scene'
const removed=new Set(removedParts)
export const allParts=(data as {id:string;layer:Layer;space:string;source:string;position:Vec3}[]).filter(p=>!removed.has(p.id))
export const partById=new Map(allParts.map(p=>[p.id,p]))
const county='https://www.cnjx.gov.cn/OpennessContent/show/2726792.html'
const school='https://ctjzwh.hfut.edu.cn/2023/1029/c14323a297296/page.htm'
const guide:[RegExp,string,string,string,string][]=[
 [/^ENV\.DEM/,'龙川山地','按 1 角秒高程采样，村内与河谷作平滑过渡。','Mapzen · AWS 高程数据','https://registry.opendata.aws/terrain-tiles/'],
 [/^ENV\./,'龙川水街与村落','溪流和桥位参考地图。桥型、宅界、檐高与树位为推定。','© OpenStreetMap contributors · ODbL','https://www.openstreetmap.org/copyright'],
 [/\.lotus\./,'荷花隔扇','上部花格透空，下部为实体浮雕。暂沿用每侧十扇，四组构图轮用。','I06、I07 · 合肥工业大学',school],
 [/\.plaque/,'宗祠匾','匾框和题字示意，字形、设色及悬挂高度待核。','绩溪县文保资料',county],
 [/\.drum|\.petals/,'金柱 · 八角柱础与莲瓣','八角石墩上承环列莲瓣，瓣数和剖面推定。','I07 · 享堂金柱',county],
 [/^M03\.carvings\.\d+$/,'享堂雕饰','后排裙板以鹿纹示意百鹿题材，未逐扇复原。','绩溪县文保资料',county],
 [/\.altar/,'供案与烛台','据照片提取曲腿、束腰、双烛台和碗形器。位置及数量暂定。','I07 · 享堂侧向实拍',county],
 [/\.exhibit/,'立式陈列屏','仅还原框架与支脚，未补写展文。','W11 · 门楼陈列','https://commons.wikimedia.org/wiki/File:Longchuan_Village,_2021-09-27_11.jpg'],
 [/\.moon|\.cross|\.purlin/,'月梁与檩枋','依据柱跨推定梁身弧度与承托尺度。','W07、W09 · 合肥工业大学',school],
 [/\.shrine/,'祭龛前隔扇','保留中央通行口，龛内陈设尚待实拍核准。','绩溪县文保资料',county],
 [/\.transom|\.sidewall/,'隔扇上槛与横披','按实拍分层，侧口通向推定厢房。','I07 · 合肥工业大学',school],
 [/^[EW]02/,'厢房 · 推断区域','保留侧门和基础围护，天花彩绘与分间未核。','绩溪县文保资料',county],
 [/^M05/,'寝楼 · 推断区域','上下两层有文献依据。下层梁架、墙面与旧案占位均待核。','绩溪县文保资料',county],
 [/\.corbel|\.truss|\.ridge|\.joinery|\.backtie|\.backpost/,'享堂梁架与承托','仰视照片用于判断叠置关系，梁位及截面未实测。','W09 · 梁架实拍','https://commons.wikimedia.org/wiki/File:Longchuan_Village,_2021-09-27_09.jpg'],
 [/^M03\.timber/,'享堂柱梁','保留明间减柱和四根金柱，具体柱网待测。','绩溪县文保资料',county],
 [/^(E01|W01|M04E|M04W)/,'廊庑构件','前院两列方石柱，后院尺度和分跨推定。','W10 · 合肥工业大学',school],
 [/^M01\.entry|^M01\.paint/,'仪门与门扇','中央门扇在第一人称下隐去，保留通行。','W12 · 仪门实拍','https://commons.wikimedia.org/wiki/File:Longchuan_Village,_2021-09-27_12.jpg']
]
export function partNote(id:string){
  const row=guide.find(([pattern])=>pattern.test(id))
  return row && {title:row[1],detail:row[2],reference:row[3],url:row[4]}
}
