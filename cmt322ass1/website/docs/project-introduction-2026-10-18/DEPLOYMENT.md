# 工程介绍子页：公网发布

日期：2026-10-18。

- 项目：`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf`
- 发布版本：16
- 版本 ID：`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_652c873b1f10819197123584241a5874`
- 部署 ID：`appgdep_6ad4c4e3f9e08191af396fb395d9592b`
- Sites 源码提交：`81353dac93bbac3b2d8b88e584482b79795e5326`
- 部署状态：`succeeded`，2026-10-18T13:09:14.486788Z。
- 公网：[MutiaLine Hub](https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/)
- 工程介绍：[project?source=demo](https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/project?source=demo)

原有 public 访问范围保持不变。仅 Sites 托管源码仓库产生新提交，未提交或推送原 JavierVII/CMT322_AS GitHub 仓库。

## 发布内容与检查

`publish-files.py` 复制并逐字节核对 96 个公开运行文件，包括七份 HTML；压缩包另含 `.openai/hosting.json`，共 97 个文件。该目录只包含静态网页资源，不上传 PRD、内部文档、凭据或反馈浏览器存储。

部署后 `node docs/project-introduction-2026-10-18/verify-public.mjs 16` 实际通过：七条页面路由均 HTTP 200，七个本轮 JS/CSS 文件的公网 SHA-256 与源码一致，结果见 `public-check.json`。首次 Python urllib 探测返回 403，未据此判断部署失败；复用已有 Node fetch 检查脚本成功，浏览器亦正常打开。

内置浏览器在公网首页确认工程区只剩“了解工程”；实际点击后到达 `/project?source=demo`，简体中文保留，站内介绍正常加载，工程来源默认折叠。截图：`public-project.png`。完整本地响应式范围见 ACCEPTANCE.md。
