# 地理数据状态

## 2026-12-20 · V0.6 更新，以下取代早期“未取得”状态

- 已缓存 [地图 XML](site.osm)，来源 [OSM API](https://api.openstreetmap.org/api/0.6/map?bbox=118.662,30.076,118.669,30.082)。© OpenStreetMap contributors，[ODbL 1.0](https://www.openstreetmap.org/copyright)。原始数据及 [转换地物](local.json) 按 ODbL 保留。检索框中的 way 会包括框外节点。
- [scripts/site.py](../../scripts/site.py) 以 site.geojson 未引证点为起点，局部米制东向每度 96,400 米、北向每度 110,850 米，再北移 8.72 米，让门前溪心接近原版南 13.4 米。高程采样反向扣回平移。坐标轴未旋转，不能作精确建筑定位。
- 玉带水 587620221、登源河面 788774994、池塘 788735830、居住区 788735822、沿岸路径 788735808 和 788774989。5 处溪桥取地图中心横坐标贴合溪心，未按桥端点精确放样。东侧 788792708 推定为照片式石拱，西侧约 18 米的窄板桥根据实拍推断，地图没有该点。溪宽 8 米、桥高 1.42 米为模型参数。沿溪步道根据溪线偏移，岸线、公共空间及内部支巷局部简化。未取得逐栋 building 轮廓。[envelopes.json](envelopes.json) 记录推定民居中心东、北、宽、深、朝向弧度、基高及近树位置，均为模型坐标。
- Terrain Tiles was accessed on 2026-12-20 from [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Mapzen / Tilezen，[分源署名](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。采用 [Skadi N30E118](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N30/N30E118.hgt.gz)，解压校验 3601² 个大端有符号短整数。另缓存同库 Terrarium 12 级 x=3397–3398、y=1688–1689 四张交叉检查备用瓦片，未参与最终网格。原点附近栅格 190 米只作相对高度基准。网格 217²，步长东西 27、南北 31 米，300 米内整平，至 475 米过渡到采样高差，低于基准的部分截平。不能用于水文、地籍或建筑标高判断。

## 历史记录



site.geojson 依据 Wikidata Q108770232 的30°4′43.82″N、118°39′56.59″E进行十进制度换算，坐标字段顺序为经度、纬度。原点没有附坐标来源引证，精度未知；不得把小数位视作测量精度。它仅用于在 WGS84 地图上定位宗祠附近。

OSM 查询范围 118.664–118.668E，30.077–30.081N，仅是检索框。地图数据许可 ODbL，署名 © OpenStreetMap contributors（https://www.openstreetmap.org/copyright）。直接地图入口：https://www.openstreetmap.org/?mlat=30.078839&mlon=118.665719#map=18/30.078839/118.665719 。导出状态见缓存记录。还需验证道路、水道、建筑轮廓与桥位置，未取得数据前保留未知值。

补充检索：采用 Overpass API 在缩小范围（30.0775–30.0802N，118.6645–118.6672E）内查询建筑、水系、道路、桥和历史设施，35秒后请求超时、零字节，未生成要素文件。Wikimedia Commons龙川村分类另有一处村落坐标30°23′22.13″N、119°03′32.61″E，与宗祠点位明显不一致，未用作建筑定位；原宗祠点继续标注为未经测绘验证的定位线索。2026年祠前场地修缮公告见S24，修缮后实际几何待核。
