# 真实底图上的课程情境设计

日期：2026-10-18。此文件记录课程示例的作者设计，不是政府施工资料。

## 事实与设计的边界

- S07 Jalan Tengah、S08 SPICE、S09 Bukit Jambul、S19 Macallum、S20 KOMTAR 是既有官方站名目录中的真实规划车站名称。
- 五个地图锚点沿用 `route-geography.js` 中有来源和精度说明的旧 PEGIS 规划站位参考。它们不是测绘入口；本轮没有重新定位车站，也没有补造 S17 坐标。
- 2026-10-18 曾查询 OpenStreetMap Overpass：`https://overpass-api.de/api/interpreter` 返回 HTTP 406；备用 `https://overpass.kumi.systems/api/interpreter` 返回 HTTP 500。本轮没有取得可用的道路几何，因此**没有使用或声称使用 OSM 道路线**。
- 围挡、绕行、步道的全部顶点都由作者以米级绘图偏移量和旋转角生成。米值是绘图尺寸，不是测量所得的路宽或工程尺寸。草图可能不贴合现实道路，不能用于导航或判断实际通行条件。
- 五个施工情境、施工日期、计划/施工中/已完成状态、六条公告、八家商店名称及营业/关闭状态均为课程作者设计。`sourceType:'demo'` 与 `example:true` 必须随记录及地图 Feature 保留。
- `officialStatement` 仅沿用界面的公告分类枚举；这两条记录是**模拟项目说明**，不来自政府或真实项目机构。不得呈现为已核实官方通告。
- 不使用旧 Z01–Z05 区域来充当真实车站，也不修改任何旧反馈的地点含义。

## 数据契约

资产：`assets/js/demo-impact-data.js`。

| 导出 | 内容 |
|---|---|
| `demoDataNotice` | 四语事实边界和绘图精度说明 |
| `demoAsOf` | 固定虚构情境快照日期 `2026-10-26`；每条记录与 Feature 都保留 `asOf`，不是系统当前日期 |
| `demoScenarios` | 五个 `DEMO-Sxx` 情境；真实背景站 ID、四语详细说明、示例日期/状态、公告/商家关联、三类几何和 provenance |
| `demoAnnouncements` | 六条示例公告，`roadClosure`、`progressUpdate`、`officialStatement` 各两条；四语正文、日期、通行说明与来源数组（空，不能伪造官方来源） |
| `demoBusinesses` | 八家虚构商业示例；餐饮/零售/服务类别、示例营业状态、四语营业时间和入口说明 |
| `demoGeoJSON` | 15 个 Feature：每个情境各一条 `hoarding` Polygon、`detour` LineString、`pedestrian` LineString |
| `demoBusinessGeoJSON` | 八个虚构入口 Point；包含情境、车站、商家标识 |

五个情境分别为：S07 共用通行走廊（inProgress）、S08 临时门前通道准备（planned）、S09 步行连接（inProgress）、S19 已完成情境回看（completed）、S20 协调两处入口（planned）。所有日期与状态都仅用于课程情境，不随真实政府施工进展自动变化。

状态统一相对于虚构快照 **2026-10-26**：S07/S09 的示例时窗包含该日，S08/S20 在该日之后开始，S19 在该日之前结束。UI 显示“示例快照 2026-10-26”，不得使用设备今日日期解释这些状态。`dailyWindow` 只含每日时段；`sourceWindow` 四语均含完整开始/结束日期及每日时段。

每个情境的首家商店入口等于其步道的终点；有第二家商店时，入口等于步道的倒数第二个顶点。此几何关系展示地图、商家入口与步行图层的联动。停业示例保留入口点用于说明，不把标记视为允许进入。

入口 Feature 的 `properties.type` 固定为 `entrance`，可与三类图层 Feature 合并到同一图源后按类型筛选。

## 绘图方法与来源

1. 从既有 `geographicStations` 查找指定站的旧规划参考经纬度；缺少锚点时抛错，不生成猜测坐标。
2. 在局部平面设计围挡、绕行和步行顶点，以 111,320 米/纬度度和纬度余弦换算经度偏移，并应用设计旋转。
3. 每个情境保留 `geometryProvenance.anchor`（原坐标、原来源、精度类别），明确 `currentAlignmentVerified:false`、`realWorksVerified:false`、`navigationSuitable:false`、`osmGeometryUsed:false`。
4. 原锚点来源：PEGIS 旧站顶面图层 `https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86`。沿用该背景引用不意味着新情境来自 PEGIS。

开发中使用 AI 辅助编写情境、四语界面文案与绘图代码；不声称这些文本已完成母语审核，也不涉及用户后续本人 presentation/录制。

## UI 应保留的可见说明

使用“课程示例 / Course example”标签，并在地图图层附近展示四语 `demoDataNotice`。不得称图线为已核实车辆路线、实际围挡或官方当前封道。真实来源公告与课程示例必须可以区分；例子中的虚构商家不得与现实场所的运营情况混用。

此文档不声称浏览器、部署或完整回归验收通过。
