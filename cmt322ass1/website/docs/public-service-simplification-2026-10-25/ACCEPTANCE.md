# 公众资料入口与地图视图精简

日期：2026-10-25，Asia/Shanghai。

## 用户授权与变更

公告与商家目录移除“服务信息／官方资料”切换栏及空容器，默认继续展示demo服务内容；官方资料保持独立，只从既有页脚来源链接或旧官方深链接访问。删除已无使用方的sourceControls渲染函数和按钮CSS；source解析与导航工具保持。目录未知商家提示移至页头后，保留错误提示能力。

地图公众入口仅保留schematic/streets。旧satellite参数回退streets并规范URL，保留source、station、scenario、business/notice和图层状态；点击处理只接受这两种视图。首页地图介绍、四语地图指南／联网说明／地图来源措辞及map.html描述同步更新，页脚不再渲染卫星专属说明。底层未暴露的卫星渲染分支及历史研究资料没有扩大清理。

两份PRD V1.9、PRODUCT与DESIGN追加用户最新范围，替代旧三视图及页面内模式切换要求。业务数据与服务端权限不变，之前保留的测试公告、商家不清理。

## 实际验证

- 定向自动测试101/101通过，0跳过，见tests.tap。包含公告/商家生命周期、情境数据隔离、两种source下旧satellite链接四语回退、地图与导航关联。子代理77项是其中子集，不叠加计数。
- 公告/商家目录在1280与375宽度各四语，共16个页面状态：无模式按钮、无页面横向溢出，S07与道路封闭/餐饮分类筛选保持。
- 公告DA01与商家DB01详情各四语，共8个详情状态：地图与反馈链接参数正确。实际公告地图链接打开S07街道图，实际商家反馈链接打开反馈页并选中S07，没有提交反馈。
- 本地旧satellite链接在375宽度四语共4状态均为街道图，S07、DB01、DEMO-S07、车辆绕行关闭及其余图层开启保持。合计28项DOM记录见browser-checks.json，手机地图图见mobile-map.png。
- 设计检测49条为既有字号、色值、圆角文档一致性advisory，未新增样式，不据此扩大整体改版。
- 公网发布后确认公告7条、商家9条，包括用户要求保留的AN-ee4244f5-106b-4579-a9b0-f3319c38ee26和BU-451f8ae6-008a-4baf-969b-2b5fefc5b91e；两页无资料按钮。实际点击页脚官方公告与沿线地点链接，分别显示7条官方资料和8个地点且source=official。旧satellite公网深链回退街道，S07、DB01和detour=0保持；已查看底图。截图public-map.png、public-directory.png。

本轮未进行全站、SMTP/登录、后台增删改、实体手机或独立Chrome/Edge/Firefox复测。此次自动测试与内置浏览器结果不替代上述范围。

## 发布

- 版本46，2026-10-25 14:21（Asia/Shanghai），部署返回succeeded。
- https://mutialine-hub.hanbowen9698397.chatgpt.site
- project_id: appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf
- version_id: appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_d36b36c8bd608191b8ecb5e8a5657564
- deployment_id: appgdep_6add9fd01a448191a1b5416d5d3d7d1d
- commit_sha: 995b2ec43441fee3ce149c5085eb258fff827d47
- 保持原public访问范围，无数据库迁移或写入；原GitHub仓库没有提交或推送。
