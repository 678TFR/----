# V0.8 渲染阶段断点记录

检查日期 2026-12-21。本文件只记录中断状态，未在本轮运行开发、建模或渲染。项目现有大量未提交改动，其中 V0.6、V0.7 成果及更早文件也处于 Git 修改或未跟踪状态。接手时保留这些工作树内容。

## 原任务与方案

原任务是在 V0.6 高精度几何和 V0.7 PBR 基础上，独立升级日期时间驱动的太阳与天空、受建筑遮挡的自然光、室内间接光、与真实光源及开口对应的散射、七种天气、雨水与材质联动、电影后期，以及实时、高画质、Blender Cycles 三档。验收要求固定机位对比晴、阴、雨、晨雾、黄昏、夜间，并覆盖正门、天井、厅堂、木雕和石板路。建筑几何不得改动。

技术路线已落在 `src/config/lighting.ts`、`src/config/weather.ts`、`src/components/Scene.tsx`、`src/model/atmosphere.ts`、`src/model/sky.ts`、`src/components/Rain.tsx`、`src/components/WeatherControls.tsx`。Blender 从既有 V0.7 母版采样遮雨高度和檐口点，烘焙天空可见率与一次反弹探针。网页使用太阳阴影、探针、天空环境、局部反射、动态雨线、湿润着色、ACES 和可选景深。电影模式导出镜头 JSON，再由 `blender/weather_film.py` 生成独立 Cycles 场景。

## 已完成及核对结果

- 七种天气和日期时间控件、实时及高画质路径、雨滴和檐口滴水、石板水膜、近地溅湿、夜间门楼五盏灯及镜头导出已写入网页。遮雨数据在 `data/rendering/exposure.bin`，452 个檐口候选点在 `drips.json`，27,755 个采光探针在 `sky-probes.bin`。`reports/rendering/physical-check.json` 记录太阳、屋顶终点、天井和厅堂采光检查。
- `npm.cmd run build` 在探针写入后通过，Vite 仅提示原有大包体积。`npm.cmd run verify:detail` 通过。最后一轮 Edge 验收结果在 `reports/rendering/web-check.json`，35 张图全部导出，浏览器错误为 0，景深、屋顶显隐、剖切、灰模、步行和复位检查通过。800×504 视口的晴天、雨天正门帧间隔中位数均约 50 ms，性能尚未达到流畅目标。
- 五个机位的七天气原图位于 `reports/rendering/<机位>-<天气>.png`，最后一轮文件时间为 17:01–17:02。机位名为 `gate`、`court`、`hall`、`carving`、`paving`，天气名为 `clear`、`overcast`、`rain`、`clearing`、`mist`、`dusk`、`night`。离线电影文件 `reports/rendering/Longchuan-v0.8-cinema.blend` 和 2560×1613 PNG 已生成。`cycles-check.json` 记录重新打开后 1,287 个原建筑网格、45 张打包图像和与 V0.7 一致的几何 SHA-256。`baselines.json` 记录 V0.6 GLB、V0.7 母版与既有阶段包逐字节相同。
- 阶段说明、来源和附件缓存见 `reports/rendering/README.md` 与 `references/lighting/README.md`。`HANDOFF.md`、`PROGRESS.md`、`PROJECT.md`、`PROJECT_STATUS.md`、`README.md` 已插入 V0.8 概述。

## 断点已续接

最终 35 张原图已汇总到 [图册](reports/rendering/index.html) 和 [总图](reports/rendering/comparison.jpg)。画面复核、性能补测及恢复顺序见 [阶段报告](reports/rendering/README.md)。夜间室内暗部偏深，实时档正门约 20 FPS，高画质晴天约 15 FPS、烟雨约 12 FPS。保留现有渲染参数。App.tsx 末尾空行已清理。增量包为 [rendering-v0.8.zip](versions/rendering-v0.8.zip)，依赖 V0.6 和 V0.7。后续以用户指定阶段为准。
