# 地图资料切换栏移除

日期：2026-10-25（Asia/Shanghai）。用户要求只移除地图页的“服务信息／官方资料”按钮，直接展示下方控件。

## 变更

- route-page.js 移除切换栏渲染、对应 import 和点击分支；map-controls.css 删除三条专属样式。标题后直接显示三视图、选站与施工情境，无残留空行。
- source 参数、默认 demo、官方深链接、页脚来源及跨页上下文保持。公告与商家页面的资料切换不在本次范围，数据与路网未变。
- 两份 PRD V1.9、PRODUCT、DESIGN 追加本次展示规则，替代地图页必须展示资料切换栏的旧描述。
- 现有控制器测试不再模拟已删除按钮，改用官方深链及异步数据隔离验证；目录切换用例保留。

## 实际验证

执行 tests/public-announcement-lifecycle.test.mjs、public-businesses.test.mjs、public-scenarios.test.mjs、route-geographic.test.mjs、impact-overlay.test.mjs、navigation-context.test.mjs、source-status.test.mjs、route.test.mjs：85/85通过，0跳过，见 tests.tap。

内置浏览器本地1280px与375px各检查四语，共8状态：无资料切换按钮、无页面横向溢出、选站与图层保留；375px实际切换S19至S07并关闭车辆绕行后，四语切换仍保留。实际切换线路示意图、卫星视图，所选站点和图层状态保留；从页脚“线路与地图依据”打开官方示意图，仍正常显示且不混入五课程情境。见 browser-checks.json、mobile.png。

设计检测器提示既有字号、色值、圆角与设计文档标度不一致的 advisory。本次没有新增这些样式，未扩大为整体设计重做。

公网发布后实际打开中文S19街道地图，确认切换按钮为0、五情境、街道选中及S19保持，无横向溢出，地图底图可见。截图 public-map.png。本轮未重新执行全站、后台写入、跨浏览器或实体手机测试，不以历史记录替代。

## 公网发布

- 版本45；2026-10-25 14:09（Asia/Shanghai）服务返回 succeeded。
- 地址：https://mutialine-hub.hanbowen9698397.chatgpt.site
- Project：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf
- Version：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_cbfa652784d481918b9cd003de196338
- Deployment：appgdep_6add9cf868d4819185154871a4386662
- Source commit：e77b0f9c324a234839cc9dfab0270cf5bb09171b
- 公网仍public；没有数据库写入、迁移或测试记录清理。原GitHub仓库没有提交或推送。
