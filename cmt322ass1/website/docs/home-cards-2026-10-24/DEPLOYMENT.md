# 公网发布 · 2026-10-24

- URL：https://mutialine-hub.hanbowen9698397.chatgpt.site
- audience：沿用public。
- Sites version：34。
- source commit：1dca2e2670e1725f8064f0502dc68b9ce52019b8。
- saved version：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_46c548c861ac81919a9bc0b391f6d325。
- deployment：appgdep_6adcbdb9b8c88191ad87de2ad7506514，succeeded。
- archive：E:/web/sites/mutialine-hub-home-cards-20261024.tar.gz。
- environment revision：4，未修改环境或认证配置。

先同步HTML/assets/server，Sites build成功；由官方workflow推送对应源代码并打包，然后保存并部署。未提交或推送原GitHub仓库。

## 上线后实际抽检

- 公网首页已包含等宽双卡片、三个图标分组和六个社区服务入口；详情默认aria-expanded=false、aria-hidden=true且inert，点击后分别true/false/非inert。
- 公网顶部“登录”打开登录表单，“注册”直接打开注册表单（mode=register），两者保留source=demo与当前returnTo。
- 公网375px四语账户入口无横向溢出；结果见public-entry-checks.json。
- 滚动后圆球菜单内登录、注册均可见且URL正确；Escape关闭菜单。
- 保存public-home-cards.png与public-home-expanded.png；关闭临时测试标签并恢复浏览器视口。保留用户正在使用的本地3220预览和公网首页。

本轮没有填写/提交认证凭据、创建账户、发送邮件或写入反馈；这些不是本次UI发布的验证声明。完整范围及未测项见ACCEPTANCE.md。
