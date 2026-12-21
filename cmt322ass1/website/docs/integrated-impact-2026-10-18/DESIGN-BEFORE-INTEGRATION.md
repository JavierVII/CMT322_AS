> 历史快照，2026-10-18 整合前。已由当前 website/DESIGN.md 及 PRD V1.2 替代，不是现行需求，也不是本轮验收记录。

---
name: MutiaLine Hub
description: 直接依据官网的宽幅异形图片、悬浮导航、字体与组件，保留项目身份和原有任务流程。
colors:
  primary: "#0071a1"
  primary-soft: "#e7f2f7"
  primary-hover: "#00597e"
  nav: "#285e75"
  nav-glass: "rgba(28,66,84,0.94)"
  sun: "#fff3a5"
  sky: "#429cc2"
  paper: "#ffffff"
  surface: "#f2f3f4"
  ink: "#323232"
  muted: "#555555"
  border: "#cbd8de"
  amber: "#785b16"
  amber-soft: "#fff8db"
  error: "#a52925"
  home-blue: "#087997"
  home-deep: "#255a70"
  home-yellow: "#e8df88"
  map-blue: "#0071a1"
  map-gray: "#afafaf"
  map-base: "#e8e8e8"
  map-node: "#9a9fa2"
  map-yellow: "#ffea63"
  map-label: "#4e575b"
  map-muted: "#596167"
  map-local: "#ebeff0"
  map-selected-tab: "#e5f0f4"
  merchant-pin: "#e92d1f"
typography:
  display:
    fontFamily: '"Manrope", "PT Sans", sans-serif'
    fontSize: "clamp(32px, 4.05vw, 65px)"
    fontWeight: 650
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  headline:
    fontSize: "clamp(42px, 4.5vw, 80px)"
    fontWeight: 700
    lineHeight: 1.16
    letterSpacing: "0"
  section:
    fontSize: "clamp(28px, 2.7vw, 45px)"
    fontWeight: 700
    lineHeight: 1.16
    letterSpacing: "0"
  title:
    fontSize: "23px"
    fontWeight: 700
    lineHeight: 1.16
  body:
    fontFamily: '"PT Sans", system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif'
    fontSize: "16px"
    lineHeight: 1.65
  label:
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.35
  action:
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.5
rounded:
  field: "0"
  compact-panel: "16px"
  map-local: "24px"
  map-legend: "20px"
  nav: "16px"
  button: "26px"
  panel: "28px"
  card: "50px"
  feature: "50px"
  circle: "50%"
spacing:
  step-8: "8px"
  step-12: "12px"
  step-16: "16px"
  step-20: "20px"
  step-24: "24px"
  step-28: "28px"
  step-32: "32px"
  step-40: "40px"
  step-48: "48px"
  step-64: "64px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    padding: "12px 24px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.paper}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.primary}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    padding: "12px 24px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
    padding: "12px 16px"
    width: "100%"
  navigation:
    backgroundColor: "{colors.nav-glass}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.nav}"
    padding: "0 24px"
  filter:
    backgroundColor: "#d3d3d3"
    textColor: "{colors.ink}"
    rounded: "20px"
    padding: "10px 24px"
  filter-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
  announcement-card:
    backgroundColor: "#fffff2"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "40px"
  map-local:
    backgroundColor: "{colors.map-local}"
    textColor: "{colors.ink}"
    rounded: "{rounded.map-local}"
  map-zone-tab:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    padding: "16px 20px 20px"
  map-zone-tab-selected:
    backgroundColor: "{colors.map-selected-tab}"
    textColor: "{colors.map-blue}"
---

# Design System: MutiaLine Hub

## Overview

**Creative North Star: "Mutiara 社区视窗"**

用户于 2026-10-17 进一步明确：UI 可以直接参照已提取的 MRT Mutiara Line 官网，尽量完整复用其视觉组织、组件和动效，只替换为项目身份，不再混合另一套设计风格。宽幅异形图片、悬浮半透明导航、原站字体、蓝黄配色和组件比例因此作为本轮纠偏依据；六页任务、四语内容和示例声明继续保留。此名称是对已有方向的整理，不是新增品牌提案。

