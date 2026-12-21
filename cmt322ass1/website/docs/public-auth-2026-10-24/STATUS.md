# 公网账户复核：2026-10-24

状态：发现的问题已修复并发布版本 32；真实邮箱注册、验证码、密码登录、恢复以及非所有者 Google 登录仍待用户操作，不能称完整验收完成。本记录接续 2026-10-23 的版本 31 记录，不把历史实际认证结果计为本轮通过。

## 已修复

1. 已登录用户请求恢复邮件后，切去邮箱再返回会因正常会话仍存在而离开验证码页。现在同身份保留恢复验证步骤、输入和冷却；换号或会话失效仍清理私人内容。
2. 服务端安全返回目标漏掉 account 的 tab，导致恢复密码后丢失账户安全页目标。现在仅允许账户页的 feedback/profile/security，拒绝非法或重复值，站外地址仍不允许。
3. Google 取消或交换失败丢失原地图/反馈任务。现在有效流程中的失败回跳保留经过校验的站内 returnTo。
4. 账户详情的地图已用 record.source，但其他导航沿用入站模式。现在成功加载详情后统一恢复记录模式；关闭详情、切页签/语言保留最近确认模式，失败及过期响应不覆盖它。

两份 PRD V1.5 已同步上述合同。没有增加权限角色、用户强制登录、自动受理或新公众功能。

## 本轮实际检查

- 新增 auth/API 回归先得到 38 项中 5 项失败，修复后 38/38；账户 source 回归先 0/3，修复后 3/3。
- 根代理运行原 website 的 `node --test tests/*.test.mjs`，显式加载 Sites checkout 的 Supabase SDK，最终 180/180 通过、0 跳过。分组数量包含在全套中，不重复累计；SDK HTTP 模拟不等于真实外部认证。
- sync-portal 完成，Vinext 五阶段构建成功。
- 公网登录页四语与 375/768/1280px 共 12 状态：无横向溢出、Google 入口启用、取消错误文案四语正确、source=official 与 S08 街道地图 returnTo 保持。见 public-login-layouts.json；这是内置浏览器视口，不是实体手机或三浏览器验收。
- 公网通过正常 Google 登录入口到达 accounts.google.com，实际授权请求 scope 为 `email profile openid email profile`，去重后仅基本身份三个范围。没有选择账号、完成新的 Google 登录或授予其他权限。
- 为检查修复，持有效流程 Cookie 人工导航至本站 callback 的 `error=access_denied`，公网正确回到 oauthCancelled，并保留 `/map?source=official&station=S08&view=streets`。这是模拟取消回调的线上检查，不冒充组员真实取消操作。
- 公网 auth.js/account.js 均 HTTP 200，逐文件 SHA-256 与原网站源码一致；两份 V1.5 内容哈希一致。见 public-assets.json。

## Google 对外访问范围

只读控制台确认实际 MutiaLine Hub Web 客户端在所选项目中；当前用户类型 External、发布状态 Testing，测试用户名单为空。数据访问页没有已登记的范围行；实际请求范围以上述真实 OAuth URL 为准，不能仅凭控制台列表推定请求为空。

Google 官方明确：仅 openid/email/profile 的 Testing 登录有例外，不要求加入测试名单。学校/企业 Workspace 账号仍可能受组织策略限制。因此，当前事实支持基础登录配置符合其他个人 Google 账号使用的条件；尚未证明任一组员实际成功。

- [Google Manage App Audience](https://support.google.com/cloud/answer/15549945?hl=en)
- [Google OAuth app state overview](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview)
- [Supabase Google 登录](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

本轮没有发布 Google OAuth 应用、增加测试用户、修改客户端凭据或扩大授权范围。

## 已发布

- URL：https://mutialine-hub.hanbowen9698397.chatgpt.site
- Public version：32；audience：public；environment revision：4。
- Commit：`a3a7a7c03bc5f11685fc71fdd6e9f28c6d184134`。
- Saved version：`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_5475928b38e88191ae6d63a0e96b8a0d`。
- Deployment：`appgdep_6adc1e09edd08191aa868c1ff369857b`，工具返回 succeeded。
- Published UTC：`2026-10-24T02:55:31.996621+00:00`。
- Sites archive_storage：183 files，23,869,440 bytes，SHA-256 `c64dee3e410407e7809f888a3bdf716ac77c81fb9f3c706c2370b3fde8a658cf`。
- Sites 源按工作流提交/推送；原 CMT322_AS GitHub 仓库未提交或推送。

## 待继续的真实流程

已为新的测试邮箱别名准备公网注册页，保留 demo、S07 和反馈页返回目标。浏览器规则要求用户亲自输入新密码并接受账户说明，已请求用户在发出注册邮件后停在验证码页。不得从页面就绪推定已发信、已收到、已验证或已登录。

仍需：正确/错误/重发验证码、真实密码登录、账户安全发起恢复、返回邮箱后的步骤保持、密码重设及重新登录、普通用户反馈归属与公众跟踪，以及另一 Google 账号的真实登录。旧 Cookie 撤销、自然令牌到期、实体手机及三浏览器仍不在本轮已完成范围。未记录密码、验证码、查询密钥或认证令牌。
