# MutiaLine Hub 组件与数据维护

现行基准为 [PRD V1.3](../../PRD-MutiaLine-Hub-V1.3.md)（2026-10-18）及用户最新本站工程介绍子页指令。现为六主页面加project.html内容子页、五功能、四语；主导航仍六项。V1.3恢复真实地图上的完整课程示例，默认source=demo、view=streets；官方资料作为source=official参考。旧Z区独立展示、本地SVG唯一地图和新反馈v1已被替代。原始Word、V1.1、V1.2及旧验收记录用于历史追溯，不作为当前实现约束。

## 维护入口

| 文件 | 现行职责 |
| --- | --- |
| 六个主HTML及project.html | 首页、公告、地图、目录、反馈、查询的语义入口，以及工程介绍内容子页；主导航仍六项 |
| assets/js/common.js | 公共导航、菜单、语言入口、页脚和原生详情弹窗 |
| assets/js/i18n.js 与 *-strings.js | 四语取值、状态保持、日期格式化和界面文字 |
| assets/js/data.js | 官方参考公告、派生资料和真实商业地点；不以demo字段填补未知官方事实 |
| assets/js/official-impact-geometries.js | 官方几何与核查状态；本轮空FeatureCollection，不与作者课程图形合并 |
| assets/js/demo-road-network.js | 归档OSM生成的roadScenarios、连续路径、模拟封闭、虚构接入点及溯源 |
| assets/data/course-road-network.geojson | 可下载派生路网/课程几何，保留OSM署名和ODbL说明 |
| assets/js/demo-impact-data.js | 5课程情境、6公告、8虚构店、GeoJSON与内部来源性质 |
| assets/js/route-data.js | 真实地图背景的官方22项站点目录、暂定性质和附近地点来源 |
| assets/js/route-geography.js | 参考坐标、路线几何、版本和精度说明；S17坐标为空 |
| assets/js/route-page.js、route-diagram.js、route-geographic.js | 统一地图控制、本地线路示意、在线街道/卫星地形 |
| assets/js/construction-impact.js、impact-strings.js | 施工资料开关、类型/选站筛选、来源详情及四语说明 |
| assets/js/home.js、announcements.js、directory.js | 已收录资料展示、筛选、来源和详情/站点深链接 |
| assets/js/locations.js | 新反馈站点目录与历史区域名称分离 |
| assets/js/legacy-data.js | 原Z区与历史反馈样例，只读兼容；不作为新的公开地理/施工数据 |
| assets/js/feedback-store.js、feedback.js、track.js | v2写入、v1兼容读取、校验、编号、查询和四状态 |
| assets/css/styles.css、route-explorer.css 等 | 现行视觉与响应式；保留品牌和官网组件方向 |
| server.mjs、Dockerfile、compose.yaml、nginx.conf | 本地同源服务、容器及运行资产打包 |

map.html 当前加载 route-page.js。旧 map.js、map-impact.js、map-three.js、map-neighbourhood.js 及旧CSS文件存在，不代表仍应挂载；不能因看到历史文件就恢复Z区地图。

## 四人维护边界

| 建议负责人 | 范围 | 共同约定 |
| --- | --- | --- |
| 成员1 | 公共模块、共享契约、样式、集成及README | 统一ID、分类、翻译键和来源口径 |
| 成员2 | 首页及公告 | 课程/官方分别共享公告，示例日期明确作者设计，官方未知发布日期在后 |
| 成员3 | 真实地图、施工资料及目录 | 课程情境/三图层/入口完整可用；官方几何单独核查，未知不当作无影响 |
| 成员4 | 提交、存储及跟踪 | 新v2写入成功才跳转，旧v1只读保留原区域，不模拟受理 |

角色不对应虚构姓名，正式提交前填真实分工。共同文件先明确当次维护人；修改完成后记录实际检查范围，不沿用旧测试计数。

## 两种资料性质与数据契约

课程状态统一相对于 demoAsOf=2026-10-26 的固定虚构快照；这不是系统当前日期、核查日期或政府日程。所有课程记录/Feature带相同 asOf；完整示例时窗含起止日期及每日08:00–18:00，不能只显示每日时间而省略示例日期。

