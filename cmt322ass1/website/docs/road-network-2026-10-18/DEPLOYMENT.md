# 公网部署 · 路网修订

- Sites 版本：9
- 发布状态：succeeded
- 发布源提交（仅 Sites 仓库）：`308afc589495c9ebf8953e5b3ffa2c5189501dcf`
- 网站：https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/
- 地图示例：https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/map?source=demo&station=S08&view=streets
- 公网访问范围保持 public，未变更访问授权。

从作业源目录复制并逐字节验证 89 个公开运行时文件，再通过 Sites helper 提交发布仓库、打包、保存版本及发布。原 GitHub 仓库未提交或推送。

发布后对八个关键 JS/CSS/GeoJSON 文件逐个比较 SHA-256，全部与本地一致；六个页面均返回 HTTP 200。原始结果见 `public-check.json`，执行脚本为 `verify-public.mjs`。内置浏览器打开公网地图，已显示新版道路来源、A/B 及商家接入点，在线街道底图加载正常。

自动化和本地浏览器范围见 [ACCEPTANCE.md](ACCEPTANCE.md)。公网截图保存为 `public-S08-streets.png`。
