# 沿线地点交错展示：本轮验收

2026-10-18。此轮仅更改工程介绍子页五处地点的版式、选站按钮和入场动效，保留原照片、四语正文与真实线路资料。

## 实际检查

- `node --check assets/js/project-explore.js`、`node --check assets/js/project.js` 通过。
- `node --test tests/data.test.mjs tests/store.test.mjs tests/navigation-context.test.mjs` 43/43 通过。
- Docker 重建后健康。
- 内置浏览器 1280、768、375 px × 英语、马来语、简中、繁中，共 12 个有效状态（layout-checks.json）：没有横向溢出；五篇 article 与图片始终展示；没有 hidden 或 aria-expanded 折叠内容。1280px 图片依次位于左/右/左/右/左，768与375px均位于文字上方。五图实际加载。
- 在上述 12 状态间切换语言，线路选择与图文选中按钮均保持 S20；已浏览文章没有重播入场动画。
- 实际点击 S13 图文站码同步上方线路摘要和 select；Enter 操作 S05 按钮成功；从上方 select 选 S20 同步图文按钮的 aria-pressed。地点选站没有跳转页面。
- 上方地点锚点实际进入 #project-place-S20，文章在视口中，动画为 none。
- 点击 S20 的地图入口后实际进入 demo 地图，URL 保留 source、S20、schematic 和 ms；official 工程页 S31 图文入口实际进入 official/S31/schematic/ms 地图。
- 滚动首次进入前两篇时读取到 `project-place-photo-enter` 和变化中的 opacity（0.937942），不是仅检查 CSS 存在。
- 桌面和手机整页截图是本轮生成的 desktop.png、mobile.png，采用最长文案的马来语。照片在截图前已实际加载。
- layout 范围 detector 在修改前、后均返回空数组。这只代表该范围机械扫描无报告项，不替代浏览器验证。

## 规格和范围

桌面使用交错图文，800px及以下单列。DOM始终为图片/图注、标题/正文/操作，不用折叠隐藏内容。图片保留懒加载。默认内容可见，观察器触发一次600ms图片、540ms加60ms延迟正文入场。键盘聚焦和文章锚点即时呈现终态，revealedPlaces在四语重绘间保留。

reduced-motion、隐藏标签暂停和 IntersectionObserver 缺失时的可见回退由代码核查；没有操作系统减弱动态或性能基准实测。本轮没有六页完整浏览器回归、实体手机或三浏览器验收，也不表示马来语母语审校。

两份V1.3 PRD同步，SHA256：DC78EE2BC9C71B80E3164A4B97CD90BDE779516B88BF9D8F3405BB5926548289。DESIGN.md与design.json同步。

独立 finish review 结论为 ship，未发现实质阻断项。审查依据为三份实现源码、桌面/手机截图和12状态记录；审查者没有独立重跑浏览器、测试或部署。