资料模式source为demo或official，URL使用?source=demo|official；默认demo。地图view默认streets，另有schematic/satellite。scenario=DEMO-Sxx选相应站点；其他站仍可选，无情境不替换用户选站。公告、目录及地图关联链接保持对应资料模式，不能只改标签而混用集合。

| 集合 | 现行要求 |
| --- | --- |
| demoAsOf | 2026-10-26固定虚构快照，状态以此为准，禁止按真实系统日推断工程进展 |
| demoScenarios | DEMO-S07/S08/S09/S19/S20，关联S07/S08/S09/S19/S20；status为planned/inProgress/completed，示例起止/预计完成和四语车辆/行人/影响完整 |
| demoAnnouncements | 6条，roadClosure/progressUpdate/officialStatement各2；声明类也是课程模拟，日期非政府日程 |
| demoBusinesses | 8虚构店，food/retail/service三类、营业/停业两状态，完整示例营业时间与入口/通行 |
| demoGeoJSON | 15个情境图形：每情境hoarding Polygon、detour LineString、pedestrian LineString |
| demoBusinessGeoJSON | 8个入口Point，properties.type为entrance；入口必须为对应OSM步行路径节点并保存entranceReference，不能用无关点冒充联动 |
| demoDataNotice | en/ms/zh-Hans/zh-Hant数据性质元信息保留；公共通用性质由共享页脚四语说明，不再要求模式附近、记录徽标或demo详情重复渲染 |
| 官方参考 | data.js已有公告/商业地点与来源；未知日期/营业/入口为null/unverified，配准失败的官方几何不造 |
| 官方站点背景 | route-data.js的22站；参考坐标独立维护，S17为空 |

全部课程数据仍标sourceType:'demo'、example:true。车辆/行人路线必须由已归档OSM连续node/way子段生成，记录原节点顺序、分段、方向、连接、模式相关通行标签与源哈希；不再使用站位偏移/旋转折线，也不把断开路网用直线补连。模拟封闭范围依真实道路选择的子段设计，尺寸属于作者假设；入口为所选步行线上的虚构接入点。OpenStreetMap来源只证明路网参考，不证明现场可通行、真实商家入口或政府管制。生成契约如下；字段存在不代表独立核对已经通过。

assets/js/demo-road-network.js导出roadScenarios[stationId]，包含：

- source:{provider,url,license,retrievedOn,snapshot,sha256,bbox}；源SHA-256对应归档.osm，不能以生成日期代替OSM对象版本。
- detour/pedestrian/closedSegment各含geometry:LineString、steps:[{wayId,fromNodeId,toNodeId,direction}]、lengthMetres、wayNames。方向与相邻节点对应原way顺序；查验连接时同时核对steps和坐标。
- closedWayName为模拟封闭所在路段名称。hoarding为模拟Polygon，hoardingDesign为widthMetres:4、startFraction:0.22、endFraction:0.78、measured:false；4米是设计参数，不是道路宽度测量。
- entrances以DBxx索引，值含nodeId/wayId/coordinates/kind:fictional-premise-network-access-point。来源节点真实，店铺及入口语义虚构；不再要求首店在终点、次店倒数第二点。
- ways、nodes、localContext、notes保留来源背景与限制。步行路线可能借用未独立绘制人行道的道路走廊，不可据此宣称独立无障碍步道。

scenario.roadNetwork引用对应对象，scenario.geometry使用三层几何；geometryProvenance.kind为osm-network-course-scenario、osmGeometryUsed:true，realWorksVerified/navigationSuitable仍false。商家以entranceReference保存入口依据。衍生数据可从assets/data/course-road-network.geojson下载；保持ODbL与© OpenStreetMap contributors署名。

情境geometry包含hoarding/detour/pedestrian，商家entrance/geometry为Point。三个开关真实控制各图层，选站/情境标记保留；文字替代与局部SVG同步显示状态、日期和入口。至少一条步行线确实连接虚构店入口。不得以“尚未核实”替代作者已经设计的完整演示字段；未知规则只应用于声称现实事实的官方参考。

