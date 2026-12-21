# 品牌字标更新：2026-10-17

最终方向以用户追加的 MRT CORP 图片为准：粗斜体字标与流线构图。`MUTIALINE` 使用 Barlow Condensed ExtraBold Italic 800，搭配小号 `HUB`；原创上方线条抽象结合桥索双峰与交通流线。槟城大桥仅为设计灵感，不是精确桥梁图或官方标志。文化参考：[PLUS 的 Penang Bridge 介绍](https://www.plus.com.my/our-expressways/)。

## 实现

- `assets/brand-logo.svg` / `brand-logo-light.svg`：236×68 透明横标，文字全部转路径，无外部依赖。导航、手机菜单和页脚共用；白底菜单使用深色版。
- `assets/brand-mark.svg` / `favicon.svg`：48×48 简化 ML 字母与流线。
- 导航字标桌面宽 200px、手机 180px；页脚 260px / 240px。链接保留完整辅助技术名称。
- 首页品牌标题使用本地 Manrope 650；正文及操作文字仍为 PT Sans。Barlow 字体保留为 SVG 再生成源文件，不新增浏览器字体请求。字体许可证与来源见 `assets/fonts/`。
- 六页、五功能、四语与本地反馈存储契约未变。语言按钮继续位于导航上方。

## 本次实际验证

- `node --check assets/js/common.js` 通过；Docker 重建后 healthy。
- 内置浏览器检查 1280px 与 375px 各四语，以及 1025px 马来语，共九组布局：无横向溢出，标志已加载，品牌与导航/菜单按钮保留间距。记录见 `transport-checks.json`。
- 手机菜单深色 SVG 加载成功，四种语言选项存在，菜单开关正常；浏览器控制台未见 warning/error。
- 最终截图为 `transport-desktop.png` 和 `transport-mobile.png`；前缀不含 transport 的截图/checks 是已被用户追加参考取代的早期草案，不代表最终标志。
- 字体扫描报告仅包含已有字号与粗粒度设计字号表不一致的 advisory；未为清空提示修改无关字号。`type-scan.json` 对应早期字标接入时的扫描，不是新的全站验收。
- SVG XML、转曲及深浅几何一致性由生成器检查；本轮未重跑全部业务流程或多浏览器验收。

## 发布

公网地址：https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site

Sites 保存版本 3，发布结果 `succeeded`。源码 commit：`0d679dd79db69e4c4504f398f321c52487e40de5`；version ID：`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_16ebaf93fcb4819199f27963149b9b9a`；deployment ID：`appgdep_6ad3166878748191a3024f51865dfa9d`。沿用既有 public 权限和独立 Sites 仓库，未向原作业 GitHub 仓库推送。
