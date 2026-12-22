# 新聊天开发交接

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


## 当前阶段交接 · V0.10 性能优化

本阶段已结束。浏览器入口为 [open-platform.cmd](open-platform.cmd)，由 [serve-local.mjs](scripts/serve-local.mjs)提供本地静态服务并自动选择空闲端口。当前 dist 为已构建的本地运行文件。没有进行部署。

关键代码与资产路径如下。

| 路径 | 作用 |
|---|---|
| [src/components/Building.tsx](src/components/Building.tsx) | 轻量/完整区域网格切换、按空间加载、构件显隐与实例选择 |
| [src/components/Scene.tsx](src/components/Scene.tsx)、[src/config/weather.ts](src/config/weather.ts)、[src/model/pbr.ts](src/model/pbr.ts) | 画质、阴影、环境与材质纹理配置 |
| [scripts/build-lite.mjs](scripts/build-lite.mjs) | 从现有区域 GLB 重建低面数派生资产 |
| [assets/models/regions/core-lite.glb](assets/models/regions/core-lite.glb)、[assets/models/regions/environment-lite.glb](assets/models/regions/environment-lite.glb) | 默认初始加载网格，合计 58,240,688 字节 |
| [assets/models/regions/core.glb](assets/models/regions/core.glb)、[assets/models/regions/environment.glb](assets/models/regions/environment.glb) | 精细观察所用区域网格 |
| [assets/models/longchuan-detail-v0.6.glb](assets/models/longchuan-detail-v0.6.glb)、[blender/ancestral_hall/Longchuan-v0.7-pbr.blend](blender/ancestral_hall/Longchuan-v0.7-pbr.blend) | 完整实时模型与可编辑材质源场景 |
| [reports/performance/results.json](reports/performance/results.json)、[scripts/check-performance.mjs](scripts/check-performance.mjs) | 本机浏览器帧间隔原始记录及复测脚本 |
| [versions/performance-v0.10.zip](versions/performance-v0.10.zip) | V0.10 增量回退包，依赖更早阶段资产 |

复测结果与限制见[阶段验收](reports/performance/README.md)。高画质、电影预览在原测机位约 12 FPS，低画质会降低远景细节。启动计时只覆盖本次页面导航至网络空闲，不代表关机重启后的冷启动。后续若需继续优化，先取得用户指定范围，检查当前工作树和完整模型、分类 Blender 源及版本包，再复测近景模型切换、各厅堂漫游、图层与剖切。不得覆盖现有未提交工作或将派生轻量网格当成新的建模母版。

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

## V0.8 · 动态天气、室内采光与电影渲染交接（2026-12-21）

本阶段已结束。当前网页复用 `assets/models/longchuan-detail-v0.6.glb` 和 V0.7 本地 PBR 贴图，右侧「天气与采光」提供七种天气、日期时间、太阳高度和方位、实时及高画质模式、冷暖和景深调节。电影模式导出镜头 JSON，`blender/weather_film.py` 从 `blender/ancestral_hall/Longchuan-v0.7-pbr.blend` 生成独立 Cycles 场景。建筑几何摘要与 V0.7 一致。

| 关键路径 | 用途 |
|---|---|
| `src/config/lighting.ts`、`src/config/weather.ts` | 太阳方向和七种天气参数 |
| `src/components/Scene.tsx`、`src/components/Rain.tsx`、`src/components/WeatherControls.tsx` | 场景光影、降雨和控制界面 |
| `src/model/atmosphere.ts`、`src/model/sky.ts`、`src/components/Building.tsx` | 遮雨采光、天空、湿润材质与散射着色 |
| `data/rendering/`、`blender/weather_exposure.py`、`blender/weather_probes.py` | 屋面高度、452 个檐口候选点和 27,755 个采光探针；仅在相关几何改变后重新烘焙 |
| `blender/weather_film.py`、`reports/rendering/shot.json` | 浏览器镜头导出与 Cycles 生成入口 |
| [五机位七天气图册](reports/rendering/index.html)、[Cycles 场景](reports/rendering/Longchuan-v0.8-cinema.blend)、[成片](reports/rendering/Longchuan-v0.8-cinema.png) | 本阶段视觉成果 |
| [阶段报告](reports/rendering/README.md)、[参考索引](references/lighting/README.md)、[V0.8 增量包](versions/rendering-v0.8.zip) | 验收、资料和回退；增量包依赖 V0.6 与 V0.7 |