商家店铺及入口的设计性质由全站（含工程子页）页脚短提醒与默认折叠详情统一说明，正文和demo详情不重复示例标签或通用声明；不把课程前缀加到名称/按钮，不能拿真实商业地点编造闭店/入口。官方参考与demo业务实体使用不同ID，模式切换清理另一模式覆盖物。新反馈只带station预选位置，不擅自填写用户标题/描述。

## 真实路网来源与检查边界

五份原始 .osm 与 Sxx-network.json 位于 road-network-2026-10-18/sources/。download-manifest.json记录实际bbox、采集时间、HTTP状态、文件大小及SHA-256；network文件保留node/way/relation、原坐标、标签、版本和OSM对象修改时间。采集日期、对象修改日期、课程虚构快照必须分开。

源文件中的所选way完整节点不等于整个路网或relation成员完整。data-quality.json记录关系缺失成员；仅平面相交不能连接，需共享node ID并结合bridge/tunnel/layer。单行、车辆/步行禁行、私人、barrier及可用转向限制应按模式处理；缺失标签或不完整关系不能解释成已核实许可。

建筑核查应说明实际使用的way/relation覆盖和组装限制。无相交只能表述为未与已取得、有效的建筑几何相交，不能称现场无障碍或全城市建筑都检查过。不得通过画圆滑曲线/任意补点掩盖不连通；若换路线要从原始连续节点重新生成，并保持图层与入口来源一致。

署名使用© OpenStreetMap contributors及copyright链接；原始和派生路网保留ODbL-1.0说明。研究下载为离线建图输入，不把OSM编辑API变成生产网页每次访问的路由服务。详细采集和限制见 [路网来源说明](road-network-2026-10-18/README.md)。

## 官方资料及配准维护

官方资料的类别、原文、日期、stationIds和来源逐字段核查。只有明确关系才归站；仅有道路/地标则保留未关联文字入口。官方时间窗过期不证明道路已恢复；规划评估不证明正在封道，未知发布日期不能由文件目录猜测。四语摘要以原文为准。

六份官方交通PDF继续独立研究。可绘制官方几何需保留原页图像、图纸修订、坐标基准、控制点和独立检查点、转换脚本/方法、误差与限制；只有局部示意箭头或无法定位时保留文字，不用demo几何“填洞”。来源相关站点棕点仅表示关联，不是封路现场点。

上一轮六份PDF直连下载均403，未找到可视核验的本地原页，未获得有效控制点；采纳官方施工几何为0。officialImpactFeatures为空FeatureCollection；六条核查状态为source-image-unavailable、geometryAccepted:false。这不证明官方图不存在或现实没有影响。逐份阻碍与后续依据见 [REVIEW.md](traffic-diagrams-2026-10-18/REVIEW.md)，不得将待核控制对象写成已测控制点。

底层19个PEGIS旧站位、2个EIA表点与S17空值不变。岛内虚线是参考站位连接；跨海实线来自EIA物理78页/印刷76页、修订2025-09-04图件，较晚2025-12-19工程细图未可靠配准，不称最新定稿，不补连旧S19间隙。默认街道和卫星地形均不能提升上层资料精度。

MapLibre/OpenFreeMap/EOX/Mapzen署名与许可保持。在线失败可回本地线路与课程局部示意；核心demo数据和业务本地可用。键盘、手机、减少动态效果、资料模式、选站、图层、筛选及四语状态共同验收。

当前路网出处与修订在 [真实路网资料目录](road-network-2026-10-18/)。上一轮 [课程草图设计](traffic-diagrams-2026-10-18/DEMO-DESIGN.md) 保留历史，其站位偏移规则已被用户替代；官方六PDF不可配准的研究结果仍按对应来源记录。旧 [V1.2整合记录](integrated-impact-2026-10-18/) 只作历史，不恢复其“只允许官方信息”的限制。

## 四语与时间

固定译文采用en、ms、zh-Hans、zh-Hant对象。所有已定义界面、未知值、历史说明、来源性质、错误和空结果均补四语；马来语仍需团队母语审核。切换语言保留筛选、地图视图/选站、展开项、表单、弹窗记录和查询结果；用户原文不翻译。

