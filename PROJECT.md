# 龙川·宗祠纪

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

当前网页使用 V0.6 GLB 与 V0.7 PBR，天气、太阳和摄影后期独立配置。入口为右侧「天气与采光」。[阶段说明与命令](reports/rendering/README.md) · [五机位对照](reports/rendering/index.html) · [Blender 电影场景](reports/rendering/Longchuan-v0.8-cinema.blend) · [参考来源](references/lighting/README.md)。

复用完整建筑几何；新数据位于 data/rendering，渲染组件位于 src/components/Scene.tsx、Rain.tsx、src/model/atmosphere.ts 和 sky.ts。离线镜头由 blender/weather_film.py 从 V0.7 母版生成，建筑采光与遮雨采样可用 blender/weather_probes.py、weather_exposure.py 重现。两处天井、仪门、享堂及木雕遮挡按现有模型计算。太阳朝向依赖模型北轴，月光、灯具亮度、间接光和积水范围均含近似。


## 当前基准 · V0.7 PBR 材质阶段已结束（2026-12-20）

基于现有 V0.6 1,287 节点、5,174,556 三角面，独立完成白灰墙、黛瓦、老木材、青灰石材、砖石、泥土和苔藓 PBR。网页继续加载 [V0.6 原始 GLB](assets/models/longchuan-detail-v0.6.glb)，在 [pbr.ts](src/model/pbr.ts) 中依据原构件及顶点色实施米制三向投影。可编辑材质总场景为 [Longchuan-v0.7-pbr.blend](blender/ancestral_hall/Longchuan-v0.7-pbr.blend)，所有网格顶点、拓扑、构件变换和元数据摘要与 V0.6 相同。源场景和分类资产继续作为几何基准。

本地 7 类 CC0 原始贴图、独立五类通道以及近景 2K 和远景 512 版本保存在 `assets/materials/pbr/`。独立材质参数 [pbr-settings.json](data/architecture/pbr-settings.json)，贴图索引 [pbr-textures.json](data/architecture/pbr-textures.json)。网页、Blender 均为 AgX 中性日光检查，支持六类特写与灰模切换。下载、色彩估计与授权详见[材质来源](references/materials/README.md)。

[材质验收](reports/materials/README.md) · [参考对照](reports/materials/compare.html) · [交接](HANDOFF.md)。本阶段验证了构建、原 GLB 解码、碰撞采样、Blender 重开及实际 Edge 材质切换与主要交互。未部署，未进入动态天气和电影光影阶段。下阶段按用户指定执行。

## 历史基准 · V0.6 村落环境阶段已结束（2026-12-20）

项目当前网页加载 [V0.6 GLB](assets/models/longchuan-detail-v0.6.glb)，可编辑总场景为 [Longchuan-v0.6.blend](blender/ancestral_hall/Longchuan-v0.6.blend)。[environment.py](blender/environment.py)读取 V0.5 母版并重建环境分类。现有主体构件 ID 与位置保留，新增龙川水街、桥梁、315 个推定民居外壳、植被与 DEM 远景，以及三处环境地标。地形远裁剪 3400 米，雾距 55–2430 米。未部署。

阶段成果、验证与缺口见[进度](PROGRESS.md)及[环境验收](reports/environment/README.md)。[地理索引](data/geospatial/README.md)记录 OSM、DEM 和模型配准，[影像索引](references/surroundings/README.md)记录照片及使用条件。逐宅位置、支巷、桥型和植被仍为推定。下一阶段只按用户后续指定范围执行。以下为历史阶段记录。

## 历史基准 · V0.5 室内研究版

- 当时加载 assets/models/longchuan-detail-v0.5.glb，完整场景为 blender/ancestral_hall/Longchuan.blend。沿用 V0.4 外观，更新 interior、wood_carvings、stone_carvings 三类。此前 V0.4 模型与代码可由 181186a 回退。下文旧版统计、路径和待办仅作历史记录。
- [验收与重建](reports/interior/README.md) · [实拍对照](reports/interior/compare.html) · [资料与授权](references/缓存记录.md)。新增 blender/interior.py、interior_views.py、interior_pano.py，入口仍为 blender/build.py。实拍附件仅供内部参考。网页材质用顶点色及轻量程序木纹。交互说明见 src/model/detail.ts，碰撞在 src/config/camera.ts。
- 已补月梁、梁架、横披、柱础、侧门、祭龛前框、供案与寝楼下层推定构架。重点保留通行和形体，雕花仅示意。寝楼上层未开放，厢房和后进尺寸、供案位置、匾额书迹、逐根柱梁和砖雕仍需资料。未取得有许可的真实室内全景。
- 模型 1,419 节点，4,617,612 三角面，87,698,208 字节。构建、Meshopt 解码、登记及中轴、侧廊和厢房通行检查通过。7 张模型全景、15 张灰模及网页截图在 reports/interior/。无部署。低端设备性能未实测。


## 2026-12-19 · V0.4 外观研究版已结束

本阶段成果 Git 提交为 `181186a`，下一阶段等待用户指定。当前入口为 [实时模型](assets/models/longchuan-detail-v0.4.glb) 和 [Blender 总场景](blender/ancestral_hall/Longchuan.blend)。本轮调整门楼层檐、青瓦、压顶、白灰墙、仪门、台基和双狮，保留原构件定位。第一人称隐藏中央彩绘门扇以保持通行。原版本记录保留在下方。

