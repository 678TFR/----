# 龙川·宗祠纪 | 天气与采光 V0.8

## 独立离线平台 · 流畅度优化

按用户反馈原位更新 [打开胡氏宗祠.html](宗祠独立交互平台/打开胡氏宗祠.html)。默认流畅档，利用 Meshopt 为 311 个高面数构件生成轻量索引，复用原顶点、材质和构件 ID；主体三角面从 3,608,820 减至 1,632,972（约 54.7%）。实时档在远景或操作时使用轻量索引，停稳后的近景自动还原完整索引；高画质及电影预览始终完整精度。精确重复构件实例化、共享材质更新去重、低档雨滴动画 30 Hz、移动时推迟湿润反射探针和低/实时景深计算，白天关闭夜灯光源。原七类天气、摄影和离线单文件功能沿用。

同一台本地 Edge、同一 960×600 视口测试，36 个 requestAnimationFrame 样本的中位间隔：旧默认实时旋转 50.0 ms（约 20 FPS），新默认流畅 16.7 ms（约 59.9 FPS）；同为流畅档旋转 33.3 → 16.7 ms（约 30 → 59.9 FPS）；实时旋转 50.0 → 33.4 ms（20 → 29.9 FPS）。雨天 rAF 间隔改善，流畅档雨滴更新上限仍为 30 Hz，rAF 频率不能直接视为雨滴渲染 FPS。两轮无浏览器错误，数据见 [性能原始结果](reports/standalone-hall/performance.json)，单文件由约 103 MiB 增至 106 MiB。新版另完成 file:// 浏览器验证，188 个原重复构件参与实例化，轻量/完整精度切换、七种天气、四档画质、图层、剖切、摄影及第一人称均通过，网页错误和 HTTP 请求均为零。见 [功能验证](reports/standalone-hall/check.json)。旧版可从 `versions/standalone-weather-before-optimization.html` 回退。构建命令仍为 `node scripts/build-standalone-hall.mjs`。


## 独立离线平台 · 天气、采光与电影摄影集成

原独立单文件 [打开胡氏宗祠.html](宗祠独立交互平台/打开胡氏宗祠.html) 已原位更新，仍为 1,056 个宗祠主体构件，约 103 MiB。复用 V0.8 七类天气、实际太阳方向计算、天空环境反射、湿润材质、动态降雨、夜间灯笼补光、室内采光与体积散射；四档实时画质及雨后高画质局部反射探针也已集成。摄影功能包含 24–200 mm 等效焦距、曝光、冷暖、摄影机高度、对焦与景深、画幅、预设与自定义轨迹及 JSON 导出，保留既有浏览、图层和剖切功能。

针对仅宗祠的 V0.11 子场景重新烘焙遮雨高度图（122,880 点）、473 个檐口滴水候选点和 27,755 个天空 / 一次反弹探针，数据保存在 `data/rendering/standalone/`，内嵌到独立 HTML。几何和材质仍沿用此前版本，截切时静态探针代表完整建筑，电影预览为实时渲染近似。

核心代码 `standalone/weather.ts` 与 `standalone/hall.ts`，重新生成探针可在 Blender 中执行 `blender/weather_exposure.py -- --standalone` 和 `blender/weather_probes.py -- --standalone`，打包命令 `node scripts/build-standalone-hall.mjs`。实际 Edge 从 file:// 打开，测试七种天气、四档画质、焦距、画幅、景深、运镜与原交互通过，浏览器错误与 HTTP 请求均为零。详见 [验证记录](reports/standalone-hall/check.json)、[雨天](reports/standalone-hall/rain.png)、[夜间](reports/standalone-hall/night.png)、[雨后](reports/standalone-hall/clearing.png)。


## 独立离线宗祠交互平台

已从 V0.11 区域模型派生单文件 [打开胡氏宗祠.html](宗祠独立交互平台/打开胡氏宗祠.html)，约 103 MiB，包含 1,056 个主体构件及内嵌 PBR 贴图、网格解码器和交互程序。周边环境、石狮和树木未进入此文件。直接双击 HTML 以现代浏览器打开，无需启动服务器。功能包括空间视角、旋转平移缩放、图层开关、俯视、灰模、剖切、构件选取、第一人称与截图。

