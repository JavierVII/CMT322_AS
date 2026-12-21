# 官网线路图证据与五区域适配

记录日期：2026-10-17。本文依据本地保存的官网 HTML、CSS、原始 Lottie JSON 和历史截图，以及本项目当前源码。它不是实时官网状态声明，也不是新增浏览器验收或性能报告。

用户本轮要求尽量完整沿用已提取官网的布局、组件和动效。地图因此采用官网线路示意的视觉组织，并保留课程项目的五区域选择与三类施工信息。**本项目没有把真实轻轨线路改名为示例区域，也没有用真实站点动画暗示施工进度。**

## 1. 可核对的原始材料

- 原始页面快照：[source/pages/lrt-mutiara-line/index.dom.html](E:/web/laluan-mutiara/source/pages/lrt-mutiara-line/index.dom.html)。
- 本地镜像页面：[public/lrt-mutiara-line/index.html](E:/web/laluan-mutiara/public/lrt-mutiara-line/index.html)。
- 线路页 CSS：[post-11006__q_ae43016d0e8b.css](E:/web/laluan-mutiara/public/wp-content/uploads/elementor/css/post-11006__q_ae43016d0e8b.css)。
- 镜像布局适配：[overrides/layout.css](E:/web/laluan-mutiara/public/overrides/layout.css)。这是本地尺寸修复，不能写成官网原始 CSS。
- 英文横版：[horizontal-segment-map-EN-v1.json](E:/web/laluan-mutiara/source/assets/wp-content/uploads/2026/03/horizontal-segment-map-EN-v1.json)。
- 英文竖版：[vertical-segment-map-EN-v1.json](E:/web/laluan-mutiara/source/assets/wp-content/uploads/2026/03/vertical-segment-map-EN-v1.json)。
- 历史视觉证据：[desktop-active.png](E:/web/laluan-mutiara/verification/station-animation/desktop-active.png)、[mobile-frame-2.png](E:/web/laluan-mutiara/verification/station-animation/mobile-frame-2.png)。后者展示实际竖图；同目录 `mobile-active.png` 是 375 × 211 的缩小横向截取，不应作为竖图布局依据。

两个 JSON 在 `source/assets/wp-content/uploads/2026/03/`、`public/wp-content/uploads/2026/03/` 与 `verification/station-animation/` 中的副本分别具有相同 SHA256：

| 文件 | SHA256 |
| --- | --- |
| horizontal-segment-map-EN-v1.json | `b58c88a3fad6ed1aced20ab2f2608ec89d4c9959b59fd4d2d2a4fae17c496fac` |
| vertical-segment-map-EN-v1.json | `a94f950c2ebbec1b21a36c47a8df960db02e37f119246be18189e20cfe06745e` |

这项核对证明所读三个副本一致；不推断远端此刻一定未更新。原始 DOM 与 public 中相应 widget 的播放设置也一致，差别是资源 URL 本地化。`restore-dom.mjs` 清除可恢复动画容器中的旧快照，避免 bodymovin 追加后出现双图；它没有重写关键帧。页面没有额外的 `station-animation` 播放脚本，`verification/station-animation` 是留存验证材料目录。

## 2. 原站布局与组件事实

| 项目 | 本地原始材料中的值 / 行为 |
| --- | --- |
| 英文横版画布 | 1283 × 703，Lottie 5.9.0，4 个 shape layers，无外部 assets |
| 英文竖版画布 | 369 × 916，独立重排的构图，不是横版等比缩小 |
| 横版 widget | `59adf46`，隐藏于 mobile；额外配置 `fadeIn` 入场 |
| 竖版 widget | `e9b3294`，隐藏于 desktop / tablet |
| 原站断点 | mobile 为 ≤767px；大于此宽度使用横版 |
| widget 宽度 | 两者 `--lottie-container-width:100%` |
| 地图区容器 | `5777fd3`；桌面顶部 120px、底部 0、左右 40px；≤1024px 为 60 / 60 / 64 / 64px；≤767px 为 64 / 40 / 28 / 28px |
| 图上间隔 | 横版 widget 顶部 50px，竖版 80px；≤1024px 两者覆盖为 60px |
| 标题 | 副标题 PT Sans 24px / 36px、400；主标题 PT Sans 45px / 45px、700；手机副标题 16px / 24px，主标题 32px / 38.4px |
| 原 kit 容器 | boxed section 上限 1140px；本地 mirror override 改为 1760px，外侧 gutter 为 clamp(20px, 2.5vw, 48px)，手机 16px |

横版以长横线和右侧大圆弧组成折返线路，站名位于节点上下，附近位置由黑色虚线引线和红色 pin 表示；图例位于右上。竖版使用上下延伸的折返线路，站名分置两侧，图例移到底部。真实站名、注记和图例文字已转为矢量轮廓，不能靠替换 JSON 中几段字符串得到四语示例区域图。

## 3. 原站颜色、节点与选择语义

| 元素 | 原 JSON 中的样式 |
| --- | --- |
| 常驻底线 | `#E8E8E8` |
| Penang Sentral 动画线 | `#AFAFAF`，不是蓝线 |
| Komtar 动画线 | `#0071A1` |
| 横版线路宽度 | 主要路径 10 个画布单位；Komtar 还含一条 1 单位的辅助 stroke |
| 竖版线路宽度 | 灰线 / 底线 5.119，蓝线 6 个画布单位 |
| 普通站点 | 白心、灰环；横版主要节点路径直径 46、环宽 6，即含 stroke 的外径约 52 |
| Macallum 换乘节点 | 永久 `#FFEA63` 环、蓝色文字；横版路径直径 62、环宽 10，即外径 72 |
| 竖版普通节点 | 路径直径约 27.07、环宽 3.071；不是直接沿用横版尺寸 |
| 附近地点 | `#E92D1F` 红色 pin；不是施工状态或“亮起的站点” |
| 文字 | 深灰 `#323232`、浅灰 `#AFAFAF` 和重点蓝字，按内容分工 |

