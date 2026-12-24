# MutiaLine Hub 完整托管工程

此目录包含 Vinext／Cloudflare Worker 托管工程、D1 schema 和迁移。核对线上版本及其 GitHub、Sites 源提交请查阅[发布基线](../../DEVELOPMENT.md#发布基线)。`requirements/` 中的旧版发布记录按原日期归档。

日常编辑请使用同级 [website](../website/README.md)。首次接手先按[干净副本复跑步骤](../../DEVELOPMENT.md#从干净副本复跑)检查签入的托管副本，再进行编辑。

## 运行与构建

需要 Node.js 22.13+；推荐 24.x。执行 `npm run install:ci`，再执行 `npm run dev -- --port 3221 --hostname 127.0.0.1`。本地运行时配置放在被忽略的 `.dev.vars`，字段见 `.dev.vars.example`；认证未配置时应明确不可用，不模拟生产成功。

修改 `../website/` 后运行 `node scripts/sync-portal.mjs`。脚本将其 HTML、assets 和 server 模块同步至本目录，再以 `npm run build` 构建 Worker。`npm start` 使用已构建的 `dist/server/wrangler.json` 运行本地 Worker。

本地 D1 和线上 D1 独立。`drizzle/` 是本项目迁移目录。使用 Wrangler 手动初始化本地数据库时，须先在本地配置的 DB 绑定中将 `migrations_dir` 指向该目录，再执行对应的本地 migration apply 命令；默认配置不保证已声明这个路径。先核对配置与数据库，按序应用未执行迁移，不修改已应用 SQL。生产迁移由托管发布流程维护，不能把 `--remote` 当成本地初始化步骤。

## 结构

- `app/`、`lib/portal-pages.ts`：页面和 API 路由。
- `site-pages/`、`public/assets/`：同步后的公众、账户、管理员界面。
- `server/`：认证、服务端校验、权限、反馈及内容管理；[API 合同](server/README.md)。
- `db/schema.ts`、`drizzle/`：D1 结构及追加式迁移。
- `worker/`、`scripts/vite/`、`vendor/`：现有 Worker 和 Sites 集成。
- `requirements/`：发布时归档的需求与历史记录；后续验收以同级 website/docs 中记录为准。

## 外部服务

Supabase Auth 负责邮箱密码、OTP、Google OAuth；本站 D1 保存资料、反馈与管理内容。管理员仅由服务端 Supabase UUID 白名单授权，旧 ADMIN_EMAILS 和平台身份头不授权。Google 提供方、客户端及回调，邮件 SMTP、验证码模板均需在自己的服务控制台配置；源仓库不含生产凭据。

现有 Sites 项目身份保留在 `.openai/hosting.json`。发布需站点编辑权限、正确的生产环境变量及 DB 绑定，GitHub 推送本身不会发布。部署包与源码提交必须一致；不上传 `.dev.vars`、依赖、构建缓存、生产数据或本地 D1 状态。本文不声明新一轮部署或测试已通过。
