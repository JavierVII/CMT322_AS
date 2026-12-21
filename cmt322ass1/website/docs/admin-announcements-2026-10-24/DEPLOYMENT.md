# 公网发布与验证

- 发布时间：2026-10-25 00:04（UTC+8）。
- Site：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf；保留public。
- 版本39：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_b2da7dbe935881919d5140005bda9054。
- 部署：appgdep_6adcd6dbcc188191aae2395998687e84，native工具返回succeeded。
- 源提交：2db7771a9d447fcc452ee2777df02d0016292308（Sites独立仓库；未提交或推送原GitHub仓库）。
- 地址：https://mutialine-hub.hanbowen9698397.chatgpt.site/admin?source=demo
- 新迁移0002_slow_barracuda.sql增量创建公告覆盖和审计表；环境版本4未变。

## 实际公网验证

1. 原已登录站点所有者通过真实Supabase会话进入新版后台，可读取六条公告；不是本地fixture登录。
2. 在DA06英文正文两句之间增加空行并保存，版本0→1。刷新管理员页面仍保留改动；公众详情按两个段落显示，地图和反馈仍关联S07/source=demo。
3. 随后通过编辑界面恢复原正文并再次保存，版本1→2。公众API确认恢复；后台修改记录保留两次操作。没有发布测试标题、虚构新内容或改变施工日期/路线。
4. GET /api/announcements为200、六条记录；无Cookie GET /api/admin/announcements为401。公众响应不包含管理员审计身份。普通用户拒绝、事务、冲突及幂等在自动测试验证，本轮未另行登录普通用户实测。
5. 公网公告管理375/768/1280×四语12种布局状态，无横向溢出、表单控件越界；见public-layout-checks.json。
6. 首页三张原照片与三张动态SVG公告海报均实际加载成功，共六个轮播控制；公告海报链接仍进入对应详情。
7. 公网反馈模块加载原有记录及状态计数；本轮未修改既有公众反馈。反馈状态保存通过本地真实API/SQLite流程与自动测试验证。
8. 公网反馈详情额外抽检375px，未横向溢出；桌面、手机及公告管理截图存于本目录。已恢复正常浏览尺寸并保留用户原管理员标签页。

限制见ACCEPTANCE.md；本轮未宣称全站、三浏览器或真实手机全部验证。
