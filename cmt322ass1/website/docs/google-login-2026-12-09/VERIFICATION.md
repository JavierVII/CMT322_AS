# Google 登录故障与恢复验证

日期：2026-12-09（Asia/Shanghai）。网站：MutiaLine Hub 现有公网部署。

## 故障复现

- 本站 `/api/auth/session` 返回 200，configured=true、providers.google=true；该接口只说明本站配置存在，不证明外部认证服务健康。
- 本站 `/api/auth/google` 返回 303，创建 flow 与 PKCE Cookie，redirect_to 指向本站 `/api/auth/callback`。
- 2026-12-09 14:42–14:43 UTC，在命令行及真实内置浏览器均复现 Supabase `/auth/v1/authorize` 返回 526 Invalid SSL certificate；错误页面将源主机指向 Supabase hibernation-pool。故障在 Google 账号选择前发生。
- 控制台当时需要用户重新登录。尚未观察到项目暂停页面，不能把 hibernation-pool 域名推断为项目已暂停，亦未证明证书过期、特定证书问题或永久配置错误。

## 用户登录控制台后复核

- 用户回复“已登录”后，真实 Supabase 控制台显示项目 Healthy。
- Google 提供方 Enable Sign in with Google 为开启状态，Client ID 已填，Client Secret 已设置但未揭示；回调为该 Supabase 项目的 `/auth/v1/callback`。两个放宽安全条件的开关保持关闭。
- 未执行 Resume、项目重启、配置保存、密钥修改、安全降级或网站部署。用户手动操作期间是否进行了其他恢复动作，未经本执行者核实。

## 恢复后的真实浏览器流程

- 从公网 `/login?source=demo` 点击“使用 Google 继续”。
- 成功进入 `accounts.google.com` 账号选择页，选择已有的所有者 Google 账号。
- 成功返回本站 `/account?source=demo&tab=feedback`，显示“我的账户”、退出登录、管理工作台入口和本人反馈列表。
- 因此，这个已有 Google 账号在本次复核时已完成实际登录与站内会话建立，不再只是检查到提供方跳转。
- 过程没有出现新的授权许可确认页，没有创建新账户或修改凭据；记录不保存 OAuth code/state、Cookie 值、令牌或密码。

## 结论与范围

先前外部 Supabase 授权路径的 526 故障在复核时已消失。现有 Google 提供方配置没有被本执行者修改，无法据此确定故障消失的具体原因或保证不再复发。最终保留登录成功的账户页供用户查看。

本次验证仅覆盖已有所有者 Google 账号，不代表其他组员账号、Google 测试用户／发布范围、邮箱注册与找回密码、普通用户权限、跨浏览器或手机布局已经重新测试。若其他账号仍出错，应按其实际错误重新定位，不沿用本次成功结论。
