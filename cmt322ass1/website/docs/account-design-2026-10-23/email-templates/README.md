# MutiaLine Hub 验证码邮件模板

日期：2026-10-23。状态：已保存至 Supabase 的源模板；**公网版本 31 已发布，本地真实邮件注册/恢复和密码登录已有相应核验，但未在公网另行重复这些邮箱流程**。已在 Supabase 保存并重新加载确认 Gmail SMTP 和 Google 提供方启用；SMTP 使用现有账户 `hanbowen9698397@gmail.com`。注册与恢复邮件正文已从控制台编辑器复制全文，与本地对应模板比较一致后点击保存。Google 真实授权在本地和公网均已用所有者账户验证，不推定其他独立 Google 账户也已通过。此前两次恢复请求的 503、首次日志中的 Gmail 535 认证错误，已在用户直接保存新的 SMTP 凭据后解决；该历史错误不再是当前阻塞。本目录不含实际验证码、邮箱密码、应用专用密码或提供方密钥。

## 配置位置与内容

模板位于 Supabase Dashboard 的 Authentication → Email Templates。以下为本轮已配置的对应关系；后续更新时将 HTML 文件的完整内容粘到相应正文编辑器，不要把两个模板互换。

| Supabase 模板 | 正文文件 | 用途 |
| --- | --- | --- |
| Confirm sign up | `confirm-signup.html` | 邮箱＋密码注册后的邮箱验证 |
| Reset password | `reset-password.html` | 忘记密码后的恢复验证码 |

Confirm sign up 的已保存 Subject（194 个字符）：

```text
MutiaLine Hub | {{if eq .Data.preferred_locale "ms"}}Sahkan e-mel{{else if eq .Data.preferred_locale "zh-Hans"}}验证邮箱{{else if eq .Data.preferred_locale "zh-Hant"}}驗證信箱{{else}}Verify email{{end}}
```

Reset password 的已保存 Subject（211 个字符）：

```text
MutiaLine Hub | {{if eq .Data.preferred_locale "ms"}}Tetapkan semula kata laluan{{else if eq .Data.preferred_locale "zh-Hans"}}重设密码{{else if eq .Data.preferred_locale "zh-Hant"}}重設密碼{{else}}Reset password{{end}}
```

本轮控制台显示 Subject 上限为 255 个字符；以上两条精简后的完整模板分别为 194 和 211 个字符，已被控制台接受。这里计算的是含 Go 模板标记的原始字段，不是某一种语言渲染后的主题长度。Subject 不含验证码，减少通知预览中的凭证暴露。已核对所有者 Gmail 中的英语恢复邮件 `MutiaLine Hub | Reset password`，以及普通测试账户本次简体注册邮件 `MutiaLine Hub | 验证邮箱`，未出现裸 Token 模板。这不等于马来语/繁体邮件或全部邮件客户端都已通过。

## 语言与安全边界

HTML 正文和已保存 Subject 使用 Supabase 的 Go 模板条件，读取用户认证 metadata 的 `.Data.preferred_locale`：`ms`、`zh-Hans`、`zh-Hant` 对应指定语言，其余值（包括 `en`、缺失或不支持的值）回退英语。注册后端只写允许的 locale 值；此 metadata 只决定邮件语言，不决定角色或权限。

恢复邮件使用认证服务中已经保存的 preferred_locale，不能从匿名恢复请求安全地随意修改另一个账户的 metadata。只在网页切换语言、或 D1 profile 保存 locale，不等于认证 metadata 已同步；因此恢复邮件可能使用注册时语言。Google 新用户或旧用户缺少该字段时使用英语。需要将恢复邮件即时跟随网站语言时，应另外设计受验证的 metadata 同步流程，不能声称当前已经支持。

正文只包含 `{{ .Token }}` 这个验证码占位符，不使用 ConfirmationURL、TokenHash、RedirectTo、验证码链接或带凭证的 URL。使用者需回到发起请求时已打开的本站页面输入验证码。模板没有固定过期分钟数，不能把本站恢复会话的十分钟改密码窗口等同于邮件 OTP 有效期；实际 OTP 时效由认证服务配置决定。

视觉采用内联样式、表格布局、蓝色品牌文字与验证码块，无远程图片、字体、脚本、表单或跟踪像素。发件人名称可使用 MutiaLine Hub，但可用发件地址和投递配额应以真实 SMTP 配置为准；不得伪造 MRT、政府或无法验证的发件域名。

## 应执行的真实验证

- 四个 preferred_locale 值与缺失字段分别预览正文和 Subject；确认未知值回退英语，没有裸模板标记。
- 注册使用 Confirm sign up 模板；恢复使用 Reset password 模板，两者不能互认验证码用途。
- 由本人在真实邮箱收取，检查发件人、主题、正文、垃圾邮件归类、手机邮件显示、复制验证码与回原网页输入。
- 测试错误、过期、重复使用及重新发送的验证码，核对后端权限；恢复验证仅允许改密码，不授予普通账户或管理员权限。
- 不把实际邮件里的验证码、凭据或私人收件内容保存为仓库截图、日志或测试夹具。

本轮已完成模板准备与源码检查、SMTP/Google 启用状态的保存后复核，以及正文与本地模板一致性比较后保存。Google 实际授权先成功返回本地 3221 服务、资料保存后恢复原地图上下文，随后也完成所有者的公网登录与管理员访问。用户确认保存新 SMTP 凭据后，本地已开启邮箱流程，通过忘记密码界面成功请求并在真实 Gmail 收到恢复邮件，OTP 验证后进入 `/login?source=demo&step=password`。该 Google 账户缺少 preferred_locale，因此英语回退合理。用户随后已自行设置新密码并用邮箱＋密码登录；本地个人中心、管理员入口与工作台、既有本人反馈已实际核验，未读取或保存新密码。

用户本人另行完成普通邮箱别名账户的注册、OTP 和资料填写；接手时已经登录，未代设或读取密码。随后核对账户安全页的别名、本次简体注册邮件、普通账户无管理员入口及直接 `/admin` 无权限，并完成普通用户提交、管理员处理、公开回复可见/内部备注不可见和双向个人记录隔离的本地验证。验证码用途交叉拒绝、密码重设后的全部旧会话撤销、自然令牌刷新、其他语言邮件和所有邮件客户端仍待验证。

OTP 用途隔离和身份草稿保护修复已落地；最新原网站全套自动检查 173/173 通过、0 跳过，包括 2 项常驻 SDK 模拟 HTTP 检查和 10 项前端 DOM 状态回归。sync-portal 完成，构建在补齐 runtime PATH 后成功。公网版本 31 已确认发布，线上所有者 Google 登录/退出/再次登录、管理员人工处理及匿名公开跟踪完成限定验收，另有 56/56 公网 HTTP 检查通过。邮箱注册、密码登录与恢复未在公网重复，不能由这些结果推定所有邮件/浏览器都通过；完整范围见 [本轮接入状态](../SETUP-STATUS.md) 和 [发布记录](../DEPLOYMENT.md)。

## 官方依据

[Supabase Email Templates](https://supabase.com/docs/guides/auth/auth-email-templates) 定义了 `.Token`、用户 metadata `.Data`、Go 条件模板及托管项目的编辑方式。本文配置状态来自本轮实际控制台操作与复核；官方文档本身不证明本项目邮件已经送达或登录流程已经通过。