源代码为 `standalone/hall.ts`、`standalone/hall.html`；重建命令 `node scripts/build-standalone-hall.mjs`。沿用原主体坐标、构件和低分辨率 PBR 材质贴图，以减少离线文件体积。原平台和此前模型作为既有成果保存。构建、TypeScript 检查、嵌入的四份 GLB 与源资产逐字节比较通过。实际 Edge 以 file:// 本地地址直接打开成功，执行门楼与享堂切换、屋顶隐藏、剖切、复位及第一人称操作，网页错误为 0，HTTP 请求为 0。见 [浏览器验证](reports/standalone-hall/check.json) 和 [总览截图](reports/standalone-hall/overview.png)。


## V0.11 · 石狮与树木移除（2026-12-22）

按用户指定，现行网页各画质区域 GLB 与新 Blender 总场景移除了 41 个对象（两尊石狮、前天井树、街边树及树冠、远山树林和合批园地植被）。独立低矮灌木、石质花台、建筑、道路、水系、地形及原坐标沿用。园地混合网格包含部分低植被及土块，因此这些随批次移除。石狮材质机位与界面标签已清理，释放石狮和街边树的原碰撞位置，花台仍有碰撞。现行构件登记为 1,246 个。

- 可编辑源场景：`blender/ancestral_hall/Longchuan-v0.11.blend`（基于 V0.7 PBR 另存）。
- 现行实时模型：`assets/models/regions/`；移除清单：`data/architecture/removed-scene-parts.json`；重建执行 `node scripts/split-regions.mjs`、`node scripts/build-lite.mjs`、`npm.cmd run build`。
- 旧完整 GLB、V0.7 原 Blender 与以往阶段动画均作为历史版本保留。回退时使用 V0.10 增量包及旧清单前的代码，重新生成区域模型。
- 构建、各区域及轻量模型解码、ID 一致性、碰撞测试、Blender 重开均通过。已生成并检查 [总览](reports/remove-lions-trees/overview.png)、[正门](reports/remove-lions-trees/gate.png)、[前天井](reports/remove-lions-trees/court.png) 三张中性灰模截图。浏览器自动化因本机 Edge 无头启动失败未完成。
- 本次为用户指定的场景删减，沿用此前实景资料与原有模型。


## 宗祠一镜到底动画

从正门、石狮经前天井、享堂、后天井进入后进内部并回望，连续三次插值运镜。成片 [MP4](reports/walkthrough/Longchuan-one-take.mp4) 为逐帧渲染的 49 秒、1280×720、30 FPS 视频，1470 帧全部编码成功。详见 [验收记录](reports/walkthrough/README.md)。


## 宗祠主体生长动画

由原宗祠完整模型生成独立建筑组装动画，移除周边村落、水街、山体及植被，保留 1058 个主体构件。成片 [MP4](reports/growth/Longchuan-growth.mp4) 实际解码为 1280×720、约 15 秒，另存 [Blender 动画工程](reports/growth/Longchuan-growth.blend)。详见 [动画验收](reports/growth/README.md)。


## V0.10 性能优化

新增轻量外景派生网格和近景精细模型切换，默认流畅档，把初始外景网格从约 93.1 MB 降至 58.2 MB。低画质全景、门楼、享堂、移动航拍与步行实测中位帧率均约 60 FPS，门楼中画质约 30 FPS，电影档约 12 FPS。保留完整源模型、材质与既有交互，更新双击启动器 open-platform.cmd。具体测试环境、局限和数据见 [验收报告](reports/performance/README.md) 与 [结果](reports/performance/results.json)。


## V0.9 · 摄影、漫游与质量验收（2026-12-21）

详见 [最终阶段验收](reports/final/README.md)、[九张实机图册](reports/final/index.html)、[浏览器实测](reports/final/web-check.json)。新增 [本地启动脚本](start-local.cmd)、[摄影轨迹](data/rendering/camera-tracks.json)、[区域实时 GLB](assets/models/regions/)、[实例与区域拆分脚本](scripts/split-regions.mjs) 和合法全景手动标定入口。原 V0.6 完整 GLB、V0.7 Blender/PBR、V0.8 动态天气及电影母版保留。网格精度与实景证据限制沿用既有记录，未部署。

摄影设置包含 24–200mm 等效焦距、曝光、高度、景深、画幅、对焦距离、摄影关键帧与预设轨迹。延用原地标、剖切、屋顶、图层和步行区域，增加独立厅堂、构件近看、固定摄影和自动导览。区域按需加载、环境 LOD、静态合批、实例化与四档画质已在本地实现。已发现的屋顶、木石雕、内部细节、环境配准及色彩差异记录于验收报告。全景网页需要单独许可，未取得真实标定机位，当前只能提供本地导入、坐标/朝向标定与照片近似对照。