网页构建和原模型校验通过，Edge 导出 35 张图且浏览器错误为 0，图层、剖切、灰模、步行、复位及景深已测。Cycles 文件重开后原 1,287 个网格与 V0.7 几何摘要相同，45 张图像已打包。具体数据见 `reports/rendering/web-check.json`、`cycles-check.json`、`physical-check.json`、`baselines.json` 和 `high-performance.json`。

未完成现场照度、精确朝向、月相、灯具功率、逐窗采光及积水深度核准。夜间享堂和木雕暗部较深，木雕孔洞光束尚未逐处动态核验。本机正门 800 × 504 视口实时档约 20 FPS，高画质晴天约 15 FPS、雨天约 12 FPS，低端设备未验证。静态探针及遮雨图代表完整建筑，剖切或隐藏图层后仍按原建筑采样。后续按用户指定阶段处理对应问题，先读本文件、`PROGRESS.md`、阶段报告和 Git 状态，保留已确认的模型、材质、坐标与交互。未部署。


## 当前交接基准 · V0.7 PBR 材质阶段已结束（2026-12-20）

本阶段仅材质和中性日光检查。V0.6 GLB、原分类模型、布局、ID、图层、碰撞及地标保持既有几何。新 Blender 完整材质场景 `Longchuan-v0.7-pbr.blend` 已验证重开。网页使用现有 GLB 和外置贴图，由三向投影实现实时 PBR，避免为无 UV 的原模型修改网格。未生成 UV 烘焙的独立 PBR GLB。所有高度仅参与微凸凹，无真实位移。后续按用户指定阶段启动，不重复下载、重建或调色。

| 关键路径 | 用途 |
|---|---|
| [V0.7 Blender 材质场景](blender/ancestral_hall/Longchuan-v0.7-pbr.blend) | 可编辑母版，21 个 PBR 节点材质、43 张打包图像、AgX 检查环境 |
| [V0.6 原 Blender](blender/ancestral_hall/Longchuan-v0.6.blend) · [原实时 GLB](assets/models/longchuan-detail-v0.6.glb) | 原几何基准、网页载入资产、后续几何或回退使用 |
| [PBR 材质配置](data/architecture/pbr-settings.json) · [贴图配置](data/architecture/pbr-textures.json) | 材质基色情况、米制尺度、粗糙、法线、AO、Height 参数及派生图索引 |
| [网页材质](src/model/pbr.ts) · [Building](src/components/Building.tsx) · [Scene](src/components/Scene.tsx) | PBR 三向投影、远近贴图、原顶点色、材质/灰模切换、日光配置 |
| [Blender 材质应用](blender/materials.py) · [检查机位](blender/material_views.py) | 从原 V0.6 源读取并重建材质节点、重开验证及截图 |
| [下载脚本](scripts/fetch-pbr.py) · [派生脚本](scripts/prepare-pbr.py) · [浏览器验收](scripts/check-pbr.mjs) | 原图下载及 MD5 检查、派生贴图；实际 Edge 验收 |
| [材质来源](references/materials/README.md) · [验收报告](reports/materials/README.md) · [六类对照](reports/materials/compare.html) | 来源授权、实景比对、验证及已知缺口 |
| [V0.6 阶段包](versions/environment-v0.6.zip) · [V0.7 增量阶段包](versions/materials-v0.7.zip) | 可回退版本，V0.7 增量包依赖已有 V0.6 几何基准 |

验证数据：1,287 节点、5,174,556 三角面；Blender 3,012,451 顶点与 2,468,732 多边形。保存前后及重开后 SHA-256 `4e91d532c207f7a4a6fcb86b61a0fb383b7c694b80faa3e8029ace114a5d6976` 相同。原 GLB SHA-256 `4a88143db49b50b5789ce70bc3a8ea9e3c27aa2685c8e15453239cb024480f8d`。见 [几何摘要](reports/materials/geometry-invariance.json)。

本地命令（已下载资源无需联网）：

```powershell
npm.cmd run dev
npm.cmd run build
npm.cmd run verify:detail
& D:\Blender\blender.exe -b --python-exit-code 1 --python blender/materials.py -- --verify
& D:\Blender\blender.exe -b --python-exit-code 1 --python blender/material_views.py
```

重建 V0.7 节点用 `& D:\Blender\blender.exe -b --python-exit-code 1 --python blender/materials.py`，会覆盖 V0.7 材质母版，不覆盖 V0.6。`scripts/prepare-pbr.py` 依赖 NumPy、Pillow；`scripts/check-pbr.mjs` 依赖 Playwright 及 Edge，当前可用 Codex Python/Node 本地运行时环境。用户附件仅作内部检查，不进入网页构建。材质颜色依据照片做视觉估计，真实石狮和木石部件色泽尚需现场校准，遗留几何待核项继续有效。低端帧率未测，未部署。后续灯光、天气、摄影机、美学以具体用户指令为准。

