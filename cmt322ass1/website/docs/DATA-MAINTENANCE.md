# MutiaLine Hub 组件与数据维护

开发基准为 `assignment1/PRD-MutiaLine-Hub-V1.1.md`。网站采用 HTML、CSS 和原生 JavaScript 模块，共六页。下列分工为四名组员的认领建议；正式提交前填写真实姓名。

## 组件入口

| 文件 | 维护内容 |
| --- | --- |
| `index.html`、`announcements.html`、`map.html`、`directory.html`、`feedback.html`、`track.html` | 六页语义入口及对应模块加载 |
| `assets/css/styles.css` | 公共排版、颜色、按钮、焦点、弹窗和响应式样式 |
| `assets/js/common.js` | 六页导航、演示提示、页脚、手机菜单、语言选择器和共用详情弹窗 |
| `assets/js/i18n.js` | 四语切换、内容取值、语言保存与马来西亚日期显示 |
| `assets/js/common-strings.js`、`info-strings.js`、`map-strings.js`、`feedback-strings.js` | 固定界面文本；每个键均有四语值 |
| `assets/js/data.js` | 五个区域、六条公告、八家商家、四条预置反馈及其四语内容 |
| `assets/js/home.js`、`announcements.js`、`directory.js`、`map.js` | 首页、筛选、详情、深链接及交互示意图 |
| `assets/js/feedback-store.js` | 表单数据校验、编号、结构校验、单条记录存取及错误分类 |
| `assets/js/feedback.js`、`track.js` | 提交表单与反馈跟踪界面 |
| `server.mjs`、`package.json` | 本地静态服务与运行命令；实际地址以 README 为准 |

页面共享同一组数据和显示函数。新增内容时先修改共享模块，再由页面读取，避免首页、列表、地图分别维护不同记录。

## 四人维护边界

| 建议负责人 | 主要范围 | 协作约定 |
| --- | --- | --- |
| 成员 1：公共模块与集成 | 导航、样式、语言模块、共享数据契约、本地服务和 README | 统筹跨页改动；审核稳定 ID、分类、语言键和公共弹窗接口 |
| 成员 2：首页与公告 | `home.js`、`announcements.js`、信息页面翻译与公告内容 | 首页与公告页共用 `announcements`；首页按发布时间取最新三条 |
| 成员 3：地图与商家 | `map.js`、`directory.js`、区域几何、商家入口和地图翻译 | 同时检查区域、路径与商家关联；保留键盘及文字列表入口 |
| 成员 4：反馈闭环 | `feedback-store.js`、`feedback.js`、`track.js`、反馈翻译 | 保持保存成功后才跳转；反馈原文、错误分类和四状态模型统一 |

共同修改 `common.js`、`i18n.js`、`data.js` 或 `styles.css` 前，先明确本次维护人。各页负责人提出所需字段和翻译，由公共模块维护人合并。代码合并后执行受影响功能的验收操作，并把实际环境和结果写入验收记录。

## 稳定数据与关联

`data.js` 导出 `zones`、`announcements`、`businesses`、`sampleFeedback` 和 `historyStrings`。

| 集合 | 固定 ID | 内容与关联 |
| --- | --- | --- |
| 区域 | `Z01`–`Z05` | 名称、状态、影响时段、预计完成、车辆及行人说明、SVG 几何 |
| 公告 | `ANN01`–`ANN06` | 四语标题、摘要、正文、出入说明；`zoneIds` 引用现有区域 |
| 商家 | `B01`–`B08` | 名称、类别、施工期间经营状态、四语时间及位置和出入说明；`zoneId` 引用区域 |
| 预置反馈 | 下表四个编号 | 固定样例、原文及样例译文；`zoneId` 引用区域；当前状态由最后一条 `history` 推导 |

