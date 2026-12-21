# 逐页官网对照与 3D 增补

本轮依据是用户已提取的 MRT Mutiara Line 公共页面，位于 `E:/web/laluan-mutiara/public/`。原站各页用途与本项目不完全相同，因此对照的是布局、摄影窗口、组件和交互节奏；课程数据、六页五功能及四语契约继续来自 PRD。不是把 WordPress 镜像作为应用运行底座。

以下表格保留前一轮逐页映射作为历史记录。Home 行的三块拼接入口已由下方“首页当前修正”取代；其余页面映射不因这次首页修正而变更。

| 本项目页面 | 官网依据 | 前轮应用方式（历史记录） |
| --- | --- | --- |
| Home | 首页异形三图轮播、全景图片区、EAEL 图片入口和 Related Topics | 保留轮播，引入全景图片与三块拼接入口、两张关联入口；五项服务仍可直接进入 |
| Announcements | `/traffic-annoucement/` 的施工首图、灰底筛选区、单列宽公告 | 独立施工主题首图、日期 pills、蓝色字段标签和护栏背景；类别筛选与本地详情来自 PRD，未新增官网地点/日期查询功能 |
| Impact Map | `/lrt-mutiara-line/` 的灰蓝路径描画、灰站点和黄色选中节点 | 五个示例影响区的 2D 总览、三图层与通行详情；另加用户选择的可切换轻量 3D 总览 |
| Business Directory | LRT 页面分类 tabs 及窄屏折叠内容 | 分类筛选、可展开的商家信息与详情；官网商业主题图片只作为装饰，不代表示例商家实景 |
| Submit Feedback | `/faqs/` 的宽幅浅蓝背景和线性布局；技术页的分隔式折叠组件 | 表单和辅助说明适配这些组件，保留校验、输入、同意项与浏览器本地保存 |
| Track Status | FAQ 的长搜索框及分隔结果；进展页的日期信息节奏 | 编号查询、四个既有示例及真实本地反馈历史；未虚构自动处理进度 |

## 首页当前修正（2026-10-17）

此前把源 DOM 中存在的三块 EAEL bento 当作可见首页模块是不准确的。提取文件 `E:/web/laluan-mutiara/public/index.html` 中，bento 父容器 `78c70ee` 同时带有 `elementor-hidden-desktop`、`elementor-hidden-tablet`、`elementor-hidden-mobile`；Public Inspection 的关联入口 `2de4022`、`0f44bc0` 也在全部断点隐藏。当前首页因此移除 bento，只保留两张可见 Related Topics，不复刻隐藏的 Public Inspection 卡。旧映射、旧图片来源条目保留为历史，不作为当前可见界面的证据。

当前实现依据 `assets/js/home.js`、`assets/js/home-motion.js` 与最后加载的 `assets/css/home-reference.css`：

- **Hero：** 三图与49%宽标题块共用图片 grid 行，标题进入左下切口；导语、任务操作和控制器在后续正常流行，手机允许文案增高。品牌标题和整个 statement 块上移（2000ms），statement 延迟（50ms），不是逐行错峰。三图停留（5000 / 5000 / 4500ms），整轮（14500ms），交叉淡化（1500ms cubic-bezier(.76,0,.24,1)）。暂停、焦点、hidden、离屏及 reduced-motion 按代码控制；语言重绘保存 active、paused、remaining、introTime，并销毁旧计时器、动画和观察器。
- **Panorama：** 保留 `ref-penang-panorama.jpg`，文字、引号与遮罩位于右侧；≥1101px精细指针环境在 hover / focus-within 时显现，移动端、触屏及紧凑布局常显。
- **宽图地图入口：** 官网原位置是视频窗口。当前使用 `ref-home-transit.jpg` 静态装饰图和真实 `map.html` 链接，明确属于本地功能适配；不声称拥有官网视频、视频海报或播放功能。其下保留五区域入口。
- **公告与五功能：** 最新三条仍按发布时间降序选取并链接原公告详情；地图、反馈在 hero 可达，公告由最新列表及全部公告入口可达，商家与查询由下方两卡可达。
- **Related Topics：** 仅两卡，使用 `ref-home-line.png` 和 `ref-home-transit.jpg`。首次进入时纯淡入（1250ms ease）；>1024px延迟（500 / 800ms），≤1024px延迟（0 / 150ms）。视口内内容、键盘焦点及减少动态效果均有直接显示路径。

本次原样复制两张图片，本地参考图片总数为22张；详见 `assets/images/SOURCES.md` 及 `SOURCES-information-reference.md`。这些图不代表五个示例区域或商铺的真实影像。本节记录源码和参考映射修正，没有新增浏览器通过声明；实际验收另看本轮证据。

## 动效与交互

- 原站 `fadeIn` / `fadeInUp` 在共享层改写为一次性的 IntersectionObserver 显现，只用于下方编辑内容，不让表单和查询结果等待动效；可见内容默认可用，键盘焦点会使目标立即可见。
- 首页轮播与关联卡以“首页当前修正”的时序为准，隐藏、离屏和减少动态效果时停止自动轮播。旧 bento 图片缩放已不属于当前首页行为；保留的箭头位移只作交互反馈。
- 原站悬浮导航、滚动固定导航和移动全屏菜单保留；菜单关闭控件使用独立四语名称。
- 3D 是五个示例区域的示意性空间索引。没有真实地形、建筑模型、地理比例或高程数据，不能把它解释成真实 Penang 线路或施工现场的三维模型。2D 局部图继续承载围挡、车辆绕行、行人通道及入口关联。

## 来源与验证边界

新增图片及其原始路径见 `assets/images/SOURCES.md`，当地复制，不增加运行时外部依赖。参考页面截图仅用于版式核对，部分原站内容需滚动触发才显示；源 DOM/CSS 同时作为依据。

实际本轮检查将在本目录 `ACCEPTANCE.md` 中记录。历史检查不能替代本轮结果。视觉改善不能保证校方 Excellent；模型图、解释、正式报告及学生本人演示仍按此前 PRD 审查中的待办完成。
