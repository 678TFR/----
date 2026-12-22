# 龙川·宗祠纪 | Longchuan Ancestral Hall

## GitHub Pages

推送到 `master` 后，GitHub Actions 会把完整项目发布在仓库根路径，并把独立宗祠平台发布在 `/standalone/`。Git LFS 所需设置见 `standalone/README.md`。

## V0.10 性能优化

新增轻量外景派生网格和近景精细模型切换，默认流畅档，把初始外景网格从约 93.1 MB 降至 58.2 MB。低画质全景、门楼、享堂、移动航拍与步行实测中位帧率均约 60 FPS，门楼中画质约 30 FPS，电影档约 12 FPS。保留完整源模型、材质与既有交互，更新双击启动器 open-platform.cmd。具体测试环境、局限和数据见 [验收报告](reports/performance/README.md) 与 [结果](reports/performance/results.json)。


## V0.9 · 摄影、漫游与质量验收（2026-12-21）

详见 [最终阶段验收](reports/final/README.md)、[九张实机图册](reports/final/index.html)、[浏览器实测](reports/final/web-check.json)。新增 [本地启动脚本](start-local.cmd)、[摄影轨迹](data/rendering/camera-tracks.json)、[区域实时 GLB](assets/models/regions/)、[实例与区域拆分脚本](scripts/split-regions.mjs) 和合法全景手动标定入口。原 V0.6 完整 GLB、V0.7 Blender/PBR、V0.8 动态天气及电影母版保留。网格精度与实景证据限制沿用既有记录，未部署。

摄影设置包含 24–200mm 等效焦距、曝光、高度、景深、画幅、对焦距离、摄影关键帧与预设轨迹。延用原地标、剖切、屋顶、图层和步行区域，增加独立厅堂、构件近看、固定摄影和自动导览。区域按需加载、环境 LOD、静态合批、实例化与四档画质已在本地实现。已发现的屋顶、木石雕、内部细节、环境配准及色彩差异记录于验收报告。全景网页需要单独许可，未取得真实标定机位，当前只能提供本地导入、坐标/朝向标定与照片近似对照。


Windows 本地三维交互平台 · V0.8 天气与采光。沿用 V0.6 建筑及环境几何和 V0.7 PBR 材质。右侧「天气与采光」可切换天气、北京时间、渲染档位与对焦距离。[天气图册](reports/rendering/index.html) · [Cycles 导出与验收](reports/rendering/README.md)。

V0.9 最终本地验收通过：9 张实际 WebGL 图、浏览器错误 0、五个区域 GLB 请求成功、测试全景坐标标定和 2.39:1 画幅及 100mm 焦距验证通过。低档实测帧间隔中位数 50.0 ms，电影预览 116.6 ms（960×600、本机 Edge 无头，无法代表其他设备）。详见 [原始记录](reports/final/web-check.json) 与 [增量回退包](versions/interaction-v0.9.zip)。

## GitHub 发布

完整项目由 GitHub Actions 构建并发布到 Pages。单文件独立版约 106 MiB，通过仓库内的独立 Pages 工作流构建发布，模型及贴图需要 Git LFS。

## 启动

```powershell
npm install
npm run dev
```

打开终端所显示的本地地址（默认 http://127.0.0.1:5173）。生产构建使用 `npm run build`，本地预览使用 `npm run preview`。不涉及远程部署。

## 操作

- 外部观察：左键拖动旋转、滚轮缩放、右键拖动平移。
- 自由航拍：W/A/S/D 或方向键移动，Q/E 或 Ctrl/Space 升降，左键拖动转向，Shift 加速。
- 第一人称：W/A/S/D 或方向键移动，左键拖动转向，Shift 加速；地面高度与主要墙、柱、门窗实体有碰撞约束。使用左侧地标快速定位。
- 右侧场景控制可独立隐藏屋顶和其他图层，并沿 X 轴设置建筑剖切位置。点击任意构件可查看 ID、空间、图层及坐标。
- 底部复位恢复全景摄影机。屋顶、剖切和图层设置由右侧控制。

- 右侧“材质检查”可切换真实 PBR 与灰模，并选择六种特写。成果及来源见[材质验收](reports/materials/README.md)。

## 建模资料和基准

- 第一阶段实景文献、照片及相关研究记录保存在 `references`、`reports` 和 `data`。
- 三进主体按照门楼—前天井—享堂—后天井—寝楼顺序建立；享堂与寝楼之间的地面层门洞为待测绘的可行连接。侧厢房及特祭祠的具体轮廓和内部房间未获测绘确认，暂使用可替换的占位几何。
- 入口22米、前天井13×14米、享堂22×17米等引用已收集的公开文献。门楼进深、后天井深度、后寝楼长度、附属体块等为交互模型的暂定值。模型地理定位、屋架及装饰为研究布局，不能作为精确文保测绘。
- `src/model/architecture.ts` 生成建筑几何构件，`src/model/environment.ts` 生成周边环境，`src/model/modules.ts` 管理八个独立图层，`src/model/geometry.ts` 生成几何。
- `src/config/` 独立配置场景、材质、灯光、天气及摄影机；`src/store.ts` 保存交互状态。
- `npm run export:model` 重新生成基准 GLB 与完整的模块、ID、坐标和几何配置清单。导出前校验独立ID及主要漫游路径；若存在阻塞即停止导出。


双击 [open-platform.cmd](open-platform.cmd) 可在每次开机后启动本地静态服务并打开浏览器。启动器自动选择空闲端口，待服务就绪后打开浏览器，运行时保持命令窗口开启。使用预构建的 dist 和 Node.js，无需联网。


