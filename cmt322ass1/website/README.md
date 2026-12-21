# MutiaLine Hub 网站开发源

现行范围：PRD V1.10 及先行增量；六公众主页面、五公众功能、四语，另有工程介绍、账户和管理员辅助页面。

完整项目、部署、认证、数据库和测试说明见仓库根 [README](../../README.md)，完整后端构建工程在同级 [hosting/](../hosting/README.md)。

## 界面预览

运行 `node server.mjs`，打开 http://localhost:3220/ 。这是静态预览，不能运行真实认证及服务端数据库闭环；不要把静态界面加载成功当作生产登录测试通过。

## 编辑与测试

HTML、assets、server 和 tests 在此维护。修改后进入 `../hosting/` 运行 `node scripts/sync-portal.mjs`，然后构建。自动化：`node --test tests/*.test.mjs`。如需验证部署 SQL 和官方 SDK，使用根 README 中的可选环境设置。

## 当前资料

- [最新增量 PRD](../PRD-MutiaLine-Hub-V1.10.md)
- [验收证据与未测范围](docs/partb-security-2026-12-05/EVIDENCE-INDEX.md)
- [第 54 版发布记录](docs/partb-session-2026-12-04/PUBLIC-VERIFICATION-DEPLOYMENT.md)
- [Google 登录恢复验证](docs/google-login-2026-12-09/VERIFICATION.md)
- [API 合同](server/README.md)
- [图片署名](assets/images/SOURCES.md)
- [AI 与资料记录](docs/AI-AND-SOURCES.md)

公网：https://mutialine-hub.hanbowen9698397.chatgpt.site/ 。GitHub 与 localhost 都不自动更新公网部署；历史文档按原日期保留，不能用早期“纯本地反馈／无后台”说明覆盖当前服务器实现。旧 localStorage v1/v2 反馈保持只读，当前新反馈由服务端保存且初态仅 Submitted，管理员实际处理后才改变。
