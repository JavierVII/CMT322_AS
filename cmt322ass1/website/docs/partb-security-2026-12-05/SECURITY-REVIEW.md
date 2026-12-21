# Part B 安全证据审查草案

审查日期：2026-12-05。范围：作者目录 `website/server/`、相关公众／账户／管理员渲染边界及既有本地测试。本文是工作记录，不是渗透测试报告或“网站没有漏洞”的保证。

本轮只读审查产品代码，未修改产品、管理员白名单或线上数据。下列本地测试共 **96/96 通过**；没有发现需要立即修改产品的、可复现的新缺陷。公网结果由根代理另行记录，不能由这些本地结果推定。

## 已核实的措施

以下行号指本次作者目录中的文件，可从 `website/` 开始定位。

| 措施 | 代码证据 | 既有测试及本轮结论 |
| --- | --- | --- |
| 服务端输入校验 | `server/feedback-api.js:80` 调用反馈校验并限制 source、locale、UUID、查询密钥格式及允许字段；`assets/js/feedback-store.js:32` 按类型、字符数、分类、站点、同意字段校验。`server/announcements-api.js:31`、`server/businesses-api.js:13`、`server/scenarios-api.js:16` 校验可编辑字段、四语、日期和枚举；拒绝提交任意几何。 | `admin-api.test.mjs:107` — `server validates fields and refuses client-specified status or fake station snapshots`；公告 `values require exact categories, five stations, calendar dates, ordered daily times and controlled fields`；商家 `controlled fields require exact supported choices and all four languages with Unicode length limits`。通过。不是仅依赖前端表单。 |
| SQL 参数绑定 | `server/api-utils.js:10` 的 first、all、statement 均使用 `prepare(sql).bind(...values)`。查询密钥查找见 `server/feedback-api.js:132`；搜索见 `:145` 起，动态拼接仅来自代码固定 WHERE 子句，用户搜索文本和分页值继续绑定，并转义 LIKE 的 `%`、`_`、反斜杠。 | `admin-api.test.mjs:294` — `list combines source, station, status and literal search with pagination and scoped counts`，包括 `q=' OR 1=1--` 无匹配及 `%` 按字面搜索。通过。这是参数化与有限恶意输入证据，不是全面 SQL 注入扫描。 |
| 输出转义 | `assets/js/common.js:5`、`auth-api.js:4` 转义 HTML 元字符。公众跟踪 `track.js:44`、`:53` 转义反馈正文和管理员公开回复；账户 `account.js:27`、`:28` 转义记录；后台 `admin.js:148` 同时转义公开回复、内部备注及操作者文本。商家预览 `business-preview.js:7`、`:18` 起使用自身转义；公告 SVG 海报 `announcement-poster.js:13` 使用 XML 文本转义。 | `business-preview.test.mjs:56` — `preview escapes content and selector values, and encodes the business deep link`；`public-announcements.test.mjs:206` — `long, unbroken and malicious titles stay bounded, escaped and encodable without breaking homepage`，均直接执行产品渲染函数及其真实转义实现，通过。其他渲染辅助的范围见下节。服务器允许保留原文，不能写成“过滤掉所有脚本字串”。 |
| 最小公众数据投影与访问权限 | `server/feedback-api.js:36` 明确选择公众字段，仅返回 `is_public=1` 事件；`:46` 后的私有字段只供管理员投影。`:221` 在所有 `/api/admin/` 内容端点前执行 requireAdmin；`server/accounts-api.js:132`、`:136` 根据当前服务端 UUID 白名单定角色，不根据自报 stakeholder、邮箱或伪造身份头。`:436` 原查询密钥条件认领且仅认领未归属记录；`:445`、`:453` 的账户查询以当前 owner 约束。 | `admin-api.test.mjs:183` — `private notes/assignment and admin identity never enter public history or responses`；`accounts-api.test.mjs:182` — `stakeholder self-classification and provider metadata never grant administration`；`:283` — `claim requires the private key, is atomic, and never links records by email`。四种后台模块拒绝匿名／普通用户及伪造身份的相关测试通过。 |
| CSRF 同源防护 | `server/api-utils.js:14` 校验 Origin 与实际请求 origin 相等，同时要求 `X-MutiaLine-Request: 1`；如存在 Sec-Fetch-Site，则只接受 same-origin／none。`:19` 的写请求读取还要求 JSON 并按真实流字节数限制正文大小。Cookie 的 SameSite=Lax 提供额外边界。 | `admin-api.test.mjs:88` — `all public/admin writes enforce origin, JSON header, custom header and bounded body`；`accounts-api.test.mjs:510` — `auth/profile/claim writes require same origin and expose no provider errors`；公告、商家、情境的同源／正文限制测试通过。**这是同源、请求头及浏览器上下文校验，不是 CSRF token 机制；固定值 `1` 不是秘密令牌。** |
| Cookie、退出和闲置失效 | `server/accounts-api.js:100` 的线上 Cookie 使用 `__Host-` 名称、Secure、HttpOnly、SameSite=Lax、Path=/；`:168` 在业务库仅保存随机站内会话令牌摘要。`:176`、`:185` 判定 30 分钟闲置及 7 日硬期限，恢复会话另有固定 10 分钟限制；`:230` 后在认证提供方 I/O 后重查权威会话；`:265` 活动更新带账户及期限条件；`:279` 退出先撤销站内会话。 | `accounts-api.test.mjs:150` — `login is provider-verified, guards all return paths, and never stores provider tokens in D1`；`:329` — `logout revokes a copied app cookie even when provider logout fails`；`:542` 起的闲置、续期、硬期限、恢复限制、并发退出及不可复活边界共 10 项通过。读取会话不续期，带失效认证 Cookie 的首次新反馈提交不静默降级匿名。 |