### 阶段收尾与接手注意事项

- 当前工作区包含此前 V0.5、V0.6 阶段留下的未提交更改及本阶段 V0.7 文件，尚未建立 Git 提交。接手时先核对 `git status`，避免把历史阶段改动误归入材质阶段。
- 材质缺口集中在现场色彩校准、石狮原物色泽、逐件木雕与墙面老化位置，以及低端设备性能。几何和环境推定项沿用历史交接记录，不能依据本阶段截图视为已核实。
- V0.7 的实际交付与验收以本节路径、`reports/materials/README.md` 和 `references/materials/README.md` 为准。新阶段须待用户指定范围后开始。

## 历史交接基准 · V0.6 村落环境阶段已结束（2026-12-20）

本阶段仅完成周边环境，保留 V0.5 主体精模的 1,059 个非环境构件 ID 和位置。已建水街、双岸步道及驳岸、近桥、315 个推定民居外壳、植被与 DEM 山体。近中景 67 栋有按距离切换的细节。网页新增水街、石拱桥、河谷地标。总场景 1,287 节点、5,174,556 三角面、104,541,640 字节。

### 关键文件与回退

| 路径 | 用途 |
|---|---|
| [Longchuan-v0.6.blend](blender/ancestral_hall/Longchuan-v0.6.blend)、[V0.6 GLB](assets/models/longchuan-detail-v0.6.glb) | 当前完整可编辑场景和网页实时模型 |
| [environment.blend](blender/environment/environment.blend)、[environment.glb](blender/environment/environment.glb) | 独立环境分类资产 |
| [environment.py](blender/environment.py)、[environment_views.py](blender/environment_views.py) | 环境生成入口与中性灰检查机位 |
| [site.py](scripts/site.py)、[site.osm](data/geospatial/site.osm)、[local.json](data/geospatial/local.json)、[envelopes.json](data/geospatial/envelopes.json) | 原始 OSM、局部配准与推定民居参数。DEM 和来源见[地理索引](data/geospatial/README.md) |
| [environment-registry.json](data/architecture/environment-registry.json)、[Building.tsx](src/components/Building.tsx)、[camera.ts](src/config/camera.ts) | 实时构件登记、环境图层与距离细节、近桥漫游与碰撞 |
| [环境验收](reports/environment/README.md)、[影像索引](references/surroundings/README.md) | 对照截图、授权状态、验证和已知缺口 |
| [V0.5 母版](blender/ancestral_hall/Longchuan.blend)、[环境前备份](versions/pre-environment.zip)、[V0.6 阶段包](versions/environment-v0.6.zip) | 母版与本地回退。阶段包依赖 V0.5 母版 |

### 验证与未完成事项

`npm.cmd run build`、`node scripts/verify-detail.mjs` 和 Edge 本地交互已通过。六张灰模、十三张网页截图见环境验收。未部署，低端设备帧率未测。OSM 未取得逐栋房屋轮廓，正射航拍和可合法处理的全景仍缺。桥型、逐宅位置、支巷、树位、局部配准、卵石铺装和部分院墙需继续核对，不能视为测绘数据。外围支巷仅供飞行观察。V0.5 的内部待核项仍有效。

### 下一阶段接手注意事项

先读 [环境验收](reports/environment/README.md)、[地理索引](data/geospatial/README.md)及 [AGENTS.md](AGENTS.md)，只执行用户指定阶段。环境构建读取 V0.5 母版 `Longchuan.blend`，输出 `Longchuan-v0.6.blend`，不要把母版当成 V0.6。`pack:detail`、`split-detail` 和 `verify:detail` 当前指向 V0.6，`split-detail` 只拆环境分类。保持 OSM 署名与授权记录，更新地理配准时同步核查桥位、漫游碰撞、地标和登记表。现有 V0.5/V0.6 工作区改动尚未提交，避免覆盖。下一阶段任务尚未开始。

## 历史基准 · V0.5 室内阶段已结束

