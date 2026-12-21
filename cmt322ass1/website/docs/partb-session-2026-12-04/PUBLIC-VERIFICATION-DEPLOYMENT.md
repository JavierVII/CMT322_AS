# 公网复测修复发布记录

发布日期：2026-12-05（Asia/Shanghai）。原完整公网复测针对 v53；本次将修复发布为 v54。测试范围与未验证项见 [PUBLIC-VERIFICATION.md](PUBLIC-VERIFICATION.md)。

## 实际发布结果

- Site：`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf`，沿用 public 访问范围。
- 源提交：`208007245d32a1b16ad8f54af3ad6df4e7db7c49`。
- 保存版本：54，`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_f14a814e13508191a184809a2e8649c7`。
- 部署：`appgdep_6b13b20e09bc819185507dbad5787470`。
- 原生部署工具返回 `succeeded`，时间 `2026-12-05T06:41:39.516577+00:00`，即北京时间约 14:41:39。
- 公网地址：https://mutialine-hub.hanbowen9698397.chatgpt.site
- 环境版本仍为 6；本轮没有新增数据库迁移、修改管理员白名单或重置业务数据。

## 修复与发布前验证

- 相同账户撤销管理员权限时，清空私人工作区，取消加载中的旧请求，并阻止迟到的旧会话响应恢复管理员入口。账户页快捷入口同步权限，保留该账户的普通用户草稿。
- 登录、注册及超时提示入口在使用时读取当前合法页面上下文，保留地图选站、图层及公告关联，继续过滤私密参数和站外返回地址。
- 最终自动化 **431/431 通过，0 失败、0 跳过**。原日志：`E:/web/tmp/partb-permission-final-2026-12-05-tests.txt`。
- 本日同步作者源码后，使用 Sites 构建工具重新完成生产构建；源工作流提交并推送上述 SHA，打包 `partb-public-retest-20261205.tar.gz`，再保存和部署。
- PRD V1.10 三份副本内容一致，SHA-256 为 `D4B6C384B4F2DAF1BDFFC39063F227BD277D9345A127385D0BC301B2C18245D3`。

## v54 上线抽检

2026-12-05 06:42:24 UTC 完成 **11 项检查**：

- 线上六份脚本 account-nav、account、admin、auth-api、session-activity、session-monitor 的响应内容哈希均与发布源码一致。
- 无 Cookie 的 auth/session 返回 200、authenticated=false。
- 匿名请求反馈、公告、商家、施工情境四个管理 API 均返回 401。

首轮请求在建立连接时出现 ConnectTimeoutError，尚未取得页面或 API 响应；重新运行后上述 11 项均完成，没有更改产品代码。脱敏结果见 [public-v54-smoke-retry-result.jsonl](public-v54-smoke-retry-result.jsonl)。

这是发布后脚本一致性及匿名权限抽检，不是 v54 完整业务重测。v53 的真实 30 分钟闲置、真实管理员登录退出、104 项公网 API、手机尺寸反馈闭环和 72 个四语布局状态仍按其原日期与版本记录；最后补充的权限乱序修复通过自动化回归，未再进行浏览器撤权操作。普通用户真实公网账户、Google／邮件验证、实体手机及专项多浏览器等限制保持明确。

原有测试公告、商家和历史记录继续保留；本轮新建的两条测试反馈也保留。文档与日志不保存密码、Cookie 值、认证令牌或反馈查询密钥。
