# 全线真实地图与首页介绍：需求核对

日期：2026-10-18。已完整读取 `E:/web/Project+Ques+2026+(1).docx`、`Project+Part+A+Rubrics.docx` 的正文与全部表格，以及 `PRD-MutiaLine-Hub-V1.1.md`；另核对当前 `assets/js/data.js`。本文区分书面要求、团队承诺与用户最新变更，不是浏览器验收报告。

## 结论

- **校方没有把地点数限制为五个，也没有要求地点必须虚构。** 全线真实线路可以作为信息功能的扩展；增加地点数量本身不是 Excellent 的评分项。
- **固定五个示例施工区、本地 SVG、禁用在线地图和离线验收来自团队 PRD。** 用户本轮明确提出真实地图、完整线路和卫星式 3D，是对此实现约束的后续变更，不是校方原文原本如此规定。
- **当前五区是示例业务记录，不能直接宣称为真实地点或真实施工。** 可以保留其反馈闭环，同时新增独立的真实线路、站点与底图视图。
- 真实底图不能证明叠加在上面的工程状态、围挡、改道或商家入口真实。事实数据与示例数据必须保持清楚边界。

## 校方书面硬要求与未规定事项

| 来源位置 | 原文依据 | 结论 |
| --- | --- | --- |
| Project Ques，项目背景段 | “temporary road closures, changes to pedestrian access, construction schedules and access to business premises”；“a structured channel for raising concerns and tracking responses” | 主题是施工期间社区信息与反馈，需考虑居民、通勤者和商家任务。没有五地点上限。 |
| Project Ques，Assignment question | “Work in a group of 4 members”；“an interactive working simulation” | 四人小组与可交互工作模拟是明确要求。没有指定真实底图、SVG、地图库或站点数量。 |
| Part A，REPORT DETAILS | 应包含应用介绍与干系人、应用类别、建模、原型截图、架构；报告最多十页 | 应用介绍是报告明确要求；校方没有指定首页必须包含工程历史、里程、运营日期或五个卡片。 |
| Part A，Report rubric，Project Details／Excellent | “Proposal includes at least 4/5 functionalities”；项目介绍、类别、干系人及来源／AI 用途说明 | 原文数量写法保持为“4/5”，不自行推导数学门槛。团队已选择完成五功能。 |
| Part A，Report rubric，Content Modelling／Excellent | 正确的 user diagram、use case diagram、class diagram；至少一张准确 sequence diagram；准确架构与完整解释 | 模型准确性及解释不能由更大的地图替代。user diagram 的准确图种仍以教师说明为准。 |
| Part A，Simulation rubric 前说明 | “Not necessary to have data manipulations”；“It is not necessary to be connected to a remote server or database for PART A” | 不要求远程服务器／数据库，不等于禁止使用远程底图；也没有明确规定远程资源必须使用。 |
| Part A，Simulation rubric，Functional Features／Excellent | “Application with at least 4/5 main functionalities”；“Correct working orders of hyperlinks and buttons” | 真实地图应支持既有任务且所有可见控件有效，不能用更多标记代替完整功能。 |
| Part A，Simulation rubric，Design features／Excellent | 一致的全站模板、良好配色与导航 | 需要整体一致与清晰操作，未规定卫星图、3D 或地图数量会额外加分。 |

AI 边界保持既有记录：原作业书面 CMS／AI prompts 条款不删改；用户已转述导师允许 Codex 辅助网站开发，当前无需重复审批。视频仍由学生本人出镜与原声完成，不使用 AI 工具／avatar 准备。十页报告、十五分钟视频与真实团队资料仍是独立交付。

## 团队 PRD 原承诺

| PRD 条款 | 原约定 | 本轮影响 |
| --- | --- | --- |
| §1.2 | 本地可交互 SVG，无在线底图依赖 | 本地示意图继续存在；主动切换的联网视图是新增例外。 |
| §2.1 | 未核实的施工时间、改道、经营和反馈记录统一为示例 | 仍有效，尤其不能把虚构施工叠到真实底图后改称官方信息。 |
| §4.1 | 首页含简短项目说明、最新三条公告及五功能入口 | 首页可补充有来源的工程介绍；不要求新增第七页。 |
| §6.2 | “固定五个示例施工区域”；本地内联 SVG 与同步文字列表；三图层；标记不是未经定义的车站图标 | 五区继续承担 F2 施工影响演示；真实全线站点使用另一组标识和数据。 |
| §6.3／§6.4 | 商家关联区域；反馈必选五个共享区域 ID | 保留 Z01–Z05 与已有链接、下拉选项和本地记录。 |
| §7／§9.1 | 本地反馈独立键、schemaVersion=1、新记录只有 Submitted | 新地图不改变提交、存储、查询和状态模型。 |
| §8 | 五区、至少六公告、至少八商家、四反馈样例；sourceType 为 sample／local | 真实线路采用独立参考数据，不把 official 类型硬塞入现有反馈结构。 |
| §9.2 | “不引入 Bootstrap、Leaflet、Font Awesome 或在线地图”；本地资源与断网五功能 | 用户最新联网地图要求改变了“完全无在线地图”限制；基础五功能仍应离线可用。 |
| §12 MAP-01/02/03、DATA-01、LNG-03、RUN-01 | 五区选中、三层、文字／键盘替代、引用一致、语言保留状态、断网可用 | 原功能继续验收；新增联网视图另测加载失败与切回本地示意图。 |
| §14 | 真实信息记录标题、发布者、链接、日期与用途 | 全线站名、坐标、路径及首页工程介绍均需可追溯来源。 |