V0.9 最终本地验收通过：9 张实际 WebGL 图、浏览器错误 0、五个区域 GLB 请求成功、测试全景坐标标定和 2.39:1 画幅及 100mm 焦距验证通过。低档实测帧间隔中位数 50.0 ms，电影预览 116.6 ms（960×600、本机 Edge 无头，无法代表其他设备）。详见 [原始记录](reports/final/web-check.json) 与 [增量回退包](versions/interaction-v0.9.zip)。

## V0.8 · 动态天气、室内采光与电影渲染（2026-12-21）

已保存[最终 35 图对照](reports/rendering/comparison.jpg)、[高画质帧间隔](reports/rendering/high-performance.json)与 [V0.8 增量回退包](versions/rendering-v0.8.zip)。恢复依赖原 V0.6、V0.7 阶段包。夜间木雕暗部偏深，本机正门实时档约 20 FPS。详见[续接记录](RECOVERY.md)。

当前网页使用 V0.6 GLB 与 V0.7 PBR，天气、太阳和摄影后期独立配置。入口为右侧「天气与采光」。[阶段说明与命令](reports/rendering/README.md) · [五机位对照](reports/rendering/index.html) · [Blender 电影场景](reports/rendering/Longchuan-v0.8-cinema.blend) · [参考来源](references/lighting/README.md)。

复用完整建筑几何；新数据位于 data/rendering，渲染组件位于 src/components/Scene.tsx、Rain.tsx、src/model/atmosphere.ts 和 sky.ts。离线镜头由 blender/weather_film.py 从 V0.7 母版生成，建筑采光与遮雨采样可用 blender/weather_probes.py、weather_exposure.py 重现。两处天井、仪门、享堂及木雕遮挡按现有模型计算。太阳朝向依赖模型北轴，月光、灯具亮度、间接光和积水范围均含近似。


## 当前状态 · V0.7 PBR 材质阶段已结束（2026-12-20）

当前网页使用 V0.6 原 GLB 和 V0.7 外置 PBR 材质；[可编辑 Blender 材质总场景](blender/ancestral_hall/Longchuan-v0.7-pbr.blend)使用 21 个材质变体及 43 张打包图像。1,287 节点、5,174,556 三角面，模型网格、布局、坐标、ID、图层、碰撞保持原几何基准。

完成 7 类 Poly Haven CC0 材质的下载校验，核心 2K、环境远景 512。白墙暖灰白、黛瓦深青灰、老木深棕、石材青灰灰褐，粗糙度、法线、AO 与 Height 微凸凹独立。木材高度由原图派生，青瓦提取瓦面纹素减少实体瓦缝重复。中性日光下六类材质特写及灰模切换通过实际浏览器验证，Blender 双次重开摘要相同，构建和模型校验通过。已有实景资料只能进行近似视觉校色，缺现场颜色测量与逐件原物照片，低端性能未测。未部署。

[验收报告](reports/materials/README.md) · [六类对照](reports/materials/compare.html) · [来源和授权](references/materials/README.md) · [回退与交接](HANDOFF.md)。

## 历史状态 · V0.6 村落环境阶段已结束（2026-12-20）

当前模型为 [V0.6 GLB](assets/models/longchuan-detail-v0.6.glb)，源场景为 [Longchuan-v0.6.blend](blender/ancestral_hall/Longchuan-v0.6.blend)。总场景 1,287 节点、5,174,556 三角面、104,541,640 字节。环境分类 228 节点，包含 315 个推定民居外壳，67 栋有距离切换细节。保留 1,059 个 V0.5 非环境构件的 ID 与位置。步行范围为门前双岸和近两桥。

构建、模型解码、碰撞采样与 Edge 本地交互通过，截图和对照见[环境验收](reports/environment/README.md)。未部署，低端设备帧率未测。OSM 未提供逐栋房屋轮廓，仍缺可配准正射与授权全景。桥型、宅界、局部配准和树位不能当作测绘数据。关键路径、回退及下一阶段接手事项见[交接](HANDOFF.md)，来源见[地理索引](data/geospatial/README.md)和[影像索引](references/surroundings/README.md)。下一阶段尚未开始。

## 历史状态 · V0.5 室内研究版已结束

