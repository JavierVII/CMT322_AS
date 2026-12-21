# 公网部署：机构职责与反馈资料模式

日期：2026-10-18（Asia/Shanghai）。沿用原有公开访问权限和网址，没有创建新站点。

- 公网地址：https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site
- Sites 项目：`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf`
- 已保存并发布版本：**11**
- 版本 ID：`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_53d4e19452e48191bf5c582e66eb295b`
- 发布源提交：`df9d4a6e5626599539603aa05eb6f581f53e7dc4`
- 部署 ID：`appgdep_6ad40915c8688191ad5f57670d069159`
- 原生发布结果：`succeeded`，2026-10-17T23:47:54.129568+00:00（北京时间 2026-10-18 07:47:54）。
- 归档 SHA-256：`3a9b0fbebcdaed9b7890d1da8066ab60bda603fa1b297db5fbfa392b2ab46788`

## 发布内容及核查

`publish-files.py` 将六页 HTML 和公共 assets 复制到既有 Sites 发布目录，共 92 个运行文件，逐文件校验字节；另加 hosting 配置后归档共 93 文件。清单见 `published-files.json`。PRD、测试记录和内部材料未复制到公网目录。

发布目录相对上一版只改动 common.js、feedback.js、track.js、announcements.js、feedback.css，新增 navigation-context.js 与 stakeholder-content.js。所有源修改先由 Sites 工作流提交并推送到专用发布仓库，再从相同源状态打包、保存版本并部署。没有向 JavierVII/CMT322_AS 的 GitHub 仓库提交或推送。

发布后执行 `node docs/institutional-roles-2026-10-18/verify-public.mjs 11`，六个页面均 HTTP 200，七个本轮变更运行文件的公网 SHA-256 均与本地一致。完整结果见 `public-check.json`。

内置浏览器实际验证了公网反馈页 official 模式的“跟踪你的反馈”入口，抵达跟踪页仍为 source=official；选择已办结样例后仍保持模式及编号，三处已有事件显示课程处理角色。公网 DA05 公告详情出现课程示例发布角色、三类职责和非实际处理记录说明。未在公网创建新的反馈记录。

最后将原有公网标签打开到 `/track?source=demo`，显示职责说明并保留给用户。实际截图为 `public-roles.png`。测试用临时标签已关闭，浏览器尺寸覆盖已重置。

PRD 两份 V1.3 已同步；本次自动检查、布局和交互范围见 `ACCEPTANCE.md`，独立收尾复核结论见 `FINISH-REVIEW.md`。公开版本只说明课程角色，没有增加登录、后台或真实机构处理能力。