反馈时间由存储模块写Date.toISOString()；页面按Asia/Kuala_Lumpur显示，编号日期也按马来西亚时区。课程日期使用明确设计的date-only值，固定虚构快照及日期性质在共用页脚说明；官方来源只有日期时保存YYYY-MM-DD、不制造时分，完全没给时保留null。格式化字符串不能反写成数据日期。

## 反馈v2及历史兼容

语言键仍为mutialine.locale.v1。每条新反馈写mutialine.feedback.v2.<ID>，schemaVersion:2，使用locationId和创建时的四语locationNameSnapshot；正文、类别、编号等其余规则保持。新反馈history只有Submitted，expectedReplyAt:null；不计时自动推进、分派或发送通知。

旧mutialine.feedback.v1.<ID>按原schema及Z01–Z05校验，显示原区域名和历史区域含义，只读、不批量改写、不映射真实车站。四条预置记录仍展示Submitted、In Review、In Progress、Resolved；其参考记录性质在共用页脚说明，并非对真实站点的投诉或真实机构办理结果。

查询先检查固定样例，再读取v2/v1；相同ID双版本占用返回corrupt，不静默选一个。编号生成避开双版本及样例。保存失败保留输入、不跳转；坏数据原样保留并说明读取失败。用户自由文本、标题及URL参数作为普通文本处理，使用esc/textContent；不以innerHTML执行用户文字。

同源规则仍适用：localhost、公网、127.0.0.1、不同端口/协议、不同浏览器的记录不自动共享。邮箱只在本地保存，不在查询结果显示也不发邮件；URL不携带邮箱或描述。清除站点数据和私密会话结束可能删除本地记录。

## 资源与检查

沿用现有品牌、字体和官网视觉，图片存assets/images并维护SOURCES.md；地图资料、校方Word和研究PDF不放进公网运行资产。图像存在及来源合法不证明公告现况、商业营业或工程精度。

- 改数据：分别检查课程数量/完整字段/内部demo标识和页脚性质说明与官方来源/日期/stationIds/null语义；检查地图与公告共享内容、首页排序和商业地点链接。
- 改地图：逐点检查OSM节点来源、连续way方向、车辆/步行适用标签和模拟封闭关系，禁止穿楼及跨空缺连线；同时检查默认demo/街道、五情境/三开关/步行接入口、22站与S17无假点、三视图和四语状态及失败回退。
- 改反馈：检查v2写入/地点快照、旧v1原义、重复ID冲突、存储拒绝/损坏、新反馈只Submitted与成功跳转顺序。
- 改公共UI：在375/768/1280px及四语检查相关页面、键盘焦点、弹窗、长文本和状态保留。
- 改资源：分别检查本地功能断网可用与在线视图联网加载；旧阻止外站的浏览器脚本不能验证卫星图通过。

前轮修复见 [服务细节修订](service-polish-2026-10-18/CHANGE-SCOPE.md)；前轮页脚集中见 [范围记录](footer-notices-2026-10-18/CHANGE-SCOPE.md)；前轮精简页脚见 [范围记录](footer-compact-2026-10-18/CHANGE-SCOPE.md)；当前范围见 [本站工程子页修订](project-introduction-2026-10-18/CHANGE-SCOPE.md)，实际验证/发布另记当前目录；[真实路网验收记录](road-network-2026-10-18/ACCEPTANCE.md)仅说明路网当轮结果。旧2026-10-16维护规则中的Community Road、B01步道及五区SVG均为历史示例，相关历史研究目录保留供追溯，不作为现行数据来源。不得把旧报告、旧截图或本文件里的操作要求写成实际已通过的检查。

## 服务细节、文案及契约维护（2026-10-18）

