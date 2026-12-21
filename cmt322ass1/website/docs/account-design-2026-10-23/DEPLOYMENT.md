# 账户系统版本 31 发布与线上验收

记录日期：2026-10-23。公开站点：[MutiaLine Hub](https://mutialine-hub.hanbowen9698397.chatgpt.site)。本次发布已确认成功，以下将部署元数据、本地检查和真实公网检查分别记录。

## 已确认的部署标识

| 字段 | 值 |
| --- | --- |
| Site project | `appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf` |
| Public version | 31 |
| Source commit | `176d8c88f14e433df759fb630367a4d8844d5671` |
| Saved version | `appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_8d30b920e0f88191a51b9fd221736a36` |
| Deployment | `appgdep_6adb327c8f108191b773c9271c8bcdb2` |
| Environment revision | 4 |
| Published at (UTC) | `2026-10-23T10:10:33.580855Z` |
| Result / audience | succeeded / public |

Sites 工作流已正常提交和推送部署源。原 `CMT322_AS` GitHub 仓库没有 commit/push；不要把 Sites 的部署提交描述成已更新原 GitHub 仓库。

## 包记录与独立核对

本地包装文件：`E:/web/sites/mutialine-hub-account-v31.tar.gz`。核对只读取文件并在内存解压计算摘要，没有改包或重新发送。

| 记录对象 | 字节数 | SHA-256 |
| --- | ---: | --- |
| Sites 发布工具 archive_storage（format: tar，file_count: 183） | 23,869,440 | `a346568c19862be479e5a7b4bc6ba2dff31df8dffcbb9857c39ed3733c79569c` |
| 本地 gzip 文件 | 20,469,616 | `cbbc6dec42641a93fecc674cf1959d0dbc49e84cf46d1c9410cb7e21753a6f30` |
| 本地 gzip 解压所得 tar | 23,875,072 | `e361fc138c5e4b59cff8227237d04d5139dd579794938b1cf459591422273e0d` |

本地 tar 头核对为 183 个普通文件。以上摘要不相等、不可直接互换；差异原因未在本轮证实，不推定发生覆盖或平台重打包。发布 commit、deployment 成功及实际线上验证是独立成立的证据。

## 发布前检查

原网站目录全套 `node --test tests/*.test.mjs` 实际为 **173/173 通过、0 跳过**；使用显式 `MUTIALINE_AUTH_SDK_MODULE` 加载官方 SDK，含 2 项模拟 HTTP 检查与 10 项前端 DOM 状态回归。分组数量已包含在全套中，不重复累计。该结果不等于真实提供方、全浏览器或公网测试。

sync-portal 完成。Sites build helper 第一次因 PATH 缺 npm 失败，补入本地 runtime PATH 后重跑 Vinext 五阶段成功、exit 0。之后按上述 commit/version 发布，未以构建成功替代部署确认。真实本地 Google、邮箱恢复/密码登录、普通注册及双用户反馈隔离的范围见 [SETUP-STATUS.md](SETUP-STATUS.md)。

## 实际公网身份与界面检查

- 所有者实际通过 Google 登录，保存公网 D1 首次个人资料后可进入管理员工作台。退出清除私人 UI，管理页回到登录门槛，再次 Google 登录成功。
- [public-account-layouts.json](public-account-layouts.json) 的 12 个状态覆盖 375/768/1280px × en/ms/zh-Hans/zh-Hant，全部资料可见、草稿保留、source=official、无横向溢出。
- 最终线上资料页截图为 [public-account-profile-v31.png](public-account-profile-v31.png)。早期 `public-login-v31.png` 有浏览器自动填入测试编号，不作为空表单的最终截图。
- 公网 Google 仅用所有者账户实测；没有验证另一独立 Google 账户在当前 Google Cloud 受众/发布状态下是否可用。

## 实际公网反馈闭环与 HTTP 检查

[public-v31-smoke.json](public-v31-smoke.json) 最终为 `phase: complete`，`completedAt: 2026-10-23T10:19:02.280Z`，**56/56 通过、0 失败**。这些为匿名 HTTP 检查，与上述真实 Google/管理员浏览器操作分别记录。

检查覆盖公开页面 HTTP 可达和 no-store、API no-store/no-referrer、账户/管理匿名拒绝、伪造旧平台身份头拒绝、跨源提交拒绝，以及反馈创建、幂等、载荷冲突和凭密钥查询。页面 HTTP 200 不能推定该页所有交互已重新验收。

唯一新建并保留的线上 QA 反馈为 `FB-20261023-3DC00F7D`，初态 Submitted、version 1、history 1。真实管理员实际更新为 In Review 后，公众查询确认 version 2、history 2，公开回复原文为：

> Deployment QA v31: admin review confirmed. This is a test record, not a real report.

原查询密钥仍能查询，错误密钥不能读取；重复创建不重复记事，变更载荷复用请求身份被拒绝。公开结果不包含内部备注、assignment、actor 字段或内部 QA 标记。测试进程正常退出；查询密钥只保留在进程内存，从未写盘或输出。记录明确为发布检查，不是真实施工报告。

另行独立 HTTP 比对了线上 `/assets/js/auth.js`、`/assets/js/account.js`、`/assets/js/account-strings.js`：全部返回 200，逐文件 SHA-256 与原网站对应源码相同，**3/3**。此比对独立于 56 项；未宣称比对所有站点资源。

## 未覆盖的实际范围

- 公网邮箱注册、密码登录与恢复未另行重复，真实流程本轮在本地执行。
- 第二个独立 Google 账户的公网受众权限，以及普通用户间的线上隔离/认领未另行重复。
- 认证令牌自然到期刷新、密码重设后全部旧 Cookie 的实际撤销、真实提供方 OTP 跨用途拒绝。
- 本轮 Chrome/Edge/Firefox 三个实际浏览器、实体手机、全部邮件客户端及四语母语审核；邮件实际核对为英语恢复与简体注册。

版本 31 的发布和本文限定检查已经完成。未覆盖项目不能由本地 173 项、线上 56 项或视口截图替代，不宣称所有外部用户、设备或完整边界均已验收。
