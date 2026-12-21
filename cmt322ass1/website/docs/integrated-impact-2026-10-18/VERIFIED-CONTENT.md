# 公告、施工资料与商业地点来源核查

核查日期：2026-10-18。本记录仅说明资料与实现核查；浏览器验收由本轮整体验收记录说明。

## 取舍

- 取消前台 Z01–Z05 的示例地理关联。不能把它们更名为真实站点，因为历史反馈原意会改变。
- 收录 6 份官方交通通告以及 1 条官方环评规划信息。不是完整实时交通数据库，不声称最新，也不根据时窗直接声称道路仍封闭或已恢复。
- 六份交通通告正文均以道路、路口或地标描述范围，未明确给出现行站点编号。`stationIds: []`，不按距离或同名道路猜测归属；通过统一地图的施工信息面板查看。
- 环评印刷第 55 页明确列出 Macallum、Bagan Luar（暂定站）和 Penang Sentral。该记录关联 S19/S30/S31，仅是有来源的上下文关系，不是已确认的施工范围。
- 全部 `geometry: null`。交通原件含图，但本轮未配准到可靠坐标；不描绘未经核实的围挡、绕行或行人路径。
- 商业目录为 8 个真实场所，MRT 官网站点卡提供周边关联。此关系不代表营业状态、站点出入口、距离、无障碍路线或目前通行状况已确认。

## 官方交通通告

以下均读取 PDF 正文的英/马版本；`publishAt` 是旧字段名，当前 UI 明确显示“源文件日期”，依据为文件首页署日期，不表示已核实网站上传时刻。所有日期为 `YYYY-MM-DD`，不杜撰时分。每日时段独立保存。跨午夜时段按原件展示，不推算最后一次作业截止瞬间。

