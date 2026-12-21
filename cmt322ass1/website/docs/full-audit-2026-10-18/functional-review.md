# 六页与五功能代码审查

日期：2026-10-18。范围：现行 PRD V1.3，以及六个 HTML 实际加载的页面模块和共用导航、语言、地图与反馈数据模块。只读审查；未修改 runtime、PRD、数据或部署。

本记录是代码和单元测试证据，不声称已经做过浏览器复现。浏览器结果由本轮总审查单独补充。现行地图入口是 `map.html → route-page.js`；旧 `map.js` 未被页面加载，不能将其旧 Z 区逻辑当作当前界面行为。

## 本轮实际执行

- 完整核对 `E:/web/PRD-MutiaLine-Hub-V1.3.md`，尤其 §4–9、§12。
- 阅读 Home/F1/F2/F3/F4/F5 实际页面模块，以及 common、i18n、source-controls、navigation-context、course-panel、construction-impact、impact-overlay、route-geographic、feedback-store、stakeholder-content。
- 在 website 运行 `node --test tests/*.test.mjs`：93 tests，93 pass，0 fail，0 skipped。完整新日志为同目录 `unit-tests.txt`。测试覆盖数据契约、反馈存储错误与迁移边界、路线来源、图层、导航 helper 等，不能替代页面交互验收。

## 建议优先处理的问题

### F-01 / P2：商家深链接关闭弹窗可能不能恢复可用焦点

- 代码事实：`assets/js/directory.js:16` 仅预展开首家示例/官方商家。`:137` 深链接自动打开时，把 `business-open-<ID>` 作为返回焦点；非首家按钮在折叠的 details 内。
- `assets/js/common.js:97–98` 只检查节点是否仍连接，直接 focus，不检查它是否处于折叠区域或是否能接收焦点。
- 复现路径：从地图 DB07 入口跳转，或直接打开 `/directory?source=demo&business=DB07`，用 Esc/关闭按钮关闭。复核焦点应返回 DB07 的可见 summary 或已展开的详情按钮，而不应落到 body。
- 对照：PRD §4.3 共用弹窗、关闭返回及键盘交互；§6.3 明确关闭焦点保持。
- 建议：深链接请求的记录先展开并以可见 summary/按钮作为返回目标；共用 close 流程检查可用性，必要时回退到目录标题。手动打开的原有返回行为继续保留。
- 状态：主审查已在公网复现并回报：关闭 DB07 深链接弹窗后 `document.activeElement = BODY#top`，对应 details 仍为 closed。本子审查未独立操作浏览器。

### F-02 / P2：商家详情未兑现 PRD 的车辆与行人通行说明

- 代码事实：`assets/js/directory.js:44–45,98` 详情只渲染营业时间、通用入口说明、位置说明、站点和跳转链接；没有读取关联 scenario 的 vehicleAccess/pedestrianAccess。
- `assets/js/demo-impact-data.js:113–133` 的商家 accessNote 主要为“青色路线到达示例接入点”的通用说明。已保存的具体道路序列在关联情境的 vehicleAccess/pedestrianAccess 中（`:65–72,85`）。
- 对照：PRD §6.3（第 230 行）要求每家提供“完整营业时间、位置描述、临时入口和车辆/行人通行说明”。目前存在地图链接，但用户在商家详情中不能直接读到这两种通行摘要。
- 复现路径：`/directory?source=demo&business=DB01`，观察详情；对比对应 S07 地图情境的具体路线文字。
- 建议：详情从同一 scenario 引用车辆/步行摘要，避免复制第二份数据；官方地点继续保留未知，不拿课程描述填补。
- 影响：不阻断跳转，但属于已承诺功能内容未完整呈现，影响 F3 的独立可用性。

### F-03 / P2：地图缩放控件标签与实际动作不一致

- 代码事实：`assets/js/route-geographic.js:57` 将 NavigationControl.ZoomIn 设为 `r.locate + ' +'`，ZoomOut 设为 `r.fit + ' −'`。`route-strings.js:22,25,49,52,73,75,94,96` 对应“定位车站 / 查看完整线路”及其他语言同义文本。
- 实际组件是 `new ml.NavigationControl`（`:64`），这两个控件执行常规 zoom in/out，不执行 station select 或 fit route。
- 复核路径：街道或卫星视图查看放大/缩小按钮 title/aria-label；简中分别会描述定位车站和完整线路。
- 建议：增加四语独立“放大 / 缩小”文案，现有定位、全线按钮继续使用自己的标签。无需新增功能。

### F-04 / P3：无效/模式不匹配的商家深链接被静默忽略

- 代码事实：`assets/js/directory.js:136–137` 仅在找到 requested business 时打开；未找到没有提示。公告已在 `announcements.js:18–22` 提供同类无效请求提示。
- 复现路径：`/directory?source=demo&business=DB99` 或 `/directory?source=official&business=DB07`，仅显示普通目录，用户无法知道请求的店铺未找到或不属于当前模式。
- 对照：PRD §4.3 对适用交互规定正常、空结果、错误三种状态；MODE-01 深链接边界。
- 建议：提供四语模式内未找到提示，保留目录和切换模式入口，不能自动显示其他商家作为请求结果。

