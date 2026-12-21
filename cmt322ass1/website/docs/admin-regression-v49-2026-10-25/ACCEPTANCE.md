# 后台全流程复测与版本50修正验收

日期：2026-10-25。范围：现有四管理模块及公众公告、地图、商家、反馈到跟踪联动。证据目录保留v49命名；本轮发现的问题修复后已部署版本50。未增加功能或改写PRD范围。

## 本轮发现并修复

真实公网手机尺寸操作发现：保存成功后页面重绘，键盘焦点落到BODY，成功提示虽存在却不易定位。四个管理员控制器现为保存结果提供稳定ID及可编程焦点；仅当前身份、请求、模块及可见文档允许恢复焦点，不抢占用户正在使用的语言、搜索等控件。未知结果继续聚焦原请求重试，字段错误定位正确字段。详细实现与七组新增回归见FOCUS-FIX.md。

版本50发布后，四模块实际结果焦点分别确认到notice-save-success、biz-save-success、scenario-save-success、admin-save-success；证据见public-ui-results.json的issues条目。

## 分层验证结果

| 层级 | 本轮结果与准确边界 | 证据 |
| --- | --- | --- |
| 修复后完整自动测试 | 361/361通过，0失败、0跳过；含359个顶层用例及嵌套用例。安装的Supabase SDK用例使用模拟HTTP，不是真实认证。 | final-full-tests.tap、execution-final.json |
| 保存焦点定向回归 | 60/60通过，是上述361项的子集，不能相加。修复前354项仅为基线。 | focus-regression.tap、full-tests.tap |
| 本地五情境HTTP | 5/5修改及恢复；每项22字段路径，10/10非法日期／几何注入拒绝，公众元数据同步、固定几何和路网哈希不变。真实handler＋内存SQLite＋模拟管理员。 | scenario-http-results.json、LOCAL-SCENARIO-AND-MARKUP.md |
| HTML结构 | 480/480状态组合通过，检查四语、保存区、唯一ID、非提交按钮及草稿／pending不被渲染改写。这是修复焦点前的结构检查，不是浏览器或最终焦点验证。 | manager-save-semantics-results.json |
| 真实公网UI | 主线程使用CUA正常网页完成下列流程；本轮浏览器仅Codex IAB。 | public-ui-results.json、PUBLIC-SCENARIOS.md |

四控制器node --check通过。上述各层分别记录，不汇总成一个所谓浏览器测试总数。

## 公网实际流程

- 公告：空白校验、四语草稿保留、新建、公众四语详情、编辑标题与时段、删除旧链接、恢复及首页海报联动均检查。首页确认原三图＋三张已加载SVG海报，海报alt按四语更新。
- 商家：空白校验、四语草稿保留、新建、四语详情、营业时间／状态编辑、地图联动、删除和恢复。最终删除旧详情显示本地化下架提示且弹窗关闭；恢复后弹窗正常。
- 五情境：S07修改四语description、status和dailyEnd；S08／S09／S19／S20修改英文description、status和dailyEnd。公众文案、时段、地图确认后全部恢复原值。S20发布后另测保存焦点，最终恢复planned与18:00，fresh公众地图确认08:00–18:00、无测试标记及商家关联。原值见public-scenario-originals.json。
- 反馈：提交前四语保留站点／分类／标题，新记录仅Submitted且URL不含查询密钥；管理员实际保存后依次In Review、In Progress、Resolved，公众四语显示三条公开回复、内部备注不外泄，已办结只读。另测只保存内部备注：公众仍Submitted、仅1个事件，内部内容不可见。
- 布局：375px与1280px共56次观测，包含52个模块／语言／尺寸组合及4次重复复核，0横向溢出；另检查3个图层开关。最终桌面与手机截图已由主线程视觉检查：public-admin-desktop.png、public-admin-mobile.png。

## 测量纠正与保留记录

最初home-poster的innerText探测不适用于图片，visible=false不构成产品错误；后续loaded图片、四语alt与3＋3项数已证实海报正常。商家旧链接最初用英文搜索繁中提示造成false，已由deleted-old-link-final纠正。反馈表单首个英文采样过早，后续form-locale-final逐语确认Submit feedback／Hantar maklum balas／提交反馈／提交回饋；不使用初次采样冒充语言验证。

- 公告AN-f62b342c-5ed3-44b4-80b1-444d21dc6785：删除测试后恢复发布。
- 商家BU-66f35ebc-6803-413c-9ce3-9612f38717c2：删除测试后恢复发布；最终已发布列表10项，原有及新增测试商家均保留。
- 反馈FB-20261025-2793B1C9：完成真实管理流程，保留Resolved记录。
- 反馈FB-20261025-9913096F：仅内部备注，保留Submitted及公众1个事件。

原有测试公告、商家保留；五情境可编辑元数据恢复原值，保存审计正常增长，不回退版本或删除历史。

## 未验证范围

没有独立Chrome／Edge／Firefox或实体手机验收，没有本轮Google OAuth、SMTP、邮箱注册验证码或找回密码复测；公网使用已有登录会话。未在公网注入断网、超时、版本冲突或身份切换故障，这些安全边界来自自动fixture回归。公网地图检查不等于几何字节审计；哈希冻结证明来自本地HTTP。未制作报告或演示材料。部署信息见DEPLOYMENT.md。