- 当时网页加载 [V0.5 实时模型](assets/models/longchuan-detail-v0.5.glb)，完整可编辑场景为 [Longchuan.blend](blender/ancestral_hall/Longchuan.blend)。该阶段复用 V0.4 外观，只重建 `interior`、`wood_carvings`、`stone_carvings` 三类。V0.4 基准提交为 `181186a`。V0.5 的工作区改动尚未提交，已有 [本地增量备份](versions/interior-v0.5.zip)。
- 已补廊庑月梁、享堂梁架与后排承托、横披和花格、柱础、厢房侧门框、祭龛前框、供案及寝楼下层推定构架。木雕按本阶段约束只保留代表性实体细节。网页有轻量程序木纹及重点构件资料卡。
- 模型共 1,419 节点、4,617,612 三角面、87,698,208 字节。`npm.cmd run build`、`node scripts/verify-detail.mjs` 及 Edge 本地交互验收通过。7 张模型全景、15 张灰模近景和网页截图见 [室内验收](reports/interior/README.md)，照片配对见 [实拍对照](reports/interior/compare.html)。未部署，低端设备帧率未实测。

### 关键文件

| 路径 | 用途 |
|---|---|
| [blender/build.py](blender/build.py)、[blender/interior.py](blender/interior.py) | 分类生成入口与本阶段室内构件生成规则 |
| [blender/interior/interior.blend](blender/interior/interior.blend)、[blender/wood_carvings/wood_carvings.blend](blender/wood_carvings/wood_carvings.blend)、[blender/stone_carvings/stone_carvings.blend](blender/stone_carvings/stone_carvings.blend) | 三类独立可编辑源模型，对应 GLB 在同目录 |
| [data/architecture/detail-registry.json](data/architecture/detail-registry.json)、[src/model/detail.ts](src/model/detail.ts) | 构件登记与点击资料卡 |
| [src/config/camera.ts](src/config/camera.ts)、[src/config/scene.ts](src/config/scene.ts) | 漫游区域、碰撞、地标及地坪高度 |
| [blender/interior_views.py](blender/interior_views.py)、[blender/interior_pano.py](blender/interior_pano.py) | 近景与模型全景机位 |
| [references/缓存记录.md](references/缓存记录.md)、[reports/interior/README.md](reports/interior/README.md) | 来源、授权状态、验收结果与未核项 |

### 未完成与下一阶段注意事项

1. 厢房分间、后天井、寝楼下层梁位与陈设位置仍为推定。寝楼上层尚无可进入的实测结构，不据现有模型确认楼梯和房间用途。特祭祠仍是候选体块。
2. 享堂文献所载柱梁数量尚未逐根对应到模型。荷花隔扇数量、百鹿逐幅图案、匾额书迹、砖雕与祭龛内部需连续实拍或测绘补证。现有鹿纹、莲瓣和供案属示意。
3. 尚未取得有合法使用权限的室内 360° 全景。[对照页](reports/interior/compare.html)的相机视线仅近似，不能作为同机位测量依据。用户附件 I01、I02、I04 地点未核实，不据此增加陈设。沿用照片的授权和 W12 门神署名见资料索引。
4. 后续若获用户指定的新阶段，先读本文件、[进度](PROGRESS.md)、[项目状态](PROJECT_STATUS.md)和对应资料索引，检查 Git 状态。保持米制与既有朝向，分类更新时同步构件 ID、空间、图层、登记、碰撞和地标。重建分类会覆盖其 .blend、.glb 和总场景。
5. V0.5 约 87.7 MB、461.8 万三角面。低端设备帧率、动态 LOD、分级加载及近景穿插尚未完成验证。材质、真实光影与天气属于以后由用户指定的阶段。本次只整理文档，不启动后续开发。


## 历史交接 · V0.4 外观基准

- 项目根目录 `D:\codex建模交互\胡氏宗祠`，Windows 本地项目。
- V0.4 外观研究版已结束。成果 Git 提交 `181186a`，V0.3 回退标签 `geometry-v0.3`（`0f7eb2a`），V0.2 回退点 `48e6478`。
- 当时网页加载 1,342 节点的 V0.4 实时模型。该段以下为历史记录，当前文件与遗留事项以本文开头 V0.5 小节为准。外观证据见 [外观对照](reports/exterior/README.md)。
- 下一阶段尚未启动，范围以用户下一次指定为准。

## 关键文件