## 可优化但不应当作阻塞问题

1. **本地示意的目标商家识别**：地理视图使用 `route-page.js:32` 的 selected 标记；本地局部 SVG（`course-panel.js:6,25`）没有接收 selectedBusiness，所有入口同样式。DB07/DB08 均有 ID 可识别，因此不是错误地点，但 F3→F2 的离线体验可以更明确。建议共用选中 ID，在局部图和文字列表标出目标店铺。
2. **地图页每日时段**：`course-panel.js:35` 仅渲染开始、结束、预计完成日期，未渲染现成 dailyWindow（08:00–18:00）。公告已显示每日时段。主审查已在公网 S20 页面核对同样情况。建议地图直接使用共享 sourceWindow/dailyWindow，减少另跳公告才能确认时段的成本；本项不等于缺少数据。PRD §6.2 列开始/结束/预计完成日期，§8.1 约定 dailyWindow 数据，MAP-02 使用“状态/日期完整”；没有逐字要求地图一定显示每日时段，故作为清晰性完善建议，不夸大为明确硬性漏项。
3. **刷新/返回的规格含义需写清**：PRD §5 明确的是切换语言保持当前操作状态；§12 LNG-01 的“切换及刷新/跨页”可能被解读为所有筛选、表单草稿也要刷新保存。当前公告/目录分类仅内存变量（announcements.js:11,110–114；directory.js:10,102–106），地图官方类型/仅所选过滤也仅内存；表单不承诺草稿刷新保存。语言、资料模式、有效站点/情境/图层 URL、合法跟踪 ID 可以恢复。建议 PRD 将“语言跨页持久化”和“语言切换时保留操作”拆开；只有团队确实需要才另规定筛选 URL/草稿策略，勿把敏感正文放 URL。

## 已具备的关键契约

| 环节 | 本次代码/测试观察 | 证据 |
| --- | --- | --- |
| 首页 → 功能 | 三类服务入口各两个，保留当前资料模式；最新公告复用当前集合 | home.js |
| 公告 → 地图 | 示例携带 station/scenario/notice；官方无已核实站点关联时不猜站点 | announcements.js:55–58 |
| 地图与图层 | 五情境按真实站点选择；三层过滤独立，步行关闭同时隐藏入口；official 不借用课程几何 | route-page.js、impact-overlay.js；本轮相关单测通过 |
| 地图 → 商家 → 反馈 | 地图传 business ID，目录按有效 stationIds 构建反馈链接；仅预选站点，无正文代填 | route-page.js:92–94、course-panel.js:25,39；directory.js:48–54；feedback.js:12–16 |
| 校验与提交 | Unicode 码点、首尾 trim、类别/地点/同意/邮箱校验；失败保留表单并聚焦错误；成功写存储才跳转 | feedback-store.js、feedback.js:109–134；store tests |
| 资料模式闭环 | helper 只允许必要非敏感导航字段；F4 成功跳 F5 保留 source；F5 返回地图保留 source 和 locationId | navigation-context.js、feedback.js:128、track.js:35,62–68；navigation tests |
| 新反馈状态 | sourceType local，history 一次 Submitted，expectedReplyAt null；不写机构角色/资料模式字段 | feedback-store.js:177–185；store/navigation tests |
| 查询错误 | 空、格式错、不存在、损坏、读取失败分开；规范化大小写；不拿样例冒充查询结果 | feedback-store.js lookup、track.js:56–70；store tests |
| 历史兼容 | v1 原 Z 位置只读，v2 名称快照；双版本同 ID/坏数据报错，不静默选择或迁移 | feedback-store.js、track.js:18–35；store tests |
| 四语与职责 | 数据/新职责有四语；自由输入不翻译；样例角色仅解释已有事件，本地仅保存回执 | i18n.js、stakeholder-content.js、track.js；data/stakeholder tests |

## 未验证与报告边界

- 本子审查不使用浏览器；焦点、手机布局、实际语言切换、online failure、BFCache、各页完整操作由主审查执行并记录。
- 单测使用可注入 storage 验证拒绝、损坏、冲突，不等于实际浏览器已模拟存储失败。
- 既有代码的 safe text rendering 和数据来源边界已阅读；未执行安全渗透或屏幕阅读器审查。
- 未核对远程现实交通数据是否在审查当日新增版本，本次重点是当前课程功能和 PRD 的实现一致性。
- 本代码审查未发现必须以登录、后台、真实通知或自动状态推进来填补的缺口；这些继续属于阶段外。

## 已排除的初始疑点

空结果旧字符串曾看似只要求选择 All 类别，但 `info-strings.js:420–427` 在模块加载末尾覆盖为“全部类别和全部车站”。最终文案正确，不作为缺陷。不要以文件前段历史定义或旧 map.js 推断当前用户行为。
