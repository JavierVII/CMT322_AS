# 公网五情境 UI 保存与恢复验证

本记录已由主线程的真实公网执行证据更新，替代此前“子代理无浏览器连接”的待测状态。子代理没有绕过连接限制或执行API写入；以下公网操作由主线程通过CUA正常网页界面完成。

## 环境与方法

- 站点：https://mutialine-hub.hanbowen9698397.chatgpt.site/。
- 浏览器为Codex内置浏览器，使用已有登录管理员会话；本轮涉及375px与1280px窗口，不代表独立Chrome／Edge／Firefox或实体手机。
- 原值来自可见表单，保存在public-scenario-originals.json；具体观察在public-ui-results.json的scenarios条目。先小幅修改，保存并检查公众地图，再恢复表单原值并保存。

## 实际结果

| 站点 | 修改范围 | 公众验证 | 原状态及每日结束 | 恢复结果 |
| --- | --- | --- | --- | --- |
| S07 | 四语 description＋status＋dailyEnd | 文案／时段／地图均确认 | inProgress；18:00 | 已确认保存并清除测试文案 |
| S08 | 英文 description＋status＋dailyEnd | 文案／时段／地图均确认 | planned；18:00 | 已确认保存并清除测试文案 |
| S09 | 英文 description＋status＋dailyEnd | 文案／时段／地图均确认 | inProgress；18:00 | 已确认保存并清除测试文案 |
| S19 | 英文 description＋status＋dailyEnd | 文案／时段／地图均确认 | completed；18:00 | 已确认保存并清除测试文案 |
| S20 | 英文 description＋status＋dailyEnd | 文案／时段／地图均确认 | planned；18:00 | 已确认保存并清除测试文案 |

S07的公众检查逐一覆盖en、ms、zh-Hans、zh-Hant，四语text／hours／map均为true。其余四项的文案编辑和直接公众文案检查为英文，不扩写成五项都编辑了四语；界面四语切换与布局检查另见public-ui-results.json：56次布局观测，涵盖52个模块／语言／尺寸组合及4次重复复核，均无横向溢出；另检查3个图层开关。

五项的status和dailyEnd连同已改文案均由主线程报告恢复原值；JSON中每项有restore-saved success=true和public-restored noTestMarker=true。S20另有hoursRestored=true。恢复是一次新的管理员保存，不声称版本或审计记录被回退。

## 版本50发布后的补充

为检查保存结果焦点，主线程再次将S20 dailyEnd暂改为17:50，确认焦点到scenario-save-success，再恢复18:00。最终后台确认dailyEnd=18:00、status=planned；新载入公众地图确认08:00–18:00、无测试文案，商家关联和business参数保留、地图可见。对应postdeploy-final-public条目的noTestMarker／hoursRestored／businessLinked／selectedBusiness／map均为true。

站点、标题、几何和道路不在此次UI可编辑范围，未操作坐标或路线；公众地图可见验证与本地HTTP哈希冻结检查分开记载。本次公网UI没有作几何字节级比较。

## 证据边界

本记录不证明重新登录、Google OAuth、SMTP、注册验证码或密码找回流程已复测。超时、冲突、身份切换等故障注入来自独立自动化fixture，不冒充此次公网操作。主线程实际操作结果见public-ui-results.json；本地五情境HTTP和480个HTML结构组合见LOCAL-SCENARIO-AND-MARKUP.md，不与公网计数相加。