[对照报告及 15 张截图](reports/exterior/README.md) 记录核验范围、引用许可和缺口。1342 节点、4465556 三角面、81.63 MB。构建、九类 GLB、碰撞采样、Edge 交互通过。未核准全侧墙、北立面、石狮实物细节和雕刻图案，未测低端性能。源程序为 blender/build.py 和 blender/exterior.py，按原管线生成后执行 pack:detail、split-detail、verify:detail。外观截图用 D:/Blender/blender.exe -b --python blender/exterior_views.py。新旧模型共用登记文件路径，回退请连同代码与登记表使用 geometry-v0.3。

## 项目概况与现行架构

**Longchuan Ancestral Hall Digital Heritage**

以安徽省绩溪县龙川胡氏宗祠为原型，在 Windows 本地建立可浏览、可漫游、可持续精细化的三维数字文化遗产平台。目标涵盖主体宗祠、真实空间关系、水街与徽派民居、可编辑建筑构件，以及后续真实 PBR 材质、动态天气、电影级光影。当前已形成 V0.4 外观研究基准，实景测绘与最终渲染仍待完善。

## 技术栈

- React 19、TypeScript 5.9、Vite 7、Three.js 0.181、React Three Fiber 9、Drei 10、Zustand 5。
- Blender 5.3（本机 D:\Blender\blender.exe）、Blender Python 网格及曲线建模。
- GLB/glTF、Meshopt 0.22 压缩与本地解码。源模型兼顾后续 Cycles 渲染。
- Node/npm 本地构建，PowerShell 操作，Git 版本管理。当前 package.json 版本 0.3.0。

## 目录结构

| 路径 | 用途 |
|---|---|
| src/components/ | Building 实时模型、Scene 场景、CameraRig 摄影机 |
| src/config/ | 场景、地标、漫游碰撞、材质历史配置、灯光及天气 |
| src/model/ | V0.2 程序式几何配置和 当前 detail 构件登记 |
| src/App.tsx、src/style.css、src/store.ts | 现有界面与交互状态 |
| blender/ | 建模脚本及九类可编辑源模型、分类 GLB |
| assets/models/ | V0.2 白模、V0.3 历史 GLB 和 V0.4 实时完整 GLB |
| data/architecture/ | 布局及证据状态、旧白模参数、当前构件登记 |
| data/geospatial/ | 地理数据及来源说明 |
| references/ | 实景参考资源与缓存记录 |
| reports/ | 建筑分析、资料索引、布局图、验收报告、截图 |
| scripts/ | 旧版导出、实时压缩、拆分、校验与浏览器验收 |
| dist/、node_modules/ | 本地生成目录 |

九类 Blender 资产为 ancestral_hall、stone_lions、horse_head_walls、roof_tiles、wood_carvings、stone_carvings、interior、vegetation、surroundings。各目录含同名 blend 与 GLB，完整场景另见 ancestral_hall/Longchuan.blend。

## 设计与模型参数

遵循 [AGENTS.md](AGENTS.md) 的实景检索、建模和视觉规范。建筑坐北朝南，中轴为门楼→前天井→享堂→后天井→寝楼，东西廊庑、厢房以及东侧特祭祠候选体块；水街、桥、驳岸、邻近民居和植被按现有研究布局。

统一米制，门楼中轴前沿地面为局部原点。Blender X 东、Y 北、Z 上，Three.js 为 X 东、Y 上、-Z 北，转换 (x,y,z)→(x,z,-y)。

下表为当前场景参数，尺寸有文献支持或模型推定，不能用于文保测绘。背面、侧房、特祭祠精确边界仍未核准。

| 空间 | Three.js Z 前沿/后沿 (m) | 宽度/地面高 (m) | 檐/脊高 (m) |
|---|---:|---:|---:|
| M01 门楼 | 0 / -8 | 22 / 0.95 | 5.7 / 10.5 |
| M02 前天井 | -8 / -22 | 13 / 0.95 | 露天 |
| M03 享堂 | -22 / -39 | 22 / 1.55 | 6.85 / 9.3 |
| M04 后天井 | -39 / -44 | 13 / 1.55 | 露天 |
| M05 寝楼 | -44 / -54 | 22 / 1.85 | 7.8 / 10.2 |
| M06 特祭祠候选 | -29 / -47 | 7 / 1.2 | 推定体块 |

文献报告建筑面积 1564 m²，占地资料存在 1729 / 1271 / 1700 m² 差异，未统一。坐向有文献依据，精确方位角未知。石狮候选坐标 Blender (±3.2,1.68,0.95)，享堂荷花隔扇暂每侧十扇，依据有差异的公开资料。九处植被沿用白模位置，前天井树池照片可见。

完整精细建模参数与构件坐标由 data/architecture/layout.json、white-model-v0.2.json、detail-registry.json、src/config/scene.ts、src/config/camera.ts、blender/build.py 及源 .blend 保存，后续直接读取这些文件。相机默认 FOV 48°、近裁剪 0.08 m、远裁剪 350 m、眼高 1.65 m、步行 3.2 m/s、航拍 12 m/s；剖切默认 X=1.2 m。灰模天空 #e7e4da，雾距 115–260 m，环境光 0.68、半球光 0.85、太阳光 2.25，阴影图 2048，天气 clear 且禁用动态效果。V0.4 实时网格含灰阶与外观顶点色，相关代码见 blender/exterior.py、scripts/pack-detail.mjs。

最新完成状态见 [PROGRESS.md](PROGRESS.md)，继续开发入口见 [HANDOFF.md](HANDOFF.md)。

