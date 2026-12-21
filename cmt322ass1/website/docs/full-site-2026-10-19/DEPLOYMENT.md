# 2026-10-19 全站检查发布

- 网站：https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/
- 保存版本：28
- Sites 项目：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf
- Sites 源码提交：ab083af8d8851568cd71cef6df6ddde19c5e4c85
- 保存版本 ID：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_64e9076897748191b4fb958bc7c8b718
- 发布 ID：appgdep_6ad5897e04988191b3c17b7eb2b6177a
- 平台结果：succeeded
- 平台完成时间：2026-10-19T03:08:02.449375+00:00
- 访问范围：保留原 public，没有变更权限。

## 发布文件与验证

从网站现有代码复制 109 个公开运行文件到既有 Sites checkout/dist，逐一进行 SHA-256 一致性校验。来源清单见 published-files.json。发布归档还包括 .openai/hosting.json，共 110 文件；只打包 HTML 与 assets，不包含 PRD、Word、验收文档、测试记录或浏览器本地反馈。

执行 node docs/full-site-2026-10-19/verify-public.mjs 28，退出码 0：

- 首页、工程介绍、公告、地图、商家目录、反馈、跟踪共 7 个公网路由均返回 HTTP 200。
- 本轮 5 个修改的运行脚本，以及未改动的参考线位/路网数据脚本，共 7 个文件均与本地 SHA-256 一致。
- 详见 public-check.json。

内置浏览器公网抽检：简体中文、实际视口宽度 1019 CSS px，重新完成街道 S07 → 卫星 S20 → 街道的切换；页面保留 S20 和施工图层，真实地图显示 Cheong Fatt Tze / Carnarvon Street / Kimberley Street 周边以及 DB07、DB08。地图署名前缀为中文，无横向溢出。证据见 public-browser-check.json、public-map-v28.png。

本轮完整四语/三宽度布局矩阵和反馈提交闭环是在 localhost 执行；公网仅执行上述路由/文件校验与地图浏览器抽检，没有把本地完整矩阵再次全部在线执行，也未在公网创建反馈。具体范围与限制见 ACCEPTANCE.md。

Sites helper 同步的是独立 Sites 源码仓库；没有提交或推送原 JavierVII/CMT322_AS GitHub 仓库。未增加登录、后台或跨设备存储，未更改 PRD 功能范围、地理坐标或路网几何。