| ID | 文件日期 | 原资料时窗 | 每日时段 | 官方原件 |
|---|---|---|---|---|
| TA01571 | 2026-04-23 | 2026-04-25 至 2026-11-30 | 全天 | [JPJ Batu Uban–Sunny Point](https://www.mymrt.com.my/wp-content/uploads/2026/04/TA01571-FINAL.pdf) |
| TA01469 | 2026-01-26 | 2026-01-28 至 2026-03-11 | 22:00–05:00 | [Jalan Tun Dr Awang](https://www.mymrt.com.my/wp-content/uploads/2026/03/TA01469-FINAL.pdf) |
| TA01403 | 2025-12-01 | 2025-12-03 至 2026-01-31 | 22:00–05:00 | [Sunny Point–USM](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2025/11/TA01403-FINAL.pdf) |
| TA01395 | 2025-11-28 | 2025-12-02 至 2025-12-05 | 22:00–05:00 | [Gelugor](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2025/11/TA01395-FINAL.pdf) |
| TA01391 | 2025-11-25 | 2025-11-28 至 2026-01-31 | 22:00–05:00 | [Jalan Tengah Apartment–Snake Temple](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2025/11/TA01391-FINAL.pdf) |
| TA01387 | 2025-11-25 | 2025-11-28 至 2026-01-31 | 22:00–05:00 | [Jalan Tengah](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2025/11/TA01387-FINAL.pdf) |

道路通行摘要只说明原件安排。没有专门确认行人通行和商家入口的内容保持 `null`。原件个别图页页脚出现与标题不相符的 `(SUNGAI TIRAM)`；未据该模板页脚建立站点关系。官网列表曾出现某通告标题时窗与描述时窗不一致，因此本轮没有采用该条，仅使用上表原件。

官方站点关联不等于实地施工点：道路通告若没有可靠站点关系，宁可留在“未关联车站的资料”里，也不能为了让地图亮点而造点。

## 环评规划记录

[Segment 2 EIA Executive Summary](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/EIA-PML-SEGMENT-2-EXECUTIVE-SUMMARY-DAN-RINGKASAN-EKSEKUTIF.pdf)，物理第 57 页、印刷第 55 页，“Potential Impacts & Proposed Mitigation Measures / Land Traffic / Construction”。本轮从已归档原 PDF 渲染并查看原页：`eia-access-page-057.png`。

记录 `EIA-SEG2-ACCESS` 是对潜在施工交通影响的规划摘要，`planningOnly: true`，源文件发布时间、实施起止时间均为 `null`，不依据 PDF 上传路径猜测发布日期。文中 Macallum、Bagan Luar（暂定站）、Penang Sentral 与现行站点目录 S19/S30/S31 对应；Depot 1 虽也出现，但没有将其偷偷当作同名 S11 车站。

## 商业地点

共同来源：[MRT Corp 现行站点介绍](https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/)，同时核对此前整理的公开原页和 `route-data.js`。以下地点名称保持原专名，四语界面文字与未知状态均提供本地译文。

| 场所 | 官网关联站点 | 额外核查来源 |
|---|---|---|
| SPICE Arena | S08 SPICE | MRT 官网周边列表 |
| Bukit Jambul Complex | S09 Bukit Jambul | MRT 官网周边列表 |
| Penang Waterfront Convention Centre | S15 Penang Waterfront | [场所官网，地址](https://pwcc.com.my/) |
| Lotus Hypermarket | S15 Penang Waterfront | 保持 MRT 原文名称，不擅自补充分店地址 |
| Fisherman’s Wharf | S17 Sungai Pinang | [商家认领的目录页](https://www.tripadvisor.com/Restaurant_Review-g298303-d13510688-Reviews-Fisherman_s_Wharf_Food_Corner_Penang-George_Town_Penang_Island_Penang.html)仅交叉核对餐饮类别；它不是政府资料 |
| D’orient Mall | S19 Macallum | MRT 官网周边列表 |
| 1st Avenue Mall | S20 KOMTAR | [商场官网，地址](https://www.1st-avenuepenang.com.my/) |
| Crowne Plaza Penang Straits City | S30 Jalan Bagan Luar | [IHG 酒店官网，名称及地址](https://www.ihg.com/crowneplaza/hotels/gb/en/penang/penbu/hoteldetail) |

仅有当前页面存在，不能推论施工期间持续营业或入口可用。因此所有 `operatingStatus: 'unverified'`、`openingHours: null`、`accessNote: null`。地点无详细地址时只显示官网站点背景，不虚构门牌。S17 没有可靠站址坐标这一限制继续有效，商业场所关联不会填充 S17 坐标。

## 实现契约

- `data.js` 导出 `announcements`、`businesses`、`impacts`。`impacts` 从 `announcements` 派生，复用日期、正文、来源及地点字段；交通记录类型 `roadClosure`，规划记录 `works`。没有凭空增加 `pedestrian` 类型记录。
- 地点引用使用 `stationIds` 数组。真实道路/商业位置用 `locationText` 四语对象，来源为 `sources: [{title,url}]`。
- `zones`、`sampleFeedback`、`historyStrings` 仅从 `legacy-data.js` 兼容导出，公告与商业目录页面不再导入或展示旧五区。
- 公告原时窗结束只显示“原通告时窗已过”，绝不显示“道路已恢复”。尚未过原时窗也仅显示“当前安排及后续变更未核实”。规划与实际通告分别标识。
- 公告详情包含原件链接与未知字段。无站点关联链接 `map.html?impacts=1&notice=ID`，有关系增加 `station=ID`。
- 商业目录支持分类与车站联合筛选，`?station=ID` 可预选。`?business=ID` 可打开对应详情。语言切换保留筛选与展开状态。

## 本子任务实际验证

执行 `node --check` 检查四个修改模块；Node 导入断言确认 7 公告、7 派生施工记录、8 场所、4 历史反馈、4 语言、所有站点引用存在、资料 URL 为 HTTPS、全部几何为空。本子任务未进行浏览器验收或发布，不能据此宣称视觉或端到端流程已通过。