另外，`server/accounts-api.js:20` 的 `safeReturnTo` 限制站内路径、参数和锚点，相关登录测试同时覆盖外站／危险返回目标。`server/api-utils.js:5` 及 `server/accounts-api.js:103` 设置 API 的 no-store、nosniff 和 no-referrer；异常响应不输出 SQL 或提供方原始错误。

## 实际执行的本地验证

在作者目录执行，退出码均为 0；使用真实请求处理器、内存 SQLite 及测试认证提供方，**没有连接线上 Supabase 或 D1**。

```powershell
node --test tests/admin-api.test.mjs tests/business-preview.test.mjs tests/public-announcements.test.mjs tests/public-feedback-lifecycle.test.mjs tests/public-scenarios.test.mjs
```

结果：69/69。涵盖反馈服务端安全、真实商家预览／公告海报渲染，以及公众页面控制器的四语、资料模式、存储失败、超时和关联入口状态。

```powershell
node --test --test-name-pattern='configuration fails|login is provider|stakeholder|claim requires|logout revokes|same origin|normal user and admin sessions|explicit account-bound|activity rejects|activity cannot revive|seven-day|recovery sessions keep|provider I/O crossing|logout during|atomic activity|expiry cleanup' tests/accounts-api.test.mjs
```

结果：16/16。包括身份来源、角色、认领、同源、Cookie 和会话期限边界。

```powershell
node --test --test-name-pattern='controlled fields|values require|CSRF|writes enforce|every language|all administration|administrator endpoints|account changes|identity is bound|all new operations' tests/announcements-api.test.mjs tests/businesses-api.test.mjs tests/scenarios-api.test.mjs
```

结果：11/11。覆盖三个内容管理模块的校验、权限、同源与身份绑定。

## 证据边界和注意事项

- **静态审查**：已核对上述代码与动态 SQL 构造、HTML/属性输出、公众投影、Cookie 和权限路径；不能据此保证其他未审查依赖、基础设施或所有攻击组合均安全。
- **渲染测试的区分**：商家预览与公告海报测试直接导入产品函数，执行真实转义。`public-feedback-lifecycle`、`public-scenarios` 的辅助器运行真实页面／施工面板控制器，但替换了 DOM、网络和 `esc`。它们证明这些渲染路径调用了转义并保留状态，不能单独证明生产 `common.js` 或真实浏览器的完整 XSS 防护；生产转义本轮另外静态核对。
- **浏览器未测**：根代理报告本轮浏览器工具为 `Local browser access unavailable`。没有新做浏览器脚本执行测试、CSP 执行验证、Chrome/Edge/Firefox 兼容性或手机视觉验收；不把字符串断言冒充浏览器动态 XSS 测试。
- **公网分开记录**：本审查者没有执行公网请求。根代理通报已完成 16 项 HTTP 检查，观察到 HTTP 302 到 HTTPS，以及页面 nosniff、no-referrer、no-store；所查响应未含 HSTS。此处仅转述观察，具体请求与部署结果以根代理证据为准。不能写成“HSTS 已启用”；缺少该头也不能据此推断已发生凭据泄露或确认可利用漏洞。
- **密码责任边界**：`server/accounts-api.js:368`、`:374` 将注册／密码登录交给 Supabase Auth。本应用没有自行实现密码哈希；本次没有检查提供方内部密码存储，不能把查询密钥／会话令牌的 SHA-256 说成密码哈希算法。SMTP、真实 OTP、Google OAuth 与密码恢复投递也不属于这 96 项本地测试。
- **资料访问意图**：公众反馈密钥是持有者查询凭证，明确认领后原密钥仍有效，这是既有产品契约；本轮没有把它改成登录后才能查，也没有从用户邮箱推断反馈归属。

结论：在已审查代码与本地测试范围内，可为 Part B 的至少三项安全措施提供具体实现和结果证据；本轮不提出未经复现的漏洞，也不因验收文档而增加新的产品功能。