| 区域 | 示例名称 | 关联商家 |
| --- | --- | --- |
| `Z01` | Esplanade Edge | `B01` Kopi Corner、`B02` Paper & Pages |
| `Z02` | Market Street | `B03` Pasar Pantry、`B04` Daily Goods |
| `Z03` | Kampung Baru Link | `B05` Kampung Repair Studio |
| `Z04` | Waterfront Walk | `B06` Bay Snacks、`B07` Seaside Cycle Care |
| `Z05` | Community Crossing | `B08` Community Copy House |

| 预置反馈编号 | 最后状态 |
| --- | --- |
| `FB-20261012-A1B2C3D4` | `Submitted` |
| `FB-20261012-B2C3D4E5` | `In Review` |
| `FB-20261012-C3D4E5F6` | `In Progress` |
| `FB-20261012-D4E5F6A7` | `Resolved` |

ID 是链接、筛选与查询的内部依据，不随语言变化。改名通常只需更新四语显示字段；删除或更改 ID 时，必须同时检查公告、商家、反馈和网址深链接的引用。

固定枚举如下：

- 公告类别：`roadClosure`、`progressUpdate`、`officialStatement`。
- 区域状态：`planned`、`inProgress`、`completed`。
- 商家类别：`food`、`retail`、`service`。
- 商家经营状态：`operatingDuringWorks`、`temporarilyClosed`。
- 反馈类别：`complaint`、`enquiry`、`suggestion`。
- 反馈历史顺序：`Submitted` → `In Review` → `In Progress` → `Resolved`。

所有现有地点、施工安排、路线、商家与处理记录均为课程虚构示例。修改样例时保留界面的演示提示和 `sourceType: 'sample'`。如果后续使用真实资料，先核实并登记来源、日期和用途，再重新审核每条事实及其适用时间。

## 四语文字与时间

内容字段采用 `{ en, ms, 'zh-Hans', 'zh-Hant' }`。`data.js` 内部的 `l()` 按英语、马来语、简体中文、繁体中文的顺序创建该对象。所有必填译文同时维护；马来语由组员审核语义与用词。专有商家名可以保持原名。

固定界面文字写入对应 `*-strings.js` 的四语字典。新增键时补齐四语；修改枚举后，同时检查使用该枚举拼接的翻译键。语言切换通过 `setLocale()` 及 `onLocaleChange()` 更新当前页，保留筛选、地图图层及选区、表单、弹窗记录和查询结果。

预置反馈的 `title`、`description` 保存英语样例原文，另有 `titleTranslations`、`descriptionTranslations` 展示四语样例。用户新增反馈的自由文本保持输入原文。历史说明位于 `historyStrings[语言][noteKey]`，四个键为 `history.submitted`、`history.review`、`history.progress`、`history.resolved`；办结说明应明确结果。

底层日期使用 ISO 时间。样例数据使用明确的 `+08:00` 偏移；新反馈由存储模块保存为 `Date.toISOString()` 的 UTC 字符串。页面统一通过 `formatDate()` 按 `Asia/Kuala_Lumpur` 显示，编号日期也使用该时区。不要把界面格式化后的日期字符串存回数据。

## SVG 地图维护

地图画布为 `viewBox="0 0 900 540"`。每个区域包含：

- `svg.x`、`svg.y`：编号标记中心。
- `svg.hoarding`：SVG polygon 的 `points` 字符串。
- `svg.detour`：车辆绕行 path 的 `d` 字符串。
- `svg.pedestrian`：临时行人通道 path 的 `d` 字符串。

商家 `entrance: { x, y }` 为入口坐标。当前 Z01 步行路径明确经过 B01 入口 `(75, 210)`，地图中相同位置有入口标示。修改这处联系时，同时更新路径、商家坐标、地图入口图形及四语出入说明。

区域标记必须始终保留。三个图层分别控制围挡、车辆绕行和行人通道；改图形后检查开关与语言切换是否保留当前显示状态。每个区域还须可从文字列表选择，详情提供同等信息。已完成及计划中区域的历史或计划线路应在说明中写清适用阶段。

SVG 属于网站交互功能，后续装饰图片不能代替这张地图。图形不按真实地理比例，不应添加实时导航、定位或未经核实的官方路线表述。

## 浏览器存储与隐私

