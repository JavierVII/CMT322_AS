# Mutiara Line 真实地理资料核查

核查日期：2026-10-18。研究公开资料并整理独立运行数据文件 `assets/js/route-geography.js`；本资料整理未修改应用页面或地图业务逻辑。下文区分当前规划、旧版规划参考和实测地理数据，不将官网图形画布坐标解释为经纬度。

## 当前规划与站点清单

- [MRT Corp 2026 年公共检阅正式通知](https://www.mymrt.com.my/wp-content/uploads/2026/02/PML-PI-Notice-BW-ENG-1.pdf) 明确为 **20 个站加 2 个暂定站**，共 22 个列示站点；PSR-A / A1 和 Jalan Bagan Luar 为暂定站。不是 24 站。
- [项目官网现行介绍](https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/) 写明 29.67 km 高架路线、22 站。官网站点卡使用 `A01`（PSR-A），正式通知使用 `A1`，两者不是两个车站。研究清单保留 `A01` 并记录代码差异。
- 线路从南部 PSR-A 经机场、Bayan Lepas 工业区及槟岛东侧至 Macallum，再分为 KOMTAR 支线和跨海通往 Penang Sentral 的支线。拓扑应在 **S19 Macallum** 分岔，不应将 `S20 → S30 → S31` 画成连续串联站序。
- 官网将 KOMTAR 的其他 metro 换乘写为未来线路；Penang Sentral 是未来 LRT 对既有 KTM Komuter / ETS、渡轮和巴士枢纽的衔接。不要把规划 LRT 站或未来 metro 线路写成已运营。
- [官网进展页](https://laluanmutiara.mymrt.com.my/progress-in-motion/) 列有 2026-09-21 的 Segment 1 CMC1 工程更新，可以描述为“正在推进建设的项目”；不能由此推断各站、各段均已开工或完工。
- [MRT Corp 另一项目简介](https://www.mymrt.com.my/projects/lrt-mutiara-line/) 仍写 29.5 km、21 站，与较新的正式通知和专项官网不同。本研究以 2026 年正式公共检阅资料辨明当前数量，保留差异说明。

`official-stations-catalogue.json` 包含 22 个站点的 ID、名称、暂定标记、换乘性质和官网提及的附近地点。附近地点仅表示官方文字关联，不包含独立验证的营业状态、距离、步行路线或地标坐标。S30 的附近地点补充自官方 EIA 第 7 页。

## 两个有直接坐标出处的规划站

[官方 Segment 2 EIA Executive Summary](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/EIA-PML-SEGMENT-2-EXECUTIVE-SUMMARY-DAN-RINGKASAN-EKSEKUTIF.pdf) 的 PDF 物理第 7 页／印刷第 5 页有坐标表，已查看原页渲染：

| 站点 | 原始经度 | 原始纬度 | 状态 |
|---|---|---|---|
| S30 Jalan Bagan Luar | 100°22′6.41″E | 5°24′3.40″N | 暂定；原文说明此阶段尚无站体设计布局 |
| S31 Penang Sentral | 100°22′4.52″E | 5°23′38.38″N | 规划 LRT 终点；位置靠近既有 Penang Sentral 枢纽 |

- 原页证据：`eia-segment2-page-007.png`。
- 两点草案：`official-segment2-stations-draft.geojson`。
- 原表没有明确注明 datum。草案将度分秒转为十进制度，**只为网页地图展示暂按 WGS84 解释**，并在每个点写明该假设。没有进行已知 CRS 间的测量级转换。
- 小数秒的书写位数不证明实际测量精度。坐标不能解释为最终站体中心、出入口、征地边界或施工定位。
- 不用两点连线推断跨海桥真实曲线；其余当前站点没有由此补造坐标。

## 工程图与旧版政府 GIS

1. [2026/02 Plan and Profile](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/02/01-PML-Table-Document_Plan-and-Profile_watermark.pdf)：21 页，约 49.6 MB，包含中心线、桩号、轨面高度和比例尺。本轮全文检索未发现明确经纬度、Easting/Northing 或 CRS；检查到的 PDF viewport 是比例测量 `/Subtype /RL`，不能按 GeoPDF 直接提取经纬度。首页说明铁路方案最终批准前可能调整。
2. [2026/02 Station Site Context Plan](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/02/02-PML-Table-Document_Site-Context-Plan_watermark-1.pdf)：可核对地物、站位与暂定性质，但图上尺寸、毫米、比例尺和桩号不等于经纬度。若将来人工配准，必须记录控制点、坐标系、误差和推导方法。
3. [PEGIS Station Roof /86](https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86)：公开图层返回 27 个旧版站体 polygon，EPSG:4326，包含已不在本次 22 站清单中的 A2、B1–B3、C1–C3，且不含当前大陆延伸。可作为明确标注版本限制的旧规划位置参考，不能称作当前方案的精确站位。
4. [PEGIS Track /89](https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/89)：元数据声明支持 GeoJSON，但本轮实际 query 返回 HTTP 500，不能作为稳定可用的中心线来源。
5. [PEGIS LRTTrackPoly /90](https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/90) 与 [LRTBeam /91](https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/91)：查询可读；属于上述旧模型数据。线路面或梁体不能未经处理冒充当前工程中心线，旧填海岛延伸和大陆新段尤其须区分。方案日期与数据授权字段未查实。

若使用旧 GIS 给保留站名定位，数据和界面应明确写“旧版公开规划近似参考点”；更名匹配属于推断时单列依据，匹配未证实的站保留待核，不静默补齐。若显示连接站点的参考线，公开说明它不是最终工程线位。卫星影像／地形底图与规划线路必须分别标来源；底图真实不代表叠加规划线精确。

## 已整理的旧版参考点与运行数据

- `pegis-legacy-station-roofs-raw.geojson` 保留 PEGIS 的 27 个原始站体多边形；`pegis-legacy-station-centres-all.geojson` 记录由这些多边形在经纬度平面计算的面积加权中心。它们是制图参考点，不是站口、现场定位或测量成果。
- `pegis-legacy-station-centres-current-matches.geojson` 仅保留 19 个与当前清单匹配的点：14 个名称直接匹配、机场名称变体 1 个、A1 代码／名称变体 1 个，以及 Pesta→Sungai Dua、USM→Jalan Universiti、The Light→Penang Waterfront 三个依地名背景推断的匹配。推断及其限制保留在每条记录中。Tapak Pesta 与 S11 的区域关联另有 [槟州官方报道](https://www.buletinmutiara.com/handover-of-iconic-tapak-pesta-to-mrt-corp-signals-positive-lrt-mutiara-line-progress/) 支持，但不证明旧新站体重合。
- A01 / PSR-A 使用旧 `STN A1` 参考点，明确保留 `legacy: true` 和暂定标记；重填海方案下的最终位置仍未核实。旧 A2、B1–B3、C1–C3 不进入当前运行数据。
- **S17 Sungai Pinang 保持无坐标**。未找到足以确认旧 `SKY CAB STATION` 就是现行 S17 的官方证据，因此不拿旧点替代，也不按站序插值造点。
- `/90` 线路面与 `/91` 梁体多边形原始查询已归档；`/89` 中心线查询仍失败。归档的站体、线路面和梁体所有 Z 值均为 0，不能据此建立真实高架高度或地面高程。完整抓取来源、匹配方式和限制见 `pegis-legacy-research-manifest.json`。

`assets/js/route-geography.js` 提供以下原生 ES module 导出，运行时不请求政府接口：

| 导出 | 内容与限制 |
|---|---|
| `geographicStations` | 22 条记录；19 个旧规划近似点、2 个 EIA 规划点、S17 的 `coordinates: null`。坐标顺序为 `[longitude, latitude]`；每条含 `id`、`source`、`accuracy`，旧资料另含匹配方法和版本说明。 |
| `geographicSources` | `island` 指向 PEGIS `/86`，`mainland` 指向 Segment 2 EIA；另含当前正式通知及站点列表链接。 |
| `geographicRoute` | 两个 GeoJSON `LineString`：岛内 A01→S20、S19→S30→S31 大陆分支。均为直接连接参考点的 `indicative: true` 折线，不是工程路线。岛内 S16→S18 直连段明确记录 S17 尚待定位；跨海段尤其不代表实际桥梁走向。 |

本文件的 `accuracy` 是来源类别，**不是误差半径**。`legacy-planning-approximate` 表示旧规划近似点，`official-planning-point-datum-unverified` 表示有官方规划坐标但 datum 未核实，`unverified-no-coordinate` 表示没有可用坐标。所有站点均不据此声称最终站址、出入口或施工影响范围已经核实。源资料小数位保留不代表毫米或米级可信度。

## 已提取官网资源

- `E:/web/laluan-mutiara/source/pages/lrt-mutiara-line/index.dom.html`：站点卡、附近地点描述及页面配置的本地证据。
- `E:/web/laluan-mutiara/public/wp-content/uploads/2026/03/horizontal-segment-map-EN-v1.json`：Lottie，1283×703，四个 shape 图层。
- `E:/web/laluan-mutiara/public/wp-content/uploads/2026/03/horizontal-segment-map-BM-v1.json`：相应马来文 Lottie。
- `E:/web/laluan-mutiara/public/wp-content/uploads/2026/03/vertical-segment-map-EN-v1.json`：移动 Lottie，369×916。
- `E:/web/laluan-mutiara/public/wp-content/uploads/2024/11/mutiara-line-segment1.png`：官网图片素材，不能直接提供坐标系统。
- `wpgmza_data.js` 只是地图插件初始化占位脚本；该页面未发现它提供实际站点经纬度。三个 Lottie JSON 均无 GeoJSON features/CRS，其 `x/y` 是动画画布位置，严禁当作纬经度。

本轮对独立数据模块实际执行了 Node 导入与断言：22 个唯一 ID、21 个有坐标点、S17 为 null、19 个 legacy 点、两条 indicative 分支、S19 分岔、有限数值坐标及线点对应均通过。这仅确认文件和数据结构，不证明地理精度。

这些结论是资料核查结果，不是浏览器交互、工程测量或现实现场验收结果。