- 商家详情车辆/行人摘要直接取关联scenario的vehicleAccess/pedestrianAccess，保持四语和来源一致；不能复制另造道路文本。官方地点未知时继续说明未核实。
- 深链接打开商家弹窗前展开对应目录项，关闭返回可见焦点；地图指南/来源的open状态和summary稳定标识在语言重绘后保持。缩放辅助名称须准确翻译为放大/缩小，不复用定位车站/查看全线。
- 图层label有效点击高度至少44px；所识别小字的实际前景/背景组合达到4.5:1。修改后做针对性布局与交互核查，不借此宣布整站认证。
- 公共界面去掉CMT322/Part A/课程年份及反复课程说明，模式改为服务信息/官方资料；通用作者情境、虚构商家与日期、真实路网限制和反馈性质集中全站（含工程子页）页脚短提醒与默认折叠详情，正文及demo详情不重复示例标签。官方具体来源/日期/未知精度及必要同意、本地保存回执保留。内部sourceType、example、asOf、geometryProvenance、数据ID及许可证不随文案重命名；真实来源与作者情境仍隔离。
- 反馈回执必须说明仅本浏览器、未送机构，新记录只有Submitted。职责解释不是受理事件，不增加角色字段、后台或登录。现行接口以 [FEEDBACK-CONTRACT.md](FEEDBACK-CONTRACT.md)为准；新v2、旧v1只读规则保持。
- 语言选择保存到既有键；切语保留当前表单/筛选/展开项/查询。该要求不承诺所有状态刷新或跨页持久化，不新增草稿键、不将用户正文放进URL。

当前验收与历史索引见 [ACCEPTANCE.md](ACCEPTANCE.md)。原始Word和旧记录保持，正式报告、模型与演示材料不在本轮修改范围内。

## 页脚资料说明维护（2026-10-18，当前）

用户明确要求通用性质说明集中页脚，正文优先服务内容。全站（含工程子页）页脚使用同一组四语文本，默认常驻一条简短真实性/导航/本地反馈提醒；完整服务资料、地图说明及反馈说明放在默认折叠的“资料与使用说明”，包含五情境/八商家/2026-10-26固定快照、OSM路网与现场未核查边界、本地反馈及预置参考记录性质。图片来源链接位于资料展开区；地图原始出处和路网依据继续分别默认折叠。此前三段常驻要求已被用户最新指令取代；同页切换四语、资料模式或地图选站保持各展开值和有效焦点，不新增刷新/跨页持久化；许可证、官方原始证据与具体未知不删。不要在后续维护时重新把通用“示例数据”徽标或声明加回卡片、地图图层和demo详情。

source=demo|official、sourceType、example、asOf及几何溯源等内部契约继续保持；中性公共名称不改变数据事实。当前实际测试与部署另记footer-compact-2026-10-18/，前轮记录在footer-notices-2026-10-18/保留，本节不预写成功结果。

## 精简页脚与列表页头维护（2026-10-18，当前）

维护时保持一条常驻短提醒与默认折叠详情的层级，不再把完整三段资料声明默认铺开。详情区应可键盘展开且四语含义一致；检查同页语言/模式切换保留展开状态。公告和商家目录页移除用途不清的鼠标形纯图标跳列表入口及其专属多余间距，正常滚动、筛选和详情行为保持；不误删首页有效服务导航。必要同意/保存回执继续真实简短，新反馈仅Submitted，无登录或后台。范围与实际验证分别记录于footer-compact-2026-10-18/。

## 本站工程介绍子页维护（2026-10-18，当前）

首页工程区只保留“了解工程”单一主操作，使用统一内部链接构造进入project.html，携带有效source=demo|official并沿用同源语言。子页使用自主整理四语工程内容及共同页头/精简页脚，提供返回首页、地图和公告入口，主导航仍只有原六项；不可把工程介绍误计为第六业务功能。原恰好六物理页面限制由用户本次授权覆盖，现为六主页面加一个内容子页。

官方原始来源、日期及限制保存在子页页脚展开区，不用官方外链替代主阅读入口。不编造当前施工进展、确定开通日、最终工程线位或政府背书；规划/历史资料不改写为已发生事实。增加或更新内容时同步四语并核对出处；未提供的时间和状态保留未知。

部署和本地服务的HTML打包、路由、资源检查及页面清单必须覆盖project.html，不能仍只复制原六HTML；保留原六页回归和子页四语/内部链接/展开来源检查。实际验证和部署另记project-introduction-2026-10-18/，不由文件存在推定已通过；旧验收只证明旧范围。几何、数据ID及反馈schema不改，无登录后台，新反馈仍仅Submitted。
