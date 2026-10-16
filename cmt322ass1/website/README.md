# MutiaLine Hub

CMT322 Web Engineering and Technologies 小组作业 Part A：槟城轻轨施工期间的社区信息与反馈门户。开发基准为 [PRD V1.1](../PRD-MutiaLine-Hub-V1.1.md)。网站采用 HTML、CSS 和原生 JavaScript，提供六页、五项功能及英语、马来语、简体中文、繁体中文四语。

所有施工安排、路线、商家和反馈处理记录均为课程虚构示例。新反馈只保存在当前浏览器，不会发送给真实机构；本阶段没有跨设备同步、自动处理、邮件通知或管理后台。

## 本地运行

需要 Node.js；当前开发环境使用 Node.js v24.14.1。网站运行没有第三方包依赖，无须执行 `npm install`。

在终端中进入本 README 所在的 `website` 目录后启动：

```powershell
node server.mjs
```

也可执行 `npm start`。保持终端运行，在浏览器打开 **[http://localhost:3220/](http://localhost:3220/)**；按 `Ctrl+C` 停止。若提示端口被占用，先检查此地址是否已有本站服务，避免重复启动。

演示始终使用这个地址及端口。`localhost` 与 `127.0.0.1` 属于不同站点来源，更换主机名、协议或端口会使已有浏览器记录看起来不可用。不要直接双击 HTML，以免 `file://` 下的模块加载和存储行为不一致。

## 页面与演示路线

| 页面 | 文件 | 可操作内容 |
| --- | --- | --- |
| 首页 | `index.html` | 最新三条公告、五项功能入口、提交与跟踪入口 |
| 公告 | `announcements.html` | 三类筛选、六条公告、四语详情弹窗和深链接 |
| 施工影响地图 | `map.html` | 五个区域、围挡/车辆绕行/行人通道三图层、键盘及文字选区、关联商家入口 |
| 商家目录 | `directory.html` | 八家商家、三类筛选、经营状态、详情及地图跳转 |
| 提交反馈 | `feedback.html` | 字段校验、同意说明、本地保存、成功后自动查询 |
| 反馈跟踪 | `track.html` | 编号查询、四个样例、当前状态及时间线 |

建议演示：从首页打开公告详情并切换语言 → 进入地图切换区域和图层 → 从商家详情跳到关联区域 → 提交一条演示反馈 → 在跟踪页核对原文、刷新、复制编号再次查询 → 对比四个样例的处理阶段。

| 固定样例编号 | 当前状态 |
| --- | --- |
| `FB-20261012-A1B2C3D4` | Submitted |
| `FB-20261012-B2C3D4E5` | In Review |
| `FB-20261012-C3D4E5F6` | In Progress |
| `FB-20261012-D4E5F6A7` | Resolved |

样例入口就在跟踪页。新反馈采用 `FB-YYYYMMDD-XXXXXXXX` 编号，只创建一条 Submitted 历史，不随时间自动推进。显示时间统一使用 `Asia/Kuala_Lumpur`。

## 浏览器数据与离线范围

语言设置存于 `mutialine.locale.v1`，新反馈分别存于 `mutialine.feedback.v1.<ID>`。同一浏览器、同一来源下可跨页、刷新和正常重开查询；清除站点数据、结束私密浏览或浏览器策略可能使记录不可用。Chrome 和 Edge 的数据互不共享。

可选邮箱仅保存在这条本地记录中，查询结果不展示邮箱，也不发送邮件。请使用虚构演示内容，不填写真实敏感资料。用户输入保留原文；四语切换只翻译已定义的界面及样例内容。

所有运行资源均在本目录，包括 CSS、JavaScript、SVG 图形和系统字体选择；没有外部图片、CDN、在线地图或翻译 API。断开外网后，只要本地静态服务仍运行，主要功能可用。本项目未实现 Service Worker，关闭本地服务后的离线启动不属于已实现能力。

## 文件结构与维护分工

```text
website/
  *.html                   六个页面入口
  assets/css/              公共样式与信息页样式
  assets/js/common.js      导航、语言控件及共用详情弹窗
  assets/js/i18n.js         四语与日期显示
  assets/js/*-strings.js    四语固定界面文字
  assets/js/data.js         区域、公告、商家与四条反馈样例
  assets/js/feedback-store.js  校验、编号及本地记录契约
  assets/js/               各页面交互模块
  server.mjs               固定 localhost:3220 静态服务
  tests/                   单元测试与开发期浏览器检查
  docs/                    维护、来源、验收及检查输出
```

四人建议分工：成员 1 维护公共模块、共享数据契约、样式及集成；成员 2 维护首页和公告；成员 3 维护地图和商家；成员 4 维护反馈提交、存储和跟踪。正式提交前补入真实组员资料，共享文件由当次明确的维护人合并。

修改数据、四语、SVG 路线及图片接入时，遵循 [组件与数据维护说明](docs/DATA-MAINTENANCE.md)。后续图片放在 `assets/images/`，先有真实文件和来源记录，再增加页面引用。当前 SVG 是功能及装饰代码，不依赖待提供图片。

## 验证与验收记录

2026-10-16 已按批准的政府公共服务门户方向完成六页改版，并关闭上一轮发现的邮箱与 UI 缺陷。见 [最新逐项验收与证据](docs/redesign-2026-10-16/ACCEPTANCE.md)、[视觉改版规格](docs/redesign-2026-10-16/DESIGN.md) 和 [PRD 展示规则更新](docs/redesign-2026-10-16/PRD-UI-ADDENDUM.md)。


在本目录运行单元测试：

```powershell
npm test
```

开发期间已实际运行并通过 29/29 条 Node 单元测试，覆盖反馈存储、校验、数据关联、四语字段、地图入口、影响日期和对比度。最终浏览器版本、验收覆盖和未验证项以 [验收记录](docs/ACCEPTANCE.md) 为准；该记录与浏览器结果文件共同提供证据，不能只凭截图认定所有功能通过。

浏览器检查属于开发工具，网站运行不需要 Playwright。`tests/browser-check.mjs` 当前默认使用此开发环境的已安装 Playwright 及 Windows Chrome/Edge；其他电脑应设置实际路径：

```powershell
$env:PLAYWRIGHT_MODULE = 'C:\your-tools\node_modules\playwright'
$env:BROWSER_EXECUTABLE = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
node tests/browser-check.mjs
```

检查 Edge 时将 `BROWSER_EXECUTABLE` 改为实际 Edge 路径，再执行 `node tests/browser-check.mjs --edge`。也可清除该覆盖，让脚本使用默认 Edge 路径。检查前需运行本站服务，脚本固定访问 `http://localhost:3220/`。输出写入 `docs/browser-chrome-results.json`、`docs/browser-edge-results.json`，并生成布局指标和代表性截图；信息页面专项检查为 `node tests/information-browser.mjs`，加 `--edge` 检查 Edge，该专项脚本另使用 `MUTIALINE_PLAYWRIGHT`、`MUTIALINE_CHROME` 覆盖本机路径。

浏览器脚本会在测试上下文内拒绝所有非本站来源的请求，以验证外网资源独立性；它不会修改电脑网络设置。开发截图用于检查界面，正式报告截图和演示视频仍由组员完成。

## 提交前的组员任务

- 核对四语语义，尤其是马来语表达，并按实际演示环境复查关键操作。
- 填写真实四人分工、准备正式报告截图和模型图；报告遵守校方最多十页要求。
- 由学生本人录制原声演示，视频遵守校方最多十五分钟要求。
- 如实记录工具用途；参见 [AI 使用与来源说明](docs/AI-AND-SOURCES.md)。
