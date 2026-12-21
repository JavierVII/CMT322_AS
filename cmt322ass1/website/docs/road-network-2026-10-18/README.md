# 五个课程情境的 OSM 路网原始数据

核查日期：2026-10-18（Asia/Shanghai）。本文件记录数据采集及其边界。后续路线选择见 `select_routes.py`、`export_routes.py` 和 `selected-routes.json`；独立几何检查见 [VERIFICATION.md](VERIFICATION.md)，运行时修改及实际验收见 [ACCEPTANCE.md](ACCEPTANCE.md)。课程方案不代表真实施工安排。

## 结果

五个约 900 m × 900 m 的范围均从 OpenStreetMap 官方 API 成功取得 HTTP 200 原始 XML。范围中心取自 `assets/js/route-geography.js` 的既有参考站位。中心仍是旧规划近似位置，不是现行官方站址、车站入口或施工位置。

| 参考站 | 中心经度、纬度 | 原始节点 | highway ways | 建筑/建筑部分 ways | 已取得转向限制 relations | relation 缺失成员数 |
|---|---|---:|---:|---:|---:|---:|
| S07 Jalan Tengah | 100.2833909, 5.3203722 | 2823 | 408 | 144 | 67 | 11 |
| S08 SPICE | 100.2817033, 5.3279226 | 6531 | 489 | 210 | 84 | 4 |
| S09 Bukit Jambul | 100.2908826, 5.3326251 | 3641 | 313 | 128 | 33 | 8 |
| S19 Macallum | 100.3335301, 5.4086740 | 6240 | 390 | 772 | 45 | 4 |
| S20 KOMTAR | 100.3335142, 5.4122281 | 7270 | 499 | 995 | 38 | 18 |

本表逐文件计数，重叠范围未去重。XML 中所选 way 的全部节点均已取得：五份 `missingWayNodes` 均为 0。建筑 way 数量不包含只由 relation 表达的完整建筑；也不能解释为范围内真实建筑总数。

## 文件与数据契约

- `sources/S07.osm`、`S08.osm`、`S09.osm`、`S19.osm`、`S20.osm`：未经改写的 API XML 原始响应，包括所有返回的 node、way 和 relation。
- `sources/Sxx-network.json`：供后续离线建图使用的结构化副本。保留原始节点/道路 ID、原始经纬度、way 节点顺序、全部 way 标签、版本、对象修改时间，以及 OSM 对象链接。
- `sources/download-manifest.json`：每份的实际请求 URL、bbox、UTC 采集时间、HTTP 状态、响应头、字节数和 SHA-256；不把目录日期冒充对象更新时间。
- `sources/data-quality.json`：道路类型计数、关键标签覆盖、命名道路清单、建筑/转向限制 relation 和缺失成员清单。
- `download_osm.py`：复现脚本。已有原始文件时只读本地文件，不重新下载；首次最多向同一官方 API 顺序请求五次，不重试、不更换镜像、不绕过访问限制。脚本产生的网络 JSON 不是网页在线依赖。
- `audit_osm.py`：只读取本地文件并重建 `data-quality.json` 的质量检查脚本，不联网。

`Sxx-network.json` 的主要结构：

```text
nodes: { OSM_NODE_ID: { id, coordinates: [longitude, latitude], tags, version, timestamp } }
ways: [{ id, nodeIds: [OSM_NODE_ID...], coordinates: [[longitude, latitude]...],
         tags, accessTags, version, timestamp, sourceURL }]
relations: [{ id, tags, members: [{type, ref, role}...], version, timestamp }]
```

`ways` 选取 `highway`、`building` 或 `building:part` 对象；`relations` 选取建筑/建筑部分及 `type=restriction`。原 XML 保留其余对象，可用于补充分析。`accessTags` 明确保留 `oneway/access/foot/motor_vehicle/motorcar/vehicle/bridge/tunnel/layer/junction/sidewalk/cycleway/crossing/surface/service/construction`；没有原始标签时使用 `null`，**不意味着允许通行**。节点标签也完整保留，可识别来源中已有的 barrier、access、entrance 等信息。

## 后续路线绘制边界

这些数据可支持课程路线沿 OSM 已绘制道路/步道走向，并通过建筑轮廓检查明显穿楼问题；不能据此称路线为政府批准绕行、实际封路、实测入口或可用于导航的方案。

1. 路由应按原始节点 ID 的拓扑连接构图。两条道路仅在平面相交，不足以断言互通；同时检查 `bridge/tunnel/layer`、单行、通行标签和可用转向限制关系。
2. 明确禁行、私人、施工中道路等标签需处理；缺失步行、机动车或无障碍标签不得补成已核实许可。道路与步道分工应基于实际 highway 标签与完整节点几何，不再旋转抽象矩形生成路线。
3. OSM bbox API 包含相交节点所在 way 的完整节点，因此部分道路坐标会超出 bbox。它不会递归补齐所有 relation 成员，也可能漏掉穿过 bbox 但没有节点落在 bbox 内的 way。这是 API 范围提取语义，不能宣称当前文件覆盖完整城市道路。
4. `data-quality.json` 已列出缺失 relation 成员。不要忽略缺失成员并声称完整验证了边界处转向许可；选择资料完整的局部路段，或另行有限补取后再检查。
5. 建筑关系可能是多边形、多部件或存在内洞；应从原始 relation/way 正确组装。建筑覆盖不完整，零相交只能表述为“未与已取得的建筑几何相交”，不能称绝对无障碍。
6. 五处中心只决定查询范围；课程施工点、商家和入口仍需明确标为作者设定，不将旧站位中心冒充实测施工区。

## 来源、许可与署名

来源：© OpenStreetMap contributors。数据许可：[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。原始数据和从其派生的网络数据需继续保留来源与许可；展示 OSM 地图/路线时提供可见的 OpenStreetMap contributors 署名及 [copyright 链接](https://www.openstreetmap.org/copyright)。本项目课程方案的虚构语义应单独说明，不能把它描述为 OSM、MRT 或政府发布的施工安排。

本轮仅做五个小范围的一次性离线研究下载；生产网页不调用 OSM 编辑 API 作为在线路线或底图服务。

参考官方说明：

- [OpenStreetMap copyright and license](https://www.openstreetmap.org/copyright)
- [OSM API v0.6：bbox 原始地图读取及范围限制](https://wiki.openstreetmap.org/wiki/API_v0.6#Retrieving_map_data_by_bounding_box:_GET_/api/0.6/map)
- [OSM API usage policy](https://operations.osmfoundation.org/policies/api/)

这些是社区地理数据，不是 MRT 工程通告或官方施工坐标。此前六份交通通告附图核查结果仍保持独立，不因取得 OSM 路网而变成已完成地理配准。
