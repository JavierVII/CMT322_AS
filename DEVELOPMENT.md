# MutiaLine Hub · CMT322

槟城珍珠线轻轨社区信息与反馈平台，提供公众服务界面、真实认证、业务数据库、管理员处理、会话和安全控制。

**公网网站：[MutiaLine Hub](https://mutialine-hub.hanbowen9698397.chatgpt.site/)**
**管理员入口：[管理工作台](https://mutialine-hub.hanbowen9698397.chatgpt.site/admin?source=demo)**

## 发布基线

截至 2026-12-24，最近核实的公网版本为 **Sites 第 58 版**。本节统一记录两套来源编号。

| 来源 | 标识 | 用途 |
| --- | --- | --- |
| Sites 源提交 | `7fbafac16cf98e44e62a69f2ad6be08f7e7909a1` | 对应已发布的托管工程 |
| GitHub 同步基线 | [`e379dfe`](https://github.com/JavierVII/CMT322_AS/commit/e379dfe3481f524fbffd91f054583357d1fa0105) | 包含同步源码、课程材料及验收记录 |

[12 月 24 日分支复测](docs/MutiaLine-QA-followup-20261224.md)记录此基线之后的本地修复。推送分支或合并 GitHub PR 都不会自动更新 Sites。后续发布时，在核实原站版本、Sites 源提交和对应 GitHub 提交后更新本表。

## 功能

- 六个公众主页面：首页、公告、施工影响地图、商家目录、提交反馈、跟踪状态；另有工程介绍、登录及个人账户辅助页面。
- 英语、马来语、简体中文、繁体中文四语；切换保留当前地点、筛选和填写状态。
- 公告筛选、详情和首页轮播；商家详情、地图预览及反馈入口联动。
- 真实街道底图与全线示意图；S07／S08／S09／S19／S20 五个施工情境，提供围挡、车辆绕行、行人通道三种图层。
- 匿名或登录后提交反馈。新反馈只为 `Submitted`，只有管理员实际处理后才改变状态。
- 编号＋私密查询密钥跟踪；登录用户可查看本人反馈，并凭原密钥显式关联此前匿名反馈。
- 管理员可处理反馈，新增／编辑／可恢复删除公告与商家，修改五情境的时间、状态及四语影响说明；地图几何及固定情境身份不随后台编辑改变。

施工安排、部分公告、商家及接入点属于课程情境。道路来自归档 OSM 路网，线路及站位具有资料精度限制；它们不等于实时交通管制、现场核验入口或可直接导航的路线。S17 无可靠站址时保留未定位。来源和说明保留在站内页脚及文档中。

## 目录

| 路径 | 内容 |
| --- | --- |
| `cmt322ass1/website/` | 日常编辑的 HTML、CSS、原生 JavaScript、服务端业务模块、自动化测试及历史验收 |
| `cmt322ass1/hosting/` | 完整 Vinext／Cloudflare Worker 托管工程：路由、数据库 schema、迁移、锁定依赖及构建脚本 |
| `cmt322ass1/PRD-MutiaLine-Hub-V1.10.md` | 当前增量需求，继承 V1.9 等先行版本 |
| `cmt322ass1/website/docs/partb-security-2026-12-05/` | 安全证据、v54 公网流程结果及未测范围 |
| `cmt322ass1/website/docs/partb-session-2026-12-04/` | 会话、权限、v53 复测及 v54 发布记录 |
| `cmt322ass1/website/docs/google-login-2026-12-09/` | Google 登录故障与实际恢复验证 |
| `cmt322ass1/*.docx` | 保留的原始课程材料 |

## 本地预览

建议使用 Node.js **24.x** 和 npm。最低版本见 [托管工程依赖声明](cmt322ass1/hosting/package.json)。测试使用 Node 内置 SQLite，完整复跑步骤见[测试与证据](#测试与证据)。

### 仅预览界面

```powershell
git clone https://github.com/JavierVII/CMT322_AS.git
cd CMT322_AS/cmt322ass1/website
node server.mjs
```

打开 http://localhost:3220/ 。静态预览不提供生产认证、业务数据库和完整服务端反馈闭环，不能据此判断真实登录可用。

### 完整服务端工程

```powershell
cd CMT322_AS/cmt322ass1/hosting
npm run install:ci
node scripts/sync-portal.mjs
npm run dev -- --port 3221 --hostname 127.0.0.1
```

打开 http://127.0.0.1:3221/ 。`install:ci` 使用随仓库提交的 lockfile 安装依赖。本地 D1 与线上 D1 相互独立，完整认证与数据写入前须配置本地环境及应用迁移。`hosting/.dev.vars.example` 仅为占位示例，复制为被 Git 忽略的 `.dev.vars` 后填写本人的配置。

修改 `website/` 后，在 `hosting/` 运行 `node scripts/sync-portal.mjs`，将 HTML、assets 和业务 server 同步到构建工程。随后运行：

```powershell
npm run build
```

构建输出为 `hosting/dist/`，不提交生成文件和本地数据库。完整工程说明见 [hosting/README.md](cmt322ass1/hosting/README.md)。

## 认证、数据和权限

- **Supabase Auth**：处理邮箱／密码、注册验证码及 Google OAuth。密码不保存到本站业务表；邮箱投递还依赖 SMTP 和认证模板配置。
- **D1 业务数据库**：保存账户资料、反馈、处理事件、公告、商家、施工情境及站内会话摘要。仓库包含结构与迁移，不包含线上数据备份。
- **user/admin**：服务端逐请求校验真实身份、账户状态及 `SUPABASE_ADMIN_UIDS` UUID 白名单。自报 stakeholder、邮箱或前端按钮不能授予管理员权限。
- 正常会话为 **30 分钟闲置期限＋7 日硬期限**；只有可见页面实际活动经过校验才能续期，状态轮询不续期。密码恢复会话固定 10 分钟且能力受限。
- 查询密钥不进入 URL，业务库仅保存其摘要。公众投影不包含内部备注、邮箱、分派和操作者。原浏览器本地 v1/v2 反馈保持只读，不自动上传或重映射。

生产变量通过托管平台的环境／密钥设置维护，不写入 GitHub：`SUPABASE_URL`、`SUPABASE_PUBLISHABLE_KEY`、`SUPABASE_ADMIN_UIDS`、`AUTH_EMAIL_ENABLED`、`AUTH_GOOGLE_ENABLED`、`FEEDBACK_RATE_SALT`。旧的 `ADMIN_EMAILS` 不再用于管理员授权。详见 [API 合同](cmt322ass1/website/server/README.md)。

## 数据库与部署

`hosting/drizzle/` 保存追加式迁移，`hosting/db/schema.ts` 保存 schema。应用已有迁移时按顺序仅执行一次，不能通过重建表清空业务资料；请求处理器不负责建表。

现有 `.openai/hosting.json` 记录当前 Sites 项目及 `DB` 绑定，不包含认证密钥。发布现有站点需使用对应托管账号与 Sites 源码／构建／部署流程；迁移至其他平台须另行配置 Worker、D1 和 OAuth 回调。**GitHub Pages 只能提供静态文件，无法独立运行本项目完整后端。** 仓库没有 GitHub 推送即自动上线的工作流。

## 测试与证据

### 从干净副本复跑

从检出的仓库根目录打开 PowerShell。使用当前分支自带的 `package-lock.json`，保留开发依赖和平台可选依赖。完整测试会读取本仓库的迁移文件和安装后的 Supabase SDK，使用本地测试身份。无需生产凭证或线上数据库。

```powershell
git rev-parse --short HEAD
node --version
npm --version
Set-Location cmt322ass1/hosting
npm run install:ci
Set-Location ../website
node scripts/check-service-parity.mjs ../hosting
$env:TZ = 'UTC'
$env:MUTIALINE_MIGRATIONS_DIR = (Resolve-Path ../hosting/drizzle).Path
$sdk = (Resolve-Path ../hosting/node_modules/@supabase/supabase-js/dist/index.mjs).Path
$env:MUTIALINE_AUTH_SDK_MODULE = ([System.Uri]::new($sdk)).AbsoluteUri
node --test tests/*.test.mjs
Set-Location ../hosting
npm run lint
npm run build
```

先检查副本，再进行任何同步。如有差异，核对 `website/` 和 `hosting/` 的改动后再按[运行与构建](cmt322ass1/hosting/README.md#运行与构建)同步。检查通过时，6 个服务模块、9 个共享模块以及页面和资源均应一致。记录日期、提交、Node 与 npm 版本、测试通过／失败／跳过数和构建结果。遇到失败先保留首条错误。

### 历史记录

[证据索引](cmt322ass1/website/docs/partb-security-2026-12-05/EVIDENCE-INDEX.md)区分本地、真实公网接口、真实浏览器和发布结果。[第 58 版修复记录](docs/MutiaLine-QA-v58.md)包含第 57 版公网闲置、登录回跳与并发反馈实测，以及断线后的私人内容保护。该版自动测试 460 项通过，0 项跳过。[第 57 版复验记录](docs/MutiaLine-QA-v57.md)覆盖 11 项遗留问题及边界场景，455 项自动测试通过，0 项跳过。

[第 56 版复验记录](docs/MutiaLine-QA-v56.md)列出 Q01–Q20 的验证范围和未测项。该版 434 项自动测试通过，0 项跳过。此前第 54 版全套为 431 项通过；v54 公网 API 为 192 项断言通过，另有 16 项托管检查和 96 项定向本地安全检查。这些是各自日期和范围的结果，不能相加当作一次完整浏览器验收。

Google 登录于 2026-12-09 使用已有所有者账号实际完成；不代表其他组员账号已经验证。普通用户真实公网账号、当前版本完整手机／四语点击回归、注册收信与找回密码复测等空缺见证据索引。历史截图和通过计数不能代替新一轮实测。

## 课程与资料责任

课程原文、团队增量需求与实际验收记录分别保留；网站完成与测试通过不代表课程最终评分。

图片、底图、OSM 路网和线路资料署名见 [图片来源](cmt322ass1/website/assets/images/SOURCES.md)及相关地图文档。开发中的 AI 辅助记录见 [AI 与来源](cmt322ass1/website/docs/AI-AND-SOURCES.md)。
