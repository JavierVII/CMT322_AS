# 本轮检测器结果去重与上下文复核

2026-10-18。仅处理主审已生成的 `detector.json`，没有重跑检测器，没有修改运行代码或设计规范。

## 数量应如何理解

原始报告 **499 条**：**14 warning、485 advisory**；按 detector 分类为 **15 slop、484 quality**。这些不是 499 个已确认缺陷，也不是课程评分。

| 规则 | 原始记录 | 按规则＋相同 snippet 合并后 |
| --- | ---: | ---: |
| design-system-color | 263 | 196 |
| design-system-font-size | 191 | 44 |
| design-system-radius | 30 | 15 |
| dark-glow | 6 | 1 |
| border-accent-on-rounded | 5 | 3 |
| side-tab | 2 | 2 |
| pulsing-dot | 1 | 1 |
| repeating-stripes-gradient | 1 | 1 |
| **合计** | **499** | **263** |

- 严格按“规则＋文件＋行号＋snippet”去重，仍为 499：说明原始报告没有同位置的完全重复记录。
- 按“规则＋snippet”聚合后为 263 个提示签名，这是供人工复核的摘要，**不能称为 263 个独立缺陷**。相同字面值可以出现在不同组件，语义不一定相同。
- 仅把六页共用样式引出的相同 `dark-glow` 提示合并为一组，记录数为 494。不要把所有聚合都说成 HTML 重复扫描。
- 93 条位于 `map.css`（33）、`map-three.css`（18）、`map-neighbourhood.css`（42）。这些历史样式仍被地图 CSS import 链加载，而当前地图由 `route-page.js` 渲染。没有匹配实际 DOM 前，不应把旧 3D 街区类选择器报告当作当前屏幕问题。

## 与当前 DESIGN 的人工核对

### 6 次 dark-glow：共用对话框阴影，不是六页黑底发光设计

提示 snippet 均为 `Colored box-shadow glow (#163e50) on dark page`，行号为 0。当前 `styles.css:5` 定义浅色 `#f2f3f4` 页面底，`styles.css:110` 的对话框使用带蓝调、低透明度的 `0 24px 80px #163e5040` 阴影。`DESIGN.md` 明确记录当前弹窗、蓝黄视觉和局部静态柔光。

因此“dark page”不能作为已核实事实。这个提示是样式偏好启发，不能用来要求本轮重做用户已指定的官网风格。

### pulsing-dot：供应商定位样式存在，当前页面没有调用定位控件

提示 `.maplibregl-user-location-dot:before`。当前 `route-geographic.js` 只添加 NavigationControl、AttributionControl、ScaleControl，没有实例化 GeolocateControl，也没有请求用户定位。不能把供应商 CSS 内未挂载的脉冲定位点写成当前页面持续闪烁缺陷。

实际线路描画/站点动画另有暂停、离屏及减少动态效果处理，仍需以本轮对应交互验收为准。

### repeating-stripes-gradient：历史地图样式的静态图案提示

相关样式在旧 `map.css:70` 的 `.layer-swatch.hoarding` 及 `map-neighbourhood.css:26/:43/:61` 的码头、屋顶、遮棚。当前地图采用 `.course-key-*` 图例，旧 3D 街区不由 `map.html` 入口挂载。检测器由 import 链看到样式并不证明对应图案在当前地图显示。本项没有新增为可见界面问题。

### 5 次 border-accent-on-rounded：应按具体选择器判断，不能一律认定圆角卡片侧边装饰

- `feedback.css:21` 是展开的 details summary 下划线；圆形的是其子级展开图标。DESIGN 明确要求分隔式原生折叠条与展开下划线。
- `route-explorer.css:164` 是官方类别筛选，显式 `border-radius:0`，底线为选中反馈。
- `route-explorer.css:209` 是情境选择按钮，显式 `border-radius:0`。
- `route-explorer.css:226` 是情境内容区的顶部规则线，不是圆角卡片。
- `styles.css:230` 是资料模式按钮，显式 `border-radius:0`，选中底线与文字表达状态。

这些已有的分隔/状态语义与用户指定系统相容，不据 detector 名称宣布五个设计缺陷。

### 2 次 side-tab：真实存在的性质说明边线，不是新增功能问题

`route-explorer.css:170` 的官方几何说明与 `:225` 的课程地图性质标识使用左边线。它们区分资料精度和课程假设；属于已确认地图性质标识的具体表达。本轮没有证据表明边线导致联动、阅读或无障碍问题，不建议为清空扫描而无范围修改。

### 484 条 design-system advisory：值枚举与实现/规范对照线索

当前 DESIGN 明确含大量响应式覆盖、局部地图语义色、字体层级、不同图片窗口及对话框圆角；不能把“frontmatter 没逐个枚举”直接等同于“界面不一致”。文档还明确 PT Sans/Manrope、50px 图片窗、直角字段、14/15px 辅助标签等用途，不能机械统一。

本专项从实际代码中另行确认了**地图少量小字对比度和图层 32px 点击目标**，详见 `i18n-accessibility-review.md`。这些有具体值、影响和 PRD 对照，应优先处理；其余 advisory 只保留为以后维护规范的线索，不扩大本轮建议清单。

## 本轮裁定

检测器未提供足以单独证明当前五功能、四语或反馈闭环失败的新问题。保留原始 JSON 和此复核说明，用已经证实的业务及可访问性问题排优先级。没有运行时改动，也没有新增测试或部署声明。
