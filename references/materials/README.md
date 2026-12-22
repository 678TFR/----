# V0.7 PBR 材质来源与实景观察

日期 2026-12-20。范围仅为龙川胡氏宗祠及既有周边环境的表面材质。所有纹理均为本地资产，景点照片仅用于观察颜色和老化特征。

## CC0 材质库

Poly Haven 的全部资产采用 [CC0](https://polyhaven.com/license)，通过官方 files API 下载原始 JPG，逐张核对 API 给出的 MD5 和字节数。原始文件保存在 `assets/materials/pbr/<类别>/`，下载详情及授权见 [pbr-sources.json](pbr-sources.json)。源文件与网页派生图均可离线使用。

| 类别 | 来源 | 原始分辨率 | 对应构件与处理 |
|---|---|---:|---|
| 灰泥 | [Grey Plaster](https://polyhaven.com/a/grey_plaster) | 2048² | 白灰墙、封火墙、民居，暖灰白，保留细颗粒及斑驳 |
| 老木 | [Fine Grained Wood](https://polyhaven.com/a/fine_grained_wood) | 2048² | 梁柱、隔扇、木雕、门板，按构件长向调整纹理，保留色差。源站无 Height，依据原色图局部高频派生 `height-derived.png`，非实测高度 |
| 青瓦 | [Grey Roof Tiles](https://polyhaven.com/a/grey_roof_tiles) | 2048² | 屋面、屋脊、压顶；原图保留。采集瓦面内部一致位置的纹素，对五张贴图同步重组为 `detail-*` 2K 派生图，减少重复瓦缝与实体搭接冲突 |
| 石材 | [Rock 04](https://polyhaven.com/a/rock_04) | 2048² | 石狮、柱础、石雕、台基，源材暖褐色调校准为低饱和青灰及灰褐 |
| 青石路与苔藓 | [Mossy Rock](https://polyhaven.com/a/mossy_rock) | 2048² | 石板与河岸，天然颗粒、苔斑和磨损，配合高度及局部粗糙度变化 |
| 青砖 | [Brick Moss 001](https://polyhaven.com/a/brick_moss_001) | 1024² | 现有混合环境网格中的灰褐砖石表面，按原顶点色识别区域。色温降低，保留缝隙与苔藓 |
| 土壤 | [Brown Mud](https://polyhaven.com/a/brown_mud) | 1024² | 地形、园地、巷道下垫面，继承原地表绿色和褐色分区 |

独立 Base Color、Normal GL、Roughness、AO、Height 均有对应本地文件。网页 `near/` 保留近景高分辨率，`far/` 为 512²，采用 RGB 三通道 `surface.png` 分别存 AO、Roughness、Height，颜色图与法线独立。瓦面重组与木材高度派生均有脚本 `scripts/prepare-pbr.py` 可重复生成，不改变模型顶点。

## 用户实景照片与既有照片

| 编号 | 用途 | 地点、使用状态 |
|---|---|---|
| [U-M01](U-M01.png) | 暖灰白墙、青灰砖石、瓦当、自然日照 | 本轮用户提供；具体拍摄地点及摄影授权未核，仅供本地材质观测 |
| [U-M02](U-M02.png) | 徽派街巷墙面斑驳、干湿石板路 | 同上 |
| [U-M03](U-M03.png) | 老化青瓦、马头墙压顶与灰泥 | 同上 |
| [U-M04](U-M04.png) | 门楼深棕木构、白灰墙和黛瓦 | 同上 |
| [U-M05](U-M05.png) | 近地面石材、潮湿苔斑、自然灰度 | 同上 |
| [U-M06](U-M06.png) | 瓦当、陶土磨损及梁下木纹 | 同上；图中含媒体署名 |

沿用已缓存龙川实拍 `references/interior/W07.jpg`、`W09.jpg`、`I05.png`、`I07.png` 及 `references/wood_carvings/I06.png` 观察室内木构和荷花雕刻色调。具体来源、授权沿用 [缓存记录](../缓存记录.md)。门神彩绘依原 W12 的 Siyuwj CC BY-SA 4.0 署名及色彩图案保留。用户附件不作为贴图，也不随网页构建发布。

当地资料 [绩溪县文保单位信息](https://www.cnjx.gov.cn/OpennessContent/show/2726792.html)、[龙川景区胡氏宗祠介绍](https://www.longchuanly.com/spots/hushi-zongci) 支持地点、木雕、墙基石材判断。照片的曝光、白平衡、天气、摄影机色彩响应不统一，颜色参数为视觉估计，暂无现场色卡与反射率数据。石狮原物全视角仍缺证。