可直接定位的横版换乘环为 `layers[0].shapes[470]`（Group 471）；位置约为（187.848, 211.998）。普通节点示例为 `layers[0].shapes[286]`（Group 287），位置约为（967.792, 209.998）。这些是源码数组下标，不是页面 DOM ID。

**原图的黄色环表示换乘站，不是鼠标选择态。** widget 配置 `link_to: none`；JSON 没有节点选择逻辑。所有站点轮廓、文字、填色与透明度均为静态。用户看到的“逐个亮起”应准确描述为线路描画经过节点，不能据此声称每站有闪烁或颜色关键帧。

## 4. 原始播放与关键帧

两个英文 JSON 都为 24 fps、`ip:0`、`op:288`，完整时间为 12 秒。HTML 设置 `loop:yes`、`trigger:arriving_to_viewport`、`play_speed:1`、start / end 为 0 / 100、renderer 为 SVG。

整份横版或竖版 JSON 各只有两个 animated 属性，均为 Trim Paths 的 end；没有站点 opacity / color 动画。

| 动画层 | 关键帧（24 fps） | 秒数与含义 |
| --- | --- | --- |
| 灰线 `line penang sentral Outlines` | 0:0%，72:100%，216:100%，276:0% | 0–3s 画出；3–9s 保持；9–11.5s 收回；至 12s 为零长度 |
| 蓝线 `line komtar Outlines` | 72:0%，144:100%，156:100%，216:0% | 3–6s 画出；6–6.5s 保持；6.5–9s 收回；其余为零长度 |

横版 animated 路径是 `layers[1].shapes[2].e` 与 `layers[2].shapes[1].e`；竖版为 `layers[1].shapes[1].e` 与 `layers[2].shapes[1].e`。

英文横版绘制曲线：`cubic-bezier(.333, 0, .833, 1)`；收回曲线：`cubic-bezier(.167, 0, .833, 1)`。竖版首次绘制使用 `.667` 的第二控制点 x，即 `cubic-bezier(.333, 0, .667, 1)`；时序相同。本项目横 / 竖图统一使用英文横版曲线，这是明确的适配，不应声称两份原始 JSON 的 easing 完全一致。

## 5. 本项目实际采用的对应关系

当前实现见 [map-diagram.js](../../assets/js/map-diagram.js)、[map.js](../../assets/js/map.js)、[map.css](../../assets/css/map.css)，规范同步至 [DESIGN.md](../../DESIGN.md)。

| 原站视觉 / 行为 | 本项目适配 |
| --- | --- |
| 真实轻轨站点索引 | 五个虚构施工区域 Z01–Z05；主线只是区域索引，不表示路网、换乘或行驶关系 |
| 宽横向线路与独立竖版 | >1100px 为 1280 × 650 大 U 形；≤1100px 为独立 369 × 1050 纵向图，最大显示宽度 480px。提前切竖图用于给四语名称留空间 |
| 静态灰环白心与 Macallum 黄色环 | 主图白心灰环；金黄环明确表示当前选区，常驻至用户改选。它不表示状态、不随动效逐站移动 |
| 普通浅灰节点 | 本项目 CSS 环色为 `#9A9FA2`，名称 / 状态文字加深；保留外观语言并区分实际实现值 |
| 红色附近地点 pin | 表示关联示例商铺；黑虚线为文字引线，不是通行路径 |
| 12 秒灰线与蓝线循环 | CSS `pathLength=1` 和 dashoffset 重现相位，使用 25 / 50 / 54.17 / 75 / 95.83% 节点；不直接装载原站 JSON |
| 原图无业务选择 | SVG 节点与下方区域按钮共享 `aria-pressed`；方向键、Home / End、Enter / Space 操作区域 |
| 持续动画 | 增加暂停、重播、离屏与页面 hidden 暂停；reduced-motion 显示完整静态线并禁用播放按钮 |
| 原始站名轮廓 | 本地 PT Sans 400 / 700，中文系统字体回退；foreignObject 内保留真实 HTML 文本，四语可换行 |
| 线路示意不包含课程三图层 | 三图层放到 `#zone-details` 局部 SVG，维持围挡、车行绕行和步行路径，以及实际数据中的商铺入口 |

局部图直接使用 `zone.svg` 原始点和路径；`business.entrance` 使用相同坐标系，不对主图示意节点做地理投影。B01 的入口（75, 210）位于 Z01 步行路径上，连接关系由原数据维护。围挡、车行和步行的显示开关不会改变主图索引线；施工阶段仍由真实文字标签表示，不能从线条描画顺序推断。

地图动画状态保存在本页运行内存中：选择区、图层、手动暂停和累计运行相位跨语言重绘保留；离屏观察阈值为 0.12。重播归零并解除手动暂停。这里描述代码行为，不声称刷新页面或跨设备保留这些状态。

## 6. 记录边界

- 本文没有新增母语审校、浏览器、真实手机或性能测试结论。
- 参考材料是本地已保存资源；相同哈希证明副本一致，不证明素材开放许可或官方背书。
- 本项目复用的是布局、视觉组件和关键帧节奏，区域数量、语义、交互、尺寸及无障碍控制有上表所列适配；不能描述为原站 JSON 原封不动运行。
- 主图金黄选择环与局部施工状态必须分别解释，防止视觉相似造成含义混淆。
