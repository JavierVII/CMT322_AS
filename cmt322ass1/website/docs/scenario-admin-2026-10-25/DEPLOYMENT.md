# 施工情境管理公网发布

2026-10-25，通过Sites原项目发布v42，保持public访问。

- URL：https://mutialine-hub.hanbowen9698397.chatgpt.site
- 项目：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf
- 版本：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_5d0c1f7b16b88191b0c09b4e05d494d7
- 部署：appgdep_6add7d5690e48191b7b8a8a66190d21c
- 状态：succeeded，2026-10-25T03:54:24.401104+00:00
- 源提交：2a20b99b2d47185d714684a835ef65974a2895e0
- 构建：Vinext五阶段成功。
- 制品：E:/web/sites/mutialine-hub-scenario-admin-20261025.tar.gz
- SHA-256：6c74663db0862ce9b7bf9fa1f7837dd098fae858cf6647ef574943daf65982ba
- 制品大小25088000字节，228文件。
- 数据库追加0005_sharp_silver_samurai.sql；环境版本仍为4，没有改变身份配置或访问权限。

## 上线后实际检查

1. 公网/api/scenarios返回五项并通过前端完整结构校验；geometry、roadNetwork、provenance、站点字段与原基线完全一致。匿名读取管理列表/详情、匿名写入均返回401。
2. 使用已有真实Supabase管理员会话打开施工情境管理，S07–S20五项可见，S07初始版本0。
3. 在S07的description与vehicleAccess四语末尾增加“可在地图查看路线”的对应语言句子，通过真实界面保存到版本1。未改公网施工日期、状态或几何。已打开地图通过更新通知读取新文字，375px四语均显示更新，站点与三层开关保持，页面无横向溢出。
4. 实点地图相关商家DB01，四语详情显示更新的通行说明，地图链接保留S07/DEMO-S07/DB01，反馈链接保留S07及demo。
5. 通过后台把八个说明字段还原原文，保存至版本2。后续公网API逐字段深比较确认五项可编辑值全与原始基线相同；其他四项仍为版本0。两次实际保存记录作为审计保留，没有删除审计。
6. 商家详情实点反馈，页面带入S07。公告DA01详情实点地图进入S07，保留notice与scenario，切到卫星视图仍保留三层选择。
7. 上线前后公告6条与商家8条公共响应SHA-256相同，未覆盖独立管理内容。此项仅覆盖公众数据，不代表私有账户/反馈逐行比较。
8. 公网后台375/768/1280×四语12种状态均实际记录对应窗口宽度，无横向溢出；重新进入S07显示版本2及还原后的原文。截图public-admin-scenarios.png、布局数据public-layouts.json。
9. 公网S07卫星视图加载提示消失、图层状态与notice/站点保留；手机截图public-satellite-mobile.png。新反馈状态规则由自动测试覆盖，本轮未在公网额外提交测试反馈。

结果数据见public-api-before.json、public-api-after.json、public-linked-flows.json。窗口尺寸、截图与未测范围见ACCEPTANCE.md。未提交或推送原GitHub仓库；Sites自己的源仓库由发布助手提交。