用户最新提供 MRT CORP 字标参考，将品牌方向确定为粗斜大写 MUTIALINE、小号 HUB 与原创流线弧线；流线中加入两处桥索尖峰。桥梁意象参考 [PLUS 的 Penang Bridge 介绍](https://www.plus.com.my/our-expressways/)，仅用于槟城地域关联和连接感，不表示桥梁的精确结构、比例或工程模型。图形和项目字标不是 MRT CORP、PLUS 或政府官方标志，也不代表其背书。此项是本轮用户追加视觉要求，不是原 PRD 规定。

本文记录 2026-10-17 当前实现及本轮逐页官网组件适配；规范数值在 frontmatter，响应式覆盖和交互状态在下文。对应代码为 [公共样式](assets/css/styles.css)、[首页基础样式](assets/css/info.css)、[三页参考组件覆盖](assets/css/information-reference.css)、[首页最终覆盖](assets/css/home-reference.css)、[地图样式](assets/css/map.css)、[反馈样式](assets/css/feedback.css)、[首页动效](assets/js/home-motion.js)、[地图交互](assets/js/map.js)、[2D 区域索引](assets/js/map-diagram.js)及[轻量 3D 索引](assets/js/map-three.js)。产品范围见 [PRODUCT.md](PRODUCT.md)，逐页映射见 [REFERENCE-MAPPING.md](docs/full-reference-2026-10-17/REFERENCE-MAPPING.md)。本文件描述源码实现，不证明母语审校、性能指标或浏览器验收已经通过。

**Key Characteristics:**

- 1760px 内容框、异形宽幅图片和滚动固定的悬浮导航，任务入口保持可直接操作。
- 蓝、白、浅灰为主体，淡黄用于强调，业务状态另有语义色。
- 大圆角信息块、细分隔线、圆形方向控件，默认不靠阴影抬高卡片。
- 导航、菜单和页脚使用转为路径的 SVG 字标；首页品牌标题使用本地 Manrope，正文和功能文字使用 PT Sans 400 / 700，中文继续系统字体回退；持续轮播有控制，状态数据不随动画变化。

## Colors

主色偏冷，淡黄用于与蓝色形成可辨识的强调，白色和浅灰承担内容分层。

### Primary

`primary` 是按钮、链接、主标题和焦点色；`primary-soft` 用于说明和选中区域。`nav-glass` 是桌面悬浮导航的实际半透明背景；`nav` 保留为局部深蓝背景。首页局部蓝色记录为 `home-blue` / `home-deep`；地图当前使用与主操作同值的 `map-blue`，不再沿用上轮地图的局部深蓝。

**The Alias Rule.** CSS 中 `--green` / `--green-soft` 是保留的语义别名，当前映射到 `primary` / `primary-soft` 蓝色。变量名不是要求把界面改回绿色。

### Secondary

`sun` 强调导航当前项和焦点；导航与页脚的 SVG 字标为白色，白底菜单使用深蓝（#214e61）版本；`home-yellow` 用于首页区域到达与方向控件。`map-yellow` 是主图当前选区的常驻外环，不随线路描画闪烁，也不代表施工状态。现有 `sky` 是源码声明的辅助色，不据此新增未实现的配色用途。

### Neutral

`paper` 为内容表面，`surface` 为页面底色；通用正文回到原站中性深灰（#323232），说明为（#555555）。`border` 用于边界和分隔。页尾恢复（#0071a1）蓝底、浅色文字与静态柔光，取消顶部大圆角；首页柔光只作为背景，不表达业务状态。

### Semantic

错误使用 `error`；警告使用 `amber-soft` 及相应深色文字。公告 / 营业 / 施工状态保留各自已实现的标签色；地图主图改为白心灰环、选区金黄外环和文字状态，不再以旧的三色圆点区分区域。`merchant-pin` 表示关联商铺，黑色虚线只是引线。绿色继续用于局部步行路线和相应业务状态，不代表全站主品牌色。

## Typography

**Brand Font / Body Font:** 导航、展开菜单和页脚直接使用 SVG 字标图片，MUTIALINE 与小号 HUB 由 Barlow Condensed ExtraBold Italic（800）转为路径；该字体仅供资产导出，不在网页额外加载。首页 `MutiaLine Hub` 品牌标题继续使用本地 [Manrope variable](assets/fonts/manrope-variable.ttf)，字重（650）、字距（−0.03em）；字体文件包含 200–800 的 `wght` 轴。正文、普通页面标题、双行 hero statement、导航功能链接、按钮和表单继续使用本地 PT Sans 400 / 700，中文字符回退到系统字体。两种新增字体的 SIL Open Font License 1.1 与来源见 [字体 SOURCES](assets/fonts/SOURCES.md)，不请求运行时远程字体服务。

**规格变更说明。** 旧 PRD 使用系统字体；用户要求直接参考官网后，功能界面的拉丁文字更新为本地 PT Sans。用户最新品牌要求确定了 Barlow Condensed 粗斜转曲 SVG 字标与桥线流线，首页品牌标题保留 Manrope。这些均为后续视觉规格调整，不是原 PRD 已经写明的要求，也不修改原 PRD 文本；中文系统字体回退、六页五功能、四语状态保留与离线运行契约不变。

- `display` 为首页品牌标题 `MutiaLine Hub`：本地 Manrope、`clamp(32px, 4.05vw, 65px)`、650、行高（1.08）、字距（−0.03em）；下方四语双行 statement 保留 PT Sans 与中文系统回退，为 `clamp(24px, 2.85vw, 46px)`、400、行高（1.14），每个文案块整体运动，不逐行拆动画。`headline` 为普通页 h1；`section` 为通用 h2；`title` 为通用 h3。首页通用分节标题为 `clamp(30px, 3vw, 45px)`，全景及宽图入口各有局部覆盖。公告、商家异形页头 h1 使用 `clamp(34px, 3.85vw, 65px)`、行高（1.08）；反馈与查询页使用（45px / 1.08）普通标题。
- `body` 为（16px）正文基线。通用导语为（18px），最长（65ch）；首页 `info.heroText` 导语已删除。公告、商家页头导语为 `clamp(18px, 1.45vw, 24px)`、行高（1.5）；反馈、查询导语为（18px / 1.5）。
- `label` 对应桌面导航，`action` 对应按钮。日期、编号和字符计数使用 tabular numerals；用户描述保留换行。
- 手机通用 h1 / h2 / h3 为（38 / 30 / 22px）；商家、反馈和查询页 h1 覆盖为（36px）；公告手机 h1 为（32px）、最大宽度（82%），导语最大宽度（75%），为切口右侧图片留出空间。首页品牌标题为 `clamp(32px, 7.6vw, 42px)`、行高（1.1）；statement 为 `clamp(25px, 6.2vw, 36px)`、行高（1.14）；首页通用分节标题为（32px）。
- 辅助标签在源码中存在（14 / 15px）例外；不能把“正文 16px”写成“所有文字都不少于 16px”。顶部演示折叠提示已按用户要求移除。

**The Font Continuity Rule.** 导航、菜单和页脚使用已转曲的 Barlow Condensed ExtraBold Italic SVG 字标；Barlow 仅用于导出，不加入网页字体加载。首页品牌标题使用本地 Manrope 650；正文和功能组件沿用 PT Sans 400 / 700，中文系统字体回退及四语层级不变。不引入运行时远程字体服务，也不把用户后续视觉要求写成原 PRD 规定或官方品牌资产。

## Layout

**The Wide Frame Rule.** 全站内容容器为 `min(1760px, calc(100% - 64px))`；手机为 `calc(100% - 32px)`。宽屏画面可以宽，表单内部内容仍限制在（720px）。

桌面首页、公告、商家、反馈和查询页导航宽度为 `min(1720px, calc(100% - 104px))`，居中叠在页头图片或 FAQ 长面板上。旧 `utility-bar` 标语不恢复；语言选择改为 `#site-header` 内、导航之前的独立浅色正常流顶栏，桌面高（52px）、≤1024px 高（44px），正文与图片随之下移。上述页面的导航初始 top 仍按正文起点加（24px）计算，通常为（76px / 68px），语言切换与尺寸变化时重新计算。滚动超过 `max(80px, 初始 top - 20px)` 后，仅蓝色导航固定在视口顶部（20px），≤1024px 为（12px）；语言顶栏随页面滚走。共享锚点滚动预留仍为（125px），≤1024px 为（100px）。地图导航初始在顶栏之后正常排布，`syncHeader` 的阈值计算仍取 origin（0）。固定后顶栏继续占原有高度，另以 `var(--nav-height)` 补偿脱流导航，桌面（76px）、≤1024px（68px），不重复添加顶栏高度。

首页图片框宽高比为（1400 / 825），图片使用 contain；图片与标题处于同一 grid 行，标题块宽（49%），外边距为（40% 0 0 1.7%），进入左下切口。`hero-followup`、`hero-actions` 及其专用样式已删除；首屏只保留标题、图片和轮播控件。控件置于 `hero-copy` 内、两层动画 mask 外，以正常流紧跟双行 statement；各端左对齐，桌面顶部内边距（16px），不再独占图片下方一行。标题 mask 下间距为（8px），切口背景不延伸出图片框底部。手机使用（398 / 509）独立图片，标题块宽（95%）、顶部外边距（92%），控件顶部内边距（12px）；标题和控件共同撑开 grid 行，允许长语言自然向下增长。首屏之后的内容间距为（72px），手机（56px）；后续分节间距与主要内容底部内边距仍为（100px），手机（64px）。

本轮复核删除了误当作可见官网模块的三块 bento；原站 bento 父容器和 Public Inspection 关联卡在桌面、平板、手机均标为 hidden，不能因为源 DOM 中存在就加入当前首页。可见模块顺序为 hero、右侧文字全景图、静态宽图地图入口及五区域入口、最新三条公告、两张 Related Topics。地图通过下方 panorama 和 `home-map-feature` 链接进入；公告通过最新公告及“查看全部”进入，商家与查询由 Related Topics 进入；反馈通过六页共享导航、手机菜单及页脚进入，首页仍可到达五个功能。首页最新公告仍为三栏细线分隔文字列表，≤767px 单列；公告页为单列宽卡，商家以可展开目录项呈现。

**The Reference Hero Rule.** 公告和商家页分别使用参考站 Traffic Announcement 与 LRT 页面完整异形图片窗：`ref-traffic-hero.png`（1400 / 790）及 `ref-directory-hero.png`（1400 / 751），手机对应 `-mobile.png` 的比例分别为（398 / 437）和（398 / 509）。桌面标题顶部内边距分别为（36% / 39%），右侧（55%）；手机顶部内边距为（80% / 93%）；公告手机标题（32px，max-width: 82%）、导语 max-width（75%）。标题和导语保持 HTML，允许多语内容向下增长。反馈、查询页改用 FAQ 风格白色至浅蓝渐变长面板，圆角（50px，手机 30px），不再共用 `community-2` 图片。地图页继续使用独立示意图布局。

| 实际媒体查询 | 当前覆盖 |
| --- | --- |
| 1025–1350px | 桌面导航（15px）与（76px）高度，品牌缩为（20px），导航间距归零、链接横向内边距（6px），外框横向内边距（20px） |
| ≤1024px | 独立语言顶栏高（44px），四语按钮继续可见；导航高度（68px）、圆角（14px），显示（44 × 44px）菜单按钮；白底全屏菜单内保留六页入口与四语 select，方便页面滚动后访问 |
| ≤1100px | 地图改用独立竖图并限制显示宽度（480px）；局部详情两栏间隔缩为（32px）。首页保留49%切口标题，品牌字号为 clamp(31px,4.05vw,45px)，statement 为 clamp(24px,2.85vw,32px)，最新公告仍三栏、间隔（26px）；反馈主体与辅助区上下排列，辅助区内部两栏；查询记录详情单栏 |
| ≤767px | 首页、公告及商家使用各自手机图片；首页轮播控件在标题块正常流内、左对齐，顶部内边距（12px），首屏后间距（56px），最新公告及关联入口单列；公告保留独立手机背景；商家筛选两栏、展开信息单栏；反馈辅助区与查询输入纵向；首页后续分节间距（64px） |
| ≤480px | 反馈面板水平内边距（16px），查询记录元数据单栏 |

地图主图完整占据内容宽度，不再使用右侧窄详情栏。>1100px 使用（1280 × 650）U 形区域索引；≤1100px 使用独立（369 × 1050）纵向图，最大显示宽度（480px），375px 手机也使用这张竖图。下方依次为选区与播放控件、五区域选择按钮、`#zone-details` 局部图及说明；局部详情桌面为 `minmax(0, 1.1fr) minmax(0, 1fr)`、间隔（64px），≤767px 改为单栏、间隔（28px）。详情滚动留顶（135px），手机（110px）。

反馈布局为 `minmax(0, 1.6fr) minmax(280px, 1fr)`，间隔 `clamp(40px, 5vw, 80px)`；表单最大（720px）。查询区最大（1360px），长搜索框最大（1060px），四条示例记录在搜索区下方按分隔行排列。不要用固定高度裁掉多语内容。

## Elevation & Depth

默认使用背景色、边框和留白分层。公告、商铺和服务入口没有常驻投影；悬停主要改变颜色和箭头位置。

对话框阴影为 `0 24px 80px #163e5040`，遮罩为（#163e50bd）并模糊（3px）。桌面悬浮导航使用 `rgba(28,66,84,.94)` 与（8px）背景模糊；≤1024px 初始与滚动导航均使用相同背景，滚动后固定在顶部（12px）；打开菜单后为白底、无背景模糊。焦点默认为主色（3px）外描边，偏移（5px）；深色导航改为淡黄色，全屏白菜单改回蓝色，表单输入使用（2px）描边和（3px）偏移。

**The State Depth Rule.** 将阴影留给模态层，焦点和当前项使用已有描边 / 颜色；不要给每个内容块补上装饰性投影。

## Shapes

frontmatter 的圆角描述源码里的组件示例，不代表已经新增同名 CSS 自定义属性：普通面板、对话框、按钮和字段各有对应值。地图主图无边框卡片，局部图圆角（24px），图例圆角（20px）。公告宽卡桌面圆角（50px）、手机（38px）；商家目录采用无圆角分隔行；首页全景与宽图入口圆角为（50px），手机（36px）；Related Topics 图片为（40px），手机（32px）。反馈 / 查询长面板圆角为（50px），手机（30px）；表单字段为直角。方向箭头、区域节点和轮播控件采用圆形。

分隔线通常为（1px）；地图局部车行线使用虚线，步行线使用圆点，围挡使用斜纹。主图索引线采用连续线，商铺引线使用黑色短虚线。线型、文字与颜色共同传达含义。

## Components

### Navigation

半透明深蓝导航含项目品牌与六页入口，使用 `--nav-height: 76px`、`--nav-radius: 16px`、`--nav-fill: rgba(28,66,84,.94)`，横向内边距（24px）、子区间隔（20px）。导航与展开菜单的 `.brand-lockup` 宽（200px），≤767px 为（180px）；页脚宽（260px），≤767px 为（240px），高度由 SVG 比例自动决定。品牌链接最小高（48px）。桌面六页功能链接组右对齐，继续使用 PT Sans（15px / 1.35，400），横向内边距（10px）、间隔（10px）；悬停 / 当前项显示淡黄文字与居中（20 × 2px）短线，距底（12px），颜色与短线过渡均为（180ms）。滚动固定位置见 Layout。

`common.js` 的 `brandMarkup()` 直接输出 SVG 图片：深色导航和页脚使用 [反白字标](assets/brand-logo-light.svg)，白底手机菜单使用 [深蓝字标](assets/brand-logo.svg)。两份字标画布均为（236 × 68），色值分别为（#ffffff / #214e61），MUTIALINE 大写与较小 HUB 已转为路径，不依赖查看设备安装字体。品牌链接保留 MutiaLine Hub 的可访问名称，内部图片使用空 alt 与 `aria-hidden`。独立 [brand-mark.svg](assets/brand-mark.svg) 与 [favicon.svg](assets/favicon.svg) 使用简化粗斜 ML 和两道流线、（48 × 48）画布。桥索双峰与弧线为原创设计意象，来源与非官方标志边界见 Overview。

语言切换使用导航上方的 `.language-bar`，背景为 `--surface`（#f2f3f4），右对齐显示 `EN | BM | 简体 | 繁體` 四个原生按钮。桌面 `.language-bar-inner` 最小高（52px）、内边距（4px 20px）；≤1024px 高（44px）、上下内边距为（0），≤767px 横向内边距为（8px）。按钮最小（52 × 44px）、横向内边距（12px），文字（16px / 1.25），颜色（#254653）；相邻按钮以（1 × 16px）的 #9fadb3 细线分隔。悬停和选中显示主蓝下划线，选中另用（700）字重。各按钮保留完整语言 `aria-label` / `title`、对应 `lang` 与当前值 `aria-pressed`；重绘后通过稳定 `top-locale-*` ID 恢复焦点并使用 `preventScroll`。旧 `.nav-language` 与 `site-locale` 已删除；顶栏在手机仍显示，菜单与对话框中的原生 select 保留。1025–1350px 继续收紧导航间距，长语言页面名称可自然换行。

≤1024px 导航高度（68px）、圆角（14px），使用（44 × 44px）菜单按钮；打开后为白底全屏面板，含项目标识、关闭按钮、四语选择、蓝色大字导航与右侧细箭头。菜单项为（26px），≤767px 为（25px）；最小高度分别（72px / 68px）。语言选择器最小高度（44px），面板中的 ID 为 `menu-locale`。打开时锁定页面滚动并将焦点移到关闭按钮，Tab 在菜单内循环，Esc 关闭并回到菜单按钮；切换语言保留菜单打开状态。变宽至 >1024px 时关闭移动菜单。

### Hero imagery and controls

首页使用 `community-1/2/3.png`，手机通过 picture source 切为对应 `-mobile.png`；第一张设置高优先级，另两张仍为 eager，不应称为懒加载。装饰图片隐藏于辅助技术，任务标题与操作保持真实 HTML。来源、原公开路径和许可信息边界见 [assets/images/SOURCES.md](assets/images/SOURCES.md)；这些图片不是虚构公告或商铺的纪实证据。

轮播三图停留分别为（5000 / 5000 / 4500ms），完整循环（14500ms）；图片交叉淡化为（1500ms）、`cubic-bezier(.76,0,.24,1)`。品牌标题和 statement 各作为整块从 `translateY(100%) / opacity:0` 上移至原位，持续（2000ms）；品牌使用 linear，statement 使用 ease 并延迟（50ms）。初次及每次自动循环回到第一图时启动标题入场，不按行逐个播放。

圆点与暂停控件均为（44 × 44px）。点击圆点切图并手动暂停，同时完成标题入场；暂停按钮可恢复播放。焦点进入图片框、页面 hidden 或图片框离屏时停止轮播计时及尚未完成的标题动画；显式按播放可优先于控件仍持有焦点。离屏阈值为（0.1）；暂停保留当前图的剩余时间，不重新计算整段停留。

减少动态效果时不自动播放、无淡入淡出，标题直接可见；原暂停按钮改为“下一张”并移除 `aria-pressed`，手动切图仍可用。切换语言保留 `active`、`paused`、`remaining` 和 `introTime`；已完成的 WAAPI 标题动画不会因恢复调度再次播放。组件重绘会保存时间并清理旧计时器、动画、事件及观察器。自动换图不播报，每次手动选择才更新状态文字。

### Service entries, announcements and directory

首页全景图使用 `ref-penang-panorama.jpg`，文字与引号位于右侧（55%宽）。在宽度≥1101px且支持精细指针悬停时，遮罩、标题、正文和引号于 hover 或 focus-within 后（300ms）显现，地图链接保持可见；移动端、触屏及≤1100px常显文字。内容仍是课程演示说明。

宽图模块采用 `ref-home-transit.jpg` 作装饰背景，真实链接进入 `map.html`；这是从官网宽幅视频窗口适配的静态地图入口，不是视频海报、视频播放器或虚构播放按钮。其下保留五个示例区域入口。商家与查询入口采用两张 Related Topics，图片分别为新增的 `ref-home-line.png` 与 `ref-home-transit.jpg`；原 Public Inspection 卡全断点隐藏，因此不补成第三张。两卡首次进入视口使用（1250ms ease）纯淡入，>1024px 延迟（500 / 800ms），≤1024px 延迟（0 / 150ms）；已在视口、获得焦点或减少动态效果时直接可见。箭头为（82px）线框圆形，手机（70px）。

本轮新增上述两张本地官网参考图片，资源清单现共（22张）；已有旧 bento 图片仍可留作历史资源，但不代表当前首页仍渲染该模块。来源及使用边界见 [图片来源清单](assets/images/SOURCES.md)。

公告页对应原站交通公告单列宽卡：护栏背景 `ref-traffic-card.png`、内边距（40px）、圆角（50px）、标题（28px / 30px）、灰色日期 pills、蓝色字段标题和底部详情入口；手机换独立背景，标题（24px / 30px），圆角（38px）。本地类别筛选和六条示例公告是项目功能，未复制官网地点 / 日期查询。首页只展示最新三条，以细线、日期、正文和详情链接组织。

商家目录对应 LRT 的下划线分类和原生折叠结构：四类筛选桌面四栏，选中蓝字及（3px）底线；八家示例商户使用 details / summary，摘要保留名称、类别、样例标识、营业状态和区域，展开后提供营业时间、通行说明、地点及详情弹窗。首次展开第一家；类别、展开状态及当前详情按代码跨语言保留。商业模型图只作装饰，不是示例商户实景。详情操作继续使用共享原生对话框。

### Buttons, filters and fields

主 / 次按钮使用 frontmatter 中的变体，最小高度（48px）；通用按钮最小点击框（44px）。次按钮透明，悬停使用浅蓝。公告筛选为灰底（#d3d3d3）、（20px）圆角，`aria-pressed=true` 时主蓝底白字；目录类别采用透明底下划线样式，保留 `aria-pressed` 筛选语义。不能只靠悬停解释当前筛选。

反馈 / 查询输入、选择框和多行文本共用白底（1px）边框、直角与（12px 16px）内边距，最小高度（52px）；多行输入最小高度（180px），可垂直调整。错误状态使用错误色边框及额外（1px）同色环，并显示文字。提交按钮横向铺满，禁用按钮变为（.65）透明度及等待光标。长记录编号和用户文字允许断行，字符计数保持等宽数字。

### Dialogs

对话框宽度为 `min(820px, calc(100% - 32px))`，最大高度为 `calc(100dvh - 32px)`。工具栏粘在顶部，正文可滚动；关闭按钮（44 × 44px）。桌面正文内边距（32px 40px 12px），手机（24px 20px 8px）。打开时以（240ms）淡入、上移与轻微缩放完成。

使用原生 `showModal()`；打开后焦点在关闭按钮，Tab 保持在对话框内，关闭后回到触发项或列表标题。语言切换保持当前记录。不要把对话框改成失去焦点管理的普通浮层。

### Impact map and region selection

用户选择的地图呈现为默认 **2D**，可切换轻量 **3D** 总览。3D 用本地 CSS `preserve-3d` 几何构成（820 × 480）逻辑场景、（1100px）透视；本轮街区替换旧平台与蓝色连接线，加入示意道路、人行道、斑马线、不同高度建筑、雨棚店面、树木与水滨。奶油色墙面、暖棕屋顶和灰蓝道路是地图内部的场景色，不更改全站蓝黄设计。初始 yaw（−14°）、pitch（48°），实际俯仰上限按容器宽度限制。支持拖动、方向按钮、舞台方向键及 Home 复位；手机保留纵向页面滚动。镜头尺寸随角度按完整场景高度范围适配，避免低俯仰时侵入控制区。舞台桌面高度 `clamp(420px, 43vw, 650px)`、手机（360px）；这些是源码数值，不是实测尺寸。2D / 3D 共用选区与局部三图层状态，切换语言保留当前视图和镜头。3D 不是实际地形、线路比例、建筑或施工模型，也不代替下方 2D 通行详情；镜头只在输入、可见性恢复或尺寸变化时更新，没有自动旋转或循环渲染。

五个区域按钮在模型上方保持正立，触控目标最小（44px）。选区同步高亮关联商铺，并显示对应商铺行，包含 B 编号、原有商家名称、类别与经营状态。商铺行点击后选择其所属区、聚焦下方原有通行说明；B05 保留暂时停业。建筑本身为 `aria-hidden` 装饰几何，B01–B08 店面编号供视觉对应；模型坐标独立于 `business.entrance`，不转换或覆盖原 2D 入口。相关源码见 `assets/js/map-neighbourhood.js` 与 `assets/css/map-neighbourhood.css`。

主图借用官网的灰底线、灰线 / 蓝线描画、白心灰环、金黄强调和红色商铺 pin，呈现五个示例区域的索引，**不是实际线路、道路或地理坐标图**。主图不叠加三类施工图层，不复制真实站名。图中编号为 Z01–Z05；背景灰线与描画灰线分别使用 `map-base`、`map-gray`，普通节点边框实际为 `map-node`。本项目把官网“换乘站”的金黄环适配成明确的“当前选区”：选中后常驻，动画不会自动选区或改状态。

主图与局部图继承本地 PT Sans / 中文系统字体回退。主图桌面名称为（22 SVG 单位）、状态（16）；竖图名称 / 状态均为（18 SVG 单位），允许四语换行；实际屏幕字号随 SVG 显示比例缩放，不能把 viewBox 数值直接写成所有设备上的实测 px。代码字号由地图 CSS 覆盖为（19px）。节点支持键盘焦点，选中用 `aria-pressed` 同步图与文字按钮。

2D 主图按（12000ms）循环：灰线 0–3s 画出、3–9s 保持、9–11.5s 收回；蓝线 3–6s 画出、6–6.5s 保持、6.5–9s 收回。各线其余时间保持零长度；底线一直可见。绘制曲线为 `cubic-bezier(.333,0,.833,1)`，收回为 `cubic-bezier(.167,0,.833,1)`，CSS 用 25 / 50 / 54.17 / 75 / 95.83% 近似原帧节点。无节点闪烁动画。

2D 暂停按钮控制循环；重播把时间归零并解除手动暂停。主图不在视口、页面 hidden、切到 3D 或启用 reduced-motion 时不运行；视口观察阈值为（0.12）。切换区域及局部图层不会重置动画；切换语言保留 `selected`、`layers`、`userPaused` 和已运行相位，通过负 `--diagram-phase` 恢复。减少动态效果时显示完整线、禁用暂停与重播按钮，并提供相应文字，所有区域与图层操作仍可用。

区域选择按钮桌面五栏、≤767px 纵向；当前项浅蓝底、蓝字和桌面底部（4px）蓝线。方向键及 Home / End 在当前 SVG 或按钮列表内移动，SVG 节点支持 Enter / Space。“查看详情”移焦到 `#zone-details` 并滚动至内容。

三图层放在下方选区局部图：直接沿用 `data.js` 的 `zone.svg.hoarding / detour / pedestrian`，按几何范围计算 viewBox；商铺入口使用原始 `business.entrance`，B01 与步行路线的连接坐标保留。围挡开关、车行蓝虚线、步行绿圆点及关联入口共同组成局部信息，图层开关只影响局部图，不隐藏区域索引或禁用主图动画。实际施工状态、日期与通行说明留在相邻文字内容中。

### Feedback and timeline

反馈与查询采用原 FAQ 的宽幅白色至浅蓝渐变长面板，圆角（50px）、桌面内边距（140px 40px 80px），标题（45px）；手机圆角（30px）、内边距（136px 20px 48px）。输入沿用 FAQ 长框的横向组织，字段本身为直角白底。辅助区改用原技术页的分隔式原生折叠条，标题（24px）、圆形（44px）箭头、展开下划线（3px），没有深蓝侧卡。查询四个既有样例也使用编号、文字和圆形箭头分隔行。结果出现使用（280ms）短入场，不改变记录本身。

时间线左列为（40px）圆点，间隔（20px），垂直连接线（1px）。已完成节点使用主蓝，当前节点增加（3px）淡黄外环并偏移（3px）；后续状态保留未完成外观。状态标题（20px），日期与状态说明有独立文字，不用动画推导进度。

### Reduced motion

共享 `revealReference` 把原站 fadeIn / fadeInUp 适配为下方指定区块的一次性（600ms）淡入、（22px）上移；已在视口的内容不等待显现，焦点进入立即可见，不反复重播语言重绘内容。公共 `prefers-reduced-motion: reduce` 规则关闭全部 CSS animation / transition 并取消平滑滚动；首页和地图 JS 另控制播放行为。2D 地图显示完整静态索引线，暂停 / 重播控件禁用，选区、3D 镜头手动操作和局部图层不受影响。首页五区域到达效果在首次进入（阈值 0.25）后执行一次：每节点（850ms），相邻延迟（550ms）。减少动态效果时不添加该播放状态。动画不写入业务数据。

## Do's and Don'ts

### Do:

- **Do** 保留用户指定的官网影像方向，同时维持 MutiaLine Hub 名称与课程演示声明。
- **Do** 导航品牌使用当前明暗 SVG 字标，首页品牌标题使用 Manrope，正文与功能文字使用 PT Sans；保留中文系统字体回退、蓝色主操作和明确的文字状态。
- **Do** 让宽幅图片、正文阅读区和表单各用自己的布局约束，并覆盖手机与多语换行。
- **Do** 同步维护动效控制、静态结果、焦点和资源来源；新增图像先登记 SOURCES。

### Don't:

- **Don't** 根据 `--green` 变量名把主色改回绿色，或把局部地图色误当全站统一色。
- **Don't** 用真实站点线路图替换五区域影响地图，或让播放自动推进选区、反馈或施工状态。
- **Don't** 把三张 eager 图片写成懒加载，把地图 12 秒描画循环写成逐站闪烁或施工进度，或把源码规则写成性能 / 无障碍验收已通过。
- **Don't** 从图片来源推导开放许可、官方背书或示例内容真实性；具体来源边界以 SOURCES 为准。


## 2026-10-18 工程介绍与地理视图

最新用户要求扩展全线内容与真实地理背景。首页全景区域提供始终可见的工程介绍，取代历史记录中 hover 才显示的正文；地图入口说明本地线路示意与在线地理视图。地图在原五区演示之外增加官方22站示意、街道图、卫星地形3D，所有控件四语，站名保持官方原名。说明与来源放在地图工具栏下方及详情下方。旧五区3D街区不再从现行地图页挂载。

地图采用宽幅浅灰画布、灰色连接线、圆形站点、黄色 Macallum 分岔环、红色附近地点、暂定站虚线环。地理视图使用独立图例：参考连线、参考站位和当前选站，不把示意图地点针声称为已测量的地理标记。动态图保持可暂停、可重播、减少动态效果及离开视口后暂停。此更新覆盖前文针对旧五区概览的动画描述，仅用于新线路示意。

图中参考坐标来自旧 PEGIS 与2026 EIA；21点可定位，S17不造点。地理路线是连接参考点的折线，不能称作最终工程线位。详见 docs/real-map-2026-10-18/IMPLEMENTATION.md 与 SOURCE-RESEARCH.md。