| 文件 | 用途 |
|---|---|
| [blender/ancestral_hall/Longchuan.blend](blender/ancestral_hall/Longchuan.blend) | 路径沿用，文件现为 V0.5 完整场景 |
| [assets/models/longchuan-detail-v0.4.glb](assets/models/longchuan-detail-v0.4.glb) | V0.4 历史 GLB，当前网页使用 V0.5 |
| assets/models/longchuan-detail-v0.3.glb、longchuan-white-v0.2.glb | 历史模型 |
| blender/ 下九个分类目录 | 分类 .blend、.glb，便于独立迭代 |
| [blender/build.py](blender/build.py)、[blender/exterior.py](blender/exterior.py) | 模型生成、外观细化实现 |
| [blender/exterior_views.py](blender/exterior_views.py)、blender/views.py | 外观、既有几何截图 |
| [data/architecture/layout.json](data/architecture/layout.json)、white-model-v0.2.json | 布局证据及基础参数 |
| [data/architecture/detail-registry.json](data/architecture/detail-registry.json) | 路径沿用，文件现为 V0.5 构件登记 |
| src/components/Building.tsx、src/model/detail.ts、src/store.ts | 模型加载、构件登记、图层、选取与交互 |
| src/config/scene.ts、src/config/camera.ts | 地标、布局、可行走区域、入口碰撞及地面高度 |
| src/config/materials.ts、lighting.ts、weather.ts | 既有材质、灯光和天气配置 |
| scripts/pack-detail.mjs、scripts/split-detail.mjs、scripts/verify-detail.mjs、scripts/check-detail.mjs | 压缩、拆分、模型及浏览器验收 |
| [reports/exterior/README.md](reports/exterior/README.md) | V0.4 模块对照、全部 15 张截图及许可说明 |
| [references/缓存记录.md](references/缓存记录.md)、[reports/02_参考资料清单.md](reports/02_参考资料清单.md) | 实景照片路径、来源、用途、授权与地点核验 |
| reports/geometry.jpg、reports/refined-views/、reports/web.jpg | V0.3 历史验收图 |
| [PROJECT.md](PROJECT.md)、[PROJECT_STATUS.md](PROJECT_STATUS.md) | 项目架构、坐标参数和阶段记录 |

## V0.4 历史交接注意事项

1. 开始前读取 AGENTS.md、PROJECT.md、PROGRESS.md、HANDOFF.md、PROJECT_STATUS.md 和本阶段资料索引，并核对 Git 状态。继续使用现有项目、模型和分类管线。
2. 优先复用已缓存实景图，只补检用户指定阶段缺失的参考。U08 的地点尚未核实，只适合作为压顶工艺参考。W12 门神的改编采色依 CC BY-SA 4.0，保留 Siyuwj 署名及许可链接。其他来源按缓存记录的授权条件使用。
3. 统一米制。Blender X 东、Y 北、Z 上，Three.js X 东、Y 上、−Z 北。更新模型时同步构件 ID、空间、图层、世界位置、登记、碰撞及地标，保留已有中轴和各进空间关系。
4. 第一人称模式当前隐去中央彩绘门扇以保证入口通行。未来若实现实体开门，应同步碰撞及门神随门运动关系，并复测入口和前天井。
5. 分类重建会覆盖相应 .blend 和汇总模型，手工编辑须提前保存或纳入生成程序。只修改目标类别，复用其余模型。整体场景打开 Longchuan.blend，单类 ancestral_hall.blend 仅为基础围护。
6. 当前外观色彩为顶点色预览，门神也是采色网格。材料阶段应保留原照片署名、图案和几何，依实景完善 PBR、光照及天气。未核准墙体和雕刻资料的处理见 PROGRESS.md。
7. 继续做构件近景及照片机位对照，检查瓦片搭接、翼角及墙顶收头、木雕孔洞、石狮细节与局部穿插。统计模型体量、检查碰撞和主要交互。当前缺少低端性能实测与动态 LOD。
8. 保留可回退版本。旧 GLB 与对应时代构件登记、代码和源模型应一起使用，V0.3 资产可由 geometry-v0.3 恢复。阶段完成后更新进度和交接，保持本地开发。

## 本地命令备忘

以下命令供后续指定开发或测试时使用。

```powershell
npm.cmd run dev
npm.cmd run build
npm.cmd run verify:detail
```

本地开发默认地址 http://127.0.0.1:5173。分类调整后使用生成及打包管线，例如用户以后要求木雕更新时可重建 wood_carvings：

```powershell
& D:\Blender\blender.exe -b --python-exit-code 1 --python blender/build.py -- wood_carvings
npm.cmd run pack:detail
node scripts/split-detail.mjs
npm.cmd run verify:detail
npm.cmd run build
```

外观截图脚本为 `D:/Blender/blender.exe -b --python blender/exterior_views.py`。既有室内机位由 blender/views.py 管理。浏览器脚本 `node scripts/check-detail.mjs` 依赖可解析的 Playwright、Edge 和本地端口 5197。上一轮实测通过。旧命令 npm run export:model 用于 V0.2 白模。

本项目 package.json 仍为 0.3.0，实际模型版本以本文件开头列出的 V0.5 GLB 为准。
