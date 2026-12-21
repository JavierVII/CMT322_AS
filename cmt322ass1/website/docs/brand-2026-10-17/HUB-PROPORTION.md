# HUB 字标比例调整

2026-10-17：用户指出 HUB 过小，本轮放大 HUB，并协调主字标、文字间距与上方弧线。以下数值为 SVG 生成器的设计尺寸和坐标，不是所有设备上的实测 CSS 字号。

| 项目 | 调整前 | 本轮规格 |
| --- | --- | --- |
| MUTIALINE 字号 | 37px | 39px |
| MUTIALINE 起点 x | 35 | 30 |
| MUTIALINE 基线 y | 56 | 55 |
| HUB 字号 | 10px | 22px |
| 两段文字间距 | 8 | 6 |
| HUB 基线 y | — | 55，与 MUTIALINE 对齐 |

上方弧线略微下移并收紧，右端与新字标右缘协调；具体曲线控制点以本轮 SVG 生成器为准，此处不另行假定坐标。

画布保持 236 × 68，导航与菜单显示宽度保持桌面 200px、≤767px 为 180px；页脚保持 260px／240px。明暗两版完整字标均采用相同比例。字体仍为 Barlow Condensed ExtraBold Italic 800，文字导出为路径；首页 Manrope 650、正文 PT Sans 和简化 ML 标志／favicon 不变。

六页五功能、四语切换及任务状态、业务数据和浏览器本地反馈契约不变。本记录仅说明调整规格，不包含尚未执行的浏览器检查或发布结论。
# 验证与发布补记

- 已运行生成器的 XML、无外部字体依赖及深浅版几何一致性检查；Docker 重建后 healthy。
- 内置浏览器检查 1280px / 375px：图标成功加载、无横向溢出；HUB 实际字形高度按导航宽度折算约 13.2px / 11.9px。最后修正左侧弧线，避免与 M 相碰。控制台未见 warning/error。
- `hub-checks.json` 记录布局；`hub-mobile.png` 为手机预览，`hub-public-header.png` / `hub-desktop.png` 为 1176px 宽公网窗口的最终截图。未重跑与 SVG 无关的业务流程。
- 已发布版本 4，结果 `succeeded`，沿用既有 public 访问权限；源码 `6ab117e143ffafce0cbad9e9ea5da53c1c6966b9`，部署 `appgdep_6ad317fe3184819198550e9041fb9d1f`。
- 公网：https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site