语言设置只使用 `mutialine.locale.v1`。每条新增反馈使用 `mutialine.feedback.v1.<ID>`，包含 `schemaVersion: 1`。固定样例由模块只读提供，提交的新记录通过存储模块写入。

保持同一个 localhost 协议、主机和端口；浏览器、端口或协议改变都会改变存储范围。清除站点数据和结束私密浏览可能导致记录不可用。按单条记录维护存储，避免把所有反馈读出后重写一个数组。

新增反馈仅含实际提交时的 `Submitted` 历史，`expectedReplyAt` 为 `null`；Part A 无自动状态推进或人工管理按钮。保存失败时保留输入并报错；损坏记录须明确提示读取失败并原样保留。

可选邮箱只保存在本浏览器记录中，跟踪结果不展示邮箱，也不发送通知。网址只传区域、公告或反馈 ID。用户标题、描述和查询输入必须作为普通文本处理；新增界面继续使用公共转义函数或 `textContent`，避免把用户文本直接交给 `innerHTML`。

## 后续本地图片接入

装饰图片由组员后续提供，可在网站内创建 `assets/images/` 并放入实际文件。先确认图片文件可用，再增加页面引用；文件名建议使用简短英文与小写扩展名，便于不同系统打开。

推荐接入位置为首页介绍区的装饰视觉，以及商家卡片的可选封面。当前页面由排版及功能图形提供完整内容；新增图片应保持文字内容、导航和功能入口可用。

接入步骤：

1. 登记图片标题、作者或发布者、原始链接、许可、获取日期及页面用途；团队拍摄的图片也记录拍摄者。
2. 把最终图片放入本地资源目录，使用相对路径引用，确保静态服务运行时无外网依赖。
3. 对信息性图片提供四语替代文字；纯装饰图片设置 `alt=""`。有用信息同时在页面文字中表达。
4. 设置图片宽高或固定比例，限制移动端宽度，检查 375px、768px、1280px 布局和加载失败时的可读性。
5. 重新执行受影响页面的导航、语言、键盘和离线检查，记录实际结果。

正式报告截图、模型图和本人演示视频由组员另行制作；开发检查截图可以辅助记录缺陷。

## 修改后的检查范围

每次改动后按影响范围执行 PRD 第 12 章，并在验收记录中写实际操作、浏览器版本、日期及结果：

- 改共享数据：核对数量、枚举、四语非空、关联 ID、影响时段与历史顺序，检查首页公告排序和所有深链接。
- 改翻译或公共布局：检查六页四语、标题、HTML `lang`、菜单、弹窗内切换及焦点恢复；检查已输入内容与选中状态保留。
- 改地图或商家：依次选择五区，切换三个图层，检查入口对应关系、手机上下布局及键盘操作。
- 改反馈：检查字符边界、必填与同意项、邮箱、成功保存后的自动查询、刷新和同源重开查询；区分未找到、存储拒绝与记录损坏。
- 改资源或样式：在三种规定宽度检查四语长文本、触控区域、焦点和弹窗；静态服务运行时检查主要功能的离线可用性。

本文件提供维护规则。验收结论以实际检查记录为准，未执行项目应标明未验证。

## 2026-10-16 展示层维护补充

公共样式位于 styles.css，首页/公告/商家位于 info.css，表单/查询位于 feedback.css，地图位于独立 map.css。颜色与字阶在公共样式统一维护；帮助和错误文字不再使用小于16px的字号。公告采用纵向列表，商家采用目录行，避免重新套入统一多列卡片。

地图新增 Community Road、Market Lane、Market Street 标签；Community Road 支路通向 B01 步道起点。调整标签时需截图复核其与道路、绕行线、区域标记的遮挡关系。道路名属于与文字说明一致的专名，不改成未经核实的真实导航。

最新验收使用 docs/redesign-2026-10-16/。历史 review-2026-10-16/ 保留改版前的缺陷证据。浏览器脚本支持 MUTIALINE_QA_DIR 指定相对于测试模块的证据目录，防止覆盖历史记录。