- 当时加载 assets/models/longchuan-detail-v0.5.glb，完整场景为 blender/ancestral_hall/Longchuan.blend。沿用 V0.4 外观，更新 interior、wood_carvings、stone_carvings 三类。此前 V0.4 模型与代码可由 181186a 回退。下文旧版统计、路径和待办仅作历史记录。
- [验收与重建](reports/interior/README.md) · [实拍对照](reports/interior/compare.html) · [资料与授权](references/缓存记录.md)。新增 blender/interior.py、interior_views.py、interior_pano.py，入口仍为 blender/build.py。实拍附件仅供内部参考。网页材质用顶点色及轻量程序木纹。交互说明见 src/model/detail.ts，碰撞在 src/config/camera.ts。
- 已补月梁、梁架、横披、柱础、侧门、祭龛前框、供案与寝楼下层推定构架。重点保留通行和形体，雕花仅示意。寝楼上层未开放，厢房和后进尺寸、供案位置、匾额书迹、逐根柱梁和砖雕仍需资料。未取得有许可的真实室内全景。
- 模型 1,419 节点，4,617,612 三角面，87,698,208 字节。构建、Meshopt 解码、登记及中轴、侧廊和厢房通行检查通过。7 张模型全景、15 张灰模及网页截图在 reports/interior/。无部署。低端设备性能未实测。


## 历史记录 · 2026-12-19 V0.4 外观研究版已结束

本阶段成果 Git 提交为 `181186a`。当时的[实时模型](assets/models/longchuan-detail-v0.4.glb)现为历史资产，[Blender 总场景](blender/ancestral_hall/Longchuan.blend)已更新至 V0.5。本轮调整门楼层檐、青瓦、压顶、白灰墙、仪门、台基和双狮，保留原构件定位。第一人称隐藏中央彩绘门扇以保持通行。原版本记录保留在下方。

[对照报告及 15 张截图](reports/exterior/README.md) 记录核验范围、引用许可和缺口。1342 节点、4465556 三角面、81.63 MB。构建、九类 GLB、碰撞采样、Edge 交互通过。未核准全侧墙、北立面、石狮实物细节和雕刻图案，未测低端性能。源程序为 blender/build.py 和 blender/exterior.py，按原管线生成后执行 pack:detail、split-detail、verify:detail。外观截图用 D:/Blender/blender.exe -b --python blender/exterior_views.py。新旧模型共用登记文件路径，回退请连同代码与登记表使用 geometry-v0.3。

## V0.4 阶段封存说明

本轮验收包括 10 张 Blender 检查图、5 张真实网页截图，九类 GLB 解码及节点核对、碰撞采样和 Edge 交互。原有 1,323 项登记均保持一致，新增 19 项；最终浏览器无请求错误。具体文件和历史版本见 [HANDOFF.md](HANDOFF.md)，未完成事项见 [PROGRESS.md](PROGRESS.md)。本次阶段收尾仅整理文档。

## V0.3 历史记录

2026-12-19 · Windows 本地开发 · Blender 5.3 · Git 起点 48e6478，当前基准标签 geometry-v0.3。初次检查时根目录没有状态文件和 Blender 源文件。原白模 GLB、布局及 2024 项配置保留供回退。当前为可检查的几何迭代，未通过测绘级、文物级或电影特写终验。

## 打开与验收

- [完整 Blender 场景](blender/ancestral_hall/Longchuan.blend) 以米计，原点在门楼中轴前沿地面，X 东、Y 北、Z 上。Three.js 使用 (X, Z, −Y)。[实时模型](assets/models/longchuan-detail-v0.3.glb) 需支持 EXT_meshopt_compression 的加载器。项目内置解码，本地 npm run dev 即可打开。无外部模型服务。
- [构件索引](data/architecture/detail-registry.json) 以 id 标识对象，source 对应旧构件或所属构件。屋面、雕刻和铺装按组装配，单瓦和单片叶无独立交互 ID。原有空间、地标与操作框架沿用。版本、构件计数、信息卡避让及碰撞区已更新。
- [Blender 总览图册](reports/geometry.jpg) · [50 张原图](reports/refined-views/) · [实时截图](reports/web.jpg)。01–18 为整体与局部机位，其余是东西狮、门扇、柱础、梁托、树、墙、屋面各四视角。使用 Workbench 灰阶工作室照明、阴影和凹凸检查，未烘焙材质。没有同角度实景的图只检查几何。
- npm run build 通过，Vite 提示主包超过 500 kB。npm run verify:detail 用 Three.js 解码 1323 个对象，核验登记坐标、图层和有限包围球。3007068 个三角形，53556308 字节。九份分类 GLB 均独立加载核对节点数。
- 测试按 0.1 m 间隔采样中轴及享堂两侧通道，并检查石狮、屏扇、柱、供桌阻挡。Edge 无头测试已运行总览、隐藏屋顶、剖切、前天井第一人称 W 移动、点击选取、航拍模式和复位。控制台另有单条 404，未定位请求，模型请求为 200。未逐面验证碰撞、法线和穿插，未测低端设备帧率。约 301 万三角形依然较重。