## 当前五区究竟是什么

`assets/js/data.js` 首行明确声明：`All locations, schedules, businesses and feedback below are fictional course samples.` 五区均含 `sourceType: 'sample'`，坐标字段只有局部 SVG 的 x/y、围挡和路径，未提供经纬度、地理坐标系或官方线路来源。

| ID | 当前英文名称 | 当前数据性质 |
| --- | --- | --- |
| Z01 | Esplanade Edge | 虚构施工区样例 |
| Z02 | Market Street | 虚构施工区样例 |
| Z03 | Kampung Baru Link | 虚构施工区样例 |
| Z04 | Waterfront Walk | 虚构施工区样例 |
| Z05 | Community Crossing | 虚构施工区样例 |

这些名称是否与某个现实街区重名，本轮没有逐一地理核验；名称相似不能证明记录真实。当前实际数据为 5 区、6 公告、8 商家、4 反馈样例，商家与反馈均通过 `zoneId` 关联。`feedback.js` 和 `track.js` 都以 `zones.map(zone => zone.id)` 建立合法区域范围；查询页按该 ID 取区域名称。因此，不应将旧 Z01 等 ID 直接改指真实车站，否则历史本地反馈会被解释成新地点。

## 用户本轮变更与实施边界

用户本轮明确提出可引入真实地图（以 Google Maps 为例）、完整地图，并使 3D 更接近真实路径和卫星视图。主线程据此确定：默认本地线路示意仍可离线；真实街道／卫星与地形为用户主动切换的联网视图，五区原功能保留。这里无需再次请求联网地图授权。

主线程正在核实 MapLibre 自托管库与街道、卫星、地形提供方；当前候选不等于已验证可用或已完成许可核对。Google 仅是用户举例，本轮不新增 Google 付费服务或 API key。在线地图可用性、来源标注、服务规则、精度与更新日期应按实际选用的数据分别记录，不推定为官方工程数据。

建议的数据和任务边界：

1. **真实线路参考层**：独立保存线路／站点 ID、名称、来源、发布日期／获取日期及坐标精度。不要用五区 SVG 坐标推算真实地理坐标；粗略描绘须明确标为参考位置。
2. **五区施工演示层**：保留 Z01–Z05、三图层、文字详情、商家入口与 `map.html?zone=Z01` 等链接。未经位置核验，不将五区或虚构改道精确落到真实道路。
3. **交互状态**：切换地图视图／四语不清空五区选中、图层、表单或查询；真实站点与示例区域使用不同标记语义。真实站点详情不虚构现时施工状态。
4. **联网失败**：解释底图暂不可用并提供回到本地示意图的操作；反馈、查询、公告及商家演示仍由本地数据工作。
5. **如未来要全线每站可提交反馈**：那是另一次数据范围变更，需要明确新的 location/zone 结构、旧记录兼容与测试，不能靠重命名五区完成。

## 首页介绍与 Excellent 的对应

首页工程介绍应先说明这是槟城珍珠线项目，再说明岛内与大陆连接、机场及交通枢纽联系等已核实信息，最后导向线路概览与社区施工任务。当前建设阶段、站点数、长度、日期若来源不一致，先省略数字或明确其适用版本，不自行补全。工程事实与五区课程演示应分别说明。

线路入口可指向 `map.html?view=schematic`，示例影响入口保留 `map.html?zone=Z01`。公告、商家、反馈提交和跟踪仍须容易到达。这一安排支持校方的项目定位、功能完整与导航一致要求，但不能据此保证 Excellent 分数；正式模型及解释、十页报告、真实 AI 使用记录和学生本人演示仍需完成。

## 本次核对范围

本次完成文档全文／表格阅读、PRD 条款定位、当前数据结构与引用关系检查。未在此报告中确认在线地图提供方可用性、官方全线数据完整性、浏览器表现、离线回退、四语母语审核或评分结果。
