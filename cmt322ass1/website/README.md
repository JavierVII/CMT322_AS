# MutiaLine Hub 网站开发源

现行范围：PRD V1.10 及先行增量；六公众主页面、五公众功能、四语，另有工程介绍、账户和管理员辅助页面。

[开发指南](../../DEVELOPMENT.md)记录[发布基线](../../DEVELOPMENT.md#发布基线)、认证和数据库说明。完整后端构建工程在同级 [hosting/](../hosting/README.md)。

## 界面预览

运行 `node server.mjs`，打开 http://localhost:3220/ 。这是静态预览，不能运行真实认证及服务端数据库闭环；不要把静态界面加载成功当作生产登录测试通过。

## 编辑与测试

HTML、assets、server 和 tests 在此维护。修改后进入 `../hosting/` 运行 `node scripts/sync-portal.mjs`，然后构建。自动化：`node --test tests/*.test.mjs`。校验迁移 SQL 和已安装 SDK 时，使用[干净副本复跑步骤](../../DEVELOPMENT.md#从干净副本复跑)。

## 当前资料

- [最新增量 PRD](../PRD-MutiaLine-Hub-V1.10.md)
- [验收证据与未测范围](docs/partb-security-2026-12-05/EVIDENCE-INDEX.md)
- [历史归档 · 第 54 版发布记录](docs/partb-session-2026-12-04/PUBLIC-VERIFICATION-DEPLOYMENT.md)
- [Google 登录恢复验证](docs/google-login-2026-12-09/VERIFICATION.md)
- [API 合同](server/README.md)
- [图片署名](assets/images/SOURCES.md)
- [AI 与资料记录](docs/AI-AND-SOURCES.md)

公网：https://mutialine-hub.hanbowen9698397.chatgpt.site/ 。GitHub 与 localhost 都不自动更新公网部署；历史文档按原日期保留，不能用早期“纯本地反馈／无后台”说明覆盖当前服务器实现。旧 localStorage v1/v2 反馈保持只读，当前新反馈由服务端保存且初态仅 Submitted，管理员实际处理后才改变。

## 维护与复验

以 website 的页面、assets 和 server 为编辑源。hosting 是部署副本。进入 hosting 运行 node scripts/sync-portal.mjs 后在 website 执行 node scripts/check-service-parity.mjs。发布前按相同步骤同步实际 Sites 工作区，并传入其绝对目录再次核对。

- 登录页 assets/js/auth.js 调用 auth-api.js。server/accounts-api.js 校验 Supabase 身份、会话时限及管理员 UID 白名单。界面角色不授予权限。
- 管理端 assets/js/admin.js 维护反馈筛选和权限，有关公告、商家与情境的独立控制器按 admin- 模块拆分。
- 服务入口 server/feedback-api.js 负责分派和反馈事务。请求大小及同源检查见 api-utils.js。announcements-api.js、businesses-api.js、scenarios-api.js 处理各自校验和版本审计。业务库为 D1，迁移位于 hosting/drizzle。
- 公告日期使用马来西亚日期，保存立即发布。测试记录展示规则由 assets/js/portal-context.js 的稳定编号决定。截图记录保留，测试公告不参与首页推荐。
