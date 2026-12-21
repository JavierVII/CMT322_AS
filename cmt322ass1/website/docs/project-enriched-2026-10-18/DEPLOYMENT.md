# 工程介绍页扩充：公网发布记录

- Sites 项目：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf
- 版本：17
- 保存版本 ID：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_e38a7d18b38c8191b70328176d0c45c2
- 部署 ID：appgdep_6ad4c9fde8f081918389e4ebba854bde
- Sites 源码提交：b3b787cba49c55cb9547fa15fec169585e5c84a5
- 部署终态：succeeded，返回时间 2026-10-18T13:31:05.341484+00:00。
- 公网工程页：https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/project?source=demo
- 保留原 public 访问范围，没有改变访问权限。

## 本轮实际发布验证

103 个运行文件复制到既有 Sites checkout 并逐文件比较 SHA256。归档含 103 个运行文件与 hosting.json，总计 104 个文件。

`node docs/project-enriched-2026-10-18/verify-public.mjs 17` 在 2026-10-18T13:31:23.313Z 完成：六个主页面和工程子页均 HTTP 200；6 个 JS、project.css、5 张新增照片均 HTTP 200，SHA256 与本地逐一相同。详见 public-check.json。

内置浏览器重新加载公网工程页，实际显示 22 个站点、五个地点条目。由英语切到简中并展开 S13，选站同步 S13，USM 图片实际加载且显示。线上截图见 public-places.png，已将公网页保留在用户浏览器。

本轮没有提交或推送原 CMT322_AS GitHub 仓库。上述源码提交仅属于既有 Sites 发布仓库；不把公网 HTTP 检查解释成六页业务全量回归。
