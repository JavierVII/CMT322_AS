# 统一地图公网部署记录

日期：2026-10-18（马来西亚／中国时区）。

- 站点：[MutiaLine Hub](https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/)
- 交付入口：[统一地图](https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/map?view=schematic&station=S19&impacts=1)
- 复用已有 Site，保持原 public 访问范围；未更改访问权限。
- 保存版本：7。
- 项目：`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf`
- 版本ID：`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_e1049ac115b08191958c45b8c247aea7`
- 部署ID：`appgdep_6ad3eb554e7c8191a141cc5729fc86a4`
- 原生部署结果：`succeeded`；服务返回时间 `2026-10-17T21:40:59.157485+00:00`（UTC）。
- Sites 源码提交：`c11dadea5013c6009192c6873de3d5c81ccc90e4`。这是 Sites 发布仓库提交，不是原 GitHub 作业仓库提交。
- 部署归档SHA256：`9019d14cafa872f5e3bbc3e7047475703cbf98f3e5dee402502c8a60b2a1d751`，82个文件。

发布流程：先打开已有Sites源码检出，完成实现、测试及本地检查后，同步六页及运行assets至发布目录；源助手提交/推送并从同一提交打包；保存版本7后部署。未提交或推送原 `CMT322_AS` GitHub 仓库。

公网抽检：六页在375px均有正确主标题且无页面级横向溢出；反馈表单22站、跟踪页4历史示例；地图7资料记录、新施工信息控制、完整原时窗存在，旧scope开关不存在。原始观察见 [public-smoke.json](public-smoke.json)。该抽检不替代 [本轮验收范围](ACCEPTANCE.md)，也不代表公网所有浏览器/网络条件已测。

已将公网地图留在内置浏览器。暂时的视口覆盖已恢复；[部署截图](deployed-integrated-map.png)展示S19资料关联、商家/反馈入口、同页施工资料、日期和未知几何说明。

发布包仅含HTML与运行资产。未打包Word、PRD、PDF研究材料、测试结果、浏览器反馈或凭据。新旧反馈仍在各访问者当前来源的localStorage，公网站点不会读取localhost中的记录。