## 实景依据和修正

沿用[第一阶段索引](reports/02_参考资料清单.md)及 references 中的照片。下列网页只参考公开描述，图像再用权限未确认，未复制付费内容或下载未经许可模型。新附图均限本地设计参考，未作为测绘证据。

|对象|证据与处理|未解决|
|---|---|---|
|仪门及石狮|U01/U02、W06 正立面和 W12 门神石鼓近景。[合工大资料](https://ctjzwh.hfut.edu.cn/2023/1029/c14323a297296/page.htm)记载仪门与边门间石狮。取消临水台阶外原球体占位。两狮暂放 Blender (±3.2,1.68,0.95)，用附件 1 多视角造型研究卷鬃、眉、鼻、牙、尾爪、胸饰和分层台座，分别调整头偏、前臂和卷向，二次加密鬃毛与侧纹。|[摄影检索线索](https://dp.pconline.com.cn/photo/2500668.html)不能建立左右实物各自的正侧背特写对应。未取得授权扫描。原件数量、朝向、尺度、足下配物、铭纹及缺损待核。两狮共享程序化造型规则，未按实物独立雕刻。|
|门楼、马头墙和屋面|U01/U02、W07/08、U04 航拍。附件 2、4、5 用于瓦口和搭接工艺，3 和 6 重复，仅参考墙顶层次。保留原脊线参数，生成曲面瓦列、搭边、檐口滴水、瓦当、椽条、翘脊、多层压顶。修正盖瓦绕序及门楣格栅连接。|墙数、墙高、瓦距仍据白模，未取得逐面测图。部分屋脊相交、墙体收头、翼角与梁托需近景复核。远景瓦简化。|
|木雕和厅堂|[县文旅资料](https://www.cnjx.gov.cn/OpennessContent/show/2726792.html)确认东西序荷花，祭龛前百鹿。[人民网](https://travel.people.com.cn/n/2015/0519/c396293-27025350.html)述每侧十扇，合工大述共 22 扇，暂按每侧十扇，避开通道。附件 7 正面四幅荷叶构图、8 镂空工艺参考。叶脉、花瓣与镂空格心为网格。由 W07/W09/C02 补梁、柱础、梁箍、承托、寝楼搁栅及桌腿。二次调整屏扇避柱，补柱头连接。|四组构图有复用，未逐扇核准。格心直接构网留孔，未逐件布尔雕刻。梁托人物、百鹿、砖雕、匾文、祭龛和陈设未精确复原。柱梁总数未达文献逐根校核。寝楼上层、特祭祠、后院仍含推定。|
|树、道路、水街|W07/W10 前院与 U03–06 街巷，附件 9、10 为树形参考。沿用九处树位，分叉、根部、折叶独立构网，复查后把分枝和叶柄锚定到折线。预留 wind/rain 属性。台基、庭院、沿溪分板倒角、微高差、驳岸分砌，民居门窗与小檐外饰。|其余八处树位、树种、街屋及桥位均未测。未落实动态 LOD、远树实例、灌木及排水沟实位。铺装尺寸和磨耗为近似。远处民居仍是外壳。|

## 维护

blender 下九个目录各有同名 .blend 与 .glb。ancestral_hall 同名文件仅含基础围护，完整场景请打开 Longchuan.blend。源场景含石狮细分与轻微起伏、瓦片厚度和隔扇细分修改器。实时版去除渲染修改器，石狮减面并进行 Meshopt 压缩。源场景使用 Cycles 设置，尚未完成电影级灯光与材质调试。

以下 PowerShell 示例只重建木雕，复用其余分类源件并重组总场景。先保存手工修改副本，脚本会覆盖目标类别和汇总输出。省略类别会全量生成。验收脚本也可按文件名前缀只渲染指定视角。

```powershell
& D:\Blender\blender.exe -b --python-exit-code 1 --python blender/build.py -- wood_carvings
npm.cmd run pack:detail
node scripts/split-detail.mjs
npm.cmd run verify:detail
& D:\Blender\blender.exe -b --python-exit-code 1 --python blender/views.py -- door bracket 09 16
npm.cmd run build
# 若本机已安装 Playwright 且 Node 可解析该模块，可用 Edge 复验
node scripts/check-detail.mjs
```

下一轮优先取得仪门内两侧连续实拍、享堂东西序逐扇正摄、屋顶正射和侧剖资料，再核定差异。未引入付费 API、付费模型、部署或远端推送。

