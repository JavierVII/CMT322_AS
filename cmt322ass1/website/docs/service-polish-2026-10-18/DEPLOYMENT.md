# 公网发布记录

最终公开地址：[MutiaLine Hub](https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/?source=demo)。保留原有public访问范围。

- 项目：`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf`
- 最终版本：**13**
- 版本ID：`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_d818628516d881919efbf60db855e15e`
- 部署ID：`appgdep_6ad419fe4af88191bb5910a26f245006`
- 源提交：`610aa36b6dbf76e1ae61e330132ab1d8edf0d934`
- Sites原生返回：`succeeded`，UTC `2026-10-18T01:00:00.901614+00:00`。

同轮第12版先发布六项修复与文案整理；公网截图发现首页暂停标题半露的问题后，第13版仅追加home-motion.js修复。不能将第12版当作最终版本。

复制并逐字节验证92个公开运行文件至已有Sites checkout；发布包还包含hosting manifest。未包含PRD、Word、测试、维护记录或浏览器反馈数据。Sites辅助程序执行源码提交/推送和打包，未向JavierVII/CMT322_AS GitHub远程推送。

部署后六条页面路由均HTTP200，20个本轮修改JS/CSS资源的公网SHA256均与本地一致，详见 [public-check.json](public-check.json)。内置浏览器复验DB07详情和关闭焦点；最终首页暂停标题完整，已在原有公网标签展示。此检查不等于任何外部服务可用性保证。
