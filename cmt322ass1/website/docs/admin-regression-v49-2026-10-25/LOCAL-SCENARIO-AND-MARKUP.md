# 本地五情境 HTTP 与管理保存区语义复测

本记录只覆盖本轮执行的本地检查。没有操作公网、修改应用代码、清理公告或商家，也没有浏览器操作。

## 环境和执行

- 服务固定为 http://localhost:3222；核查端口拥有进程 PID 27464，命令为 E:/web/.qa/scenario-admin-server.mjs。已有服务复用，没有重启。
- 服务使用当前真实 handleFeedbackRequest、node:sqlite 内存数据库和测试 Supabase provider／管理员身份。服务器进程晚于所查后端处理文件的修改时间启动；不是公网 D1，也不证明真实登录或管理员白名单配置可用。
- fixture 仅监听 localhost，观测绑定 ::1:3222；证据见 local-fixture.json。
- HTTP开始：2026-10-25T10:14:53.310Z；结束：2026-10-25T10:14:54.321Z。
- 语义审查开始：2026-10-25T10:17:40.422Z；结束：2026-10-25T10:17:40.795Z。

执行命令（工作目录：E:/web/CMT322_AS/cmt322ass1/website）：

```powershell
node docs/admin-regression-v49-2026-10-25/scenario-http-audit.mjs
node docs/admin-regression-v49-2026-10-25/manager-save-semantics-audit.mjs
```

第一份脚本从旧轮次审查脚本复制到本轮目录后重新执行，本记录依据本次输出，不沿用旧结果。目标origin在脚本中固定，不能通过参数改为公网。

## 五情境 HTTP 结果

5/5通过；每项修改6个标量字段与4个文本字段的四语内容，共22条字段路径；5/5恢复到启动检查时已断言的原始基线。

| 情境 | 修改字段路径 | 本地版本开始→恢复后 | 无效请求拒绝 | 内容恢复 |
| --- | ---: | --- | ---: | --- |
| DEMO-S07 | 22 | 4 → 6 | 2 | 已恢复 |
| DEMO-S08 | 22 | 0 → 2 | 2 | 已恢复 |
| DEMO-S09 | 22 | 0 → 2 | 2 | 已恢复 |
| DEMO-S19 | 22 | 0 → 2 | 2 | 已恢复 |
| DEMO-S20 | 22 | 0 → 2 | 2 | 已恢复 |

实际验证：

- 写入响应values与修改载荷一致、版本增加1、审计changedFields完整；公众/api/scenarios返回五个固定编号，当前日期、状态和四语内容同步。
- summary与description、roadAccess与vehicleAccess一致，四语dailyWindow及sourceWindow按保存时段生成；公众记录不暴露所检查的actor、history、actionId、action_hash、actor_email字段。
- 标题、站点、几何、路网及其他trustedScenarioFields与原始保存证据一致；恢复前后geometry和roadNetwork哈希相同。每情境具体哈希见scenario-http-results.json。
- 每情境分别提交无效日期2030-02-30和额外geometry注入，合计10/10收到400 validation。每次拒绝后管理员完整详情（含版本、历史）和公众记录均与成功写入时一致，没有无效写入副作用。
- 测试最后将每情境可编辑内容恢复原始值并再次核对公众元数据与几何。恢复通过新的审计操作完成，本地版本和审计历史因此增长，不声称数据库字节恢复或审计被删除。
- 公告与商家公众API响应在本轮修改前后深比较一致。脚本没有向公告、商家、账户或反馈API写入；此断言覆盖可见公众内容，不冒充这些数据库所有表的逐字节审计。

## 保存区与表单语义结果

使用实际三个manager的render函数和实际四语词典，将明确的视图状态交给控制器生成HTML片段，再检查标签闭合、ID唯一和表单祖先关系。记录基础数据只从同一本地fixture读取；没有提交编辑请求。

480/480渲染状态组合通过：4种界面语言×4种内容语言×（公告12种状态＋商家12种状态＋情境6种状态）。这480个组合是HTML结构检查，不能称为480次浏览器或设备验证。

- 三模块共有状态：未修改、已修改、已保存、版本冲突、结果未知、保存中。
- 公告／商家额外状态：新建、删除确认、已删除、删除后成功提示、已删除记录的未知恢复结果、恢复确认。
- 每个视图只有一个编辑表单和一个operation-status区。可编辑记录的结果提示、唯一草稿标记、保存按钮同在notice-save-panel；已删除记录无保存按钮／草稿标记，唯一状态区留在只读表单之前。
- 成功信息保持role=status；未知结果的唯一retry-operation按钮位于状态区且type=button；版本冲突、未知结果、保存中禁用普通保存。
- 表单内只有保存按钮为submit，语言、重载及重试按钮均显式type=button，不因移动结果区产生隐式提交。删除／恢复确认按钮仍在编辑表单外。
- 内容字段lang跟随内容语言，独立于界面语言。生成HTML不改写draft或pending；没有残留占位图标节点。

结果明细：manager-save-semantics-results.json；执行输出：manager-save-semantics-run.log。

## 边界与未验证

本轮没有真实浏览器布局／滚动／焦点／软键盘／吸附保存区尺寸测量，没有真实设备、Chrome／Edge／Firefox检查，没有Supabase真实登录、SMTP、Google OAuth或公网部署验证。语义脚本不触发真实输入、点击、HTTP超时、并发或身份变更；这些行为应由独立控制器回归及实际端到端检查验证。未发现需要修改应用的结构问题，未改动线上数据。
