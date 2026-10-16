# CMT322_AS — MutiaLine Hub

CMT322 Web Engineering and Technologies 小组作业 Part A：槟城轻轨施工期间的社区信息与反馈门户。当前网站版本为 **2026-10-16 全站改版**，使用 HTML、CSS 与原生 JavaScript，支持英语、马来语、简体中文和繁体中文。

## 运行网站

安装 Node.js 后，在终端执行（开发验证版本为 Node.js 24.14.1）：

```powershell
git clone https://github.com/JavierVII/CMT322_AS.git
cd CMT322_AS/cmt322ass1/website
node server.mjs
```

浏览器打开 **http://localhost:3220/**。网站运行不需要安装第三方包；保持终端运行，按 `Ctrl+C` 停止。请通过此地址访问，不要直接双击 HTML。

## 本版内容

- 六个页面：首页、公告、施工影响地图、商家目录、提交反馈、反馈跟踪。
- 五项功能：公告筛选与详情、五区域与三图层地图、商家查询与地图关联、本地反馈提交、编号查询与四阶段时间线。
- 四语切换、桌面与移动布局、键盘操作、输入校验与本地存储异常提示。
- PRD、维护文档、测试脚本，以及改版前后审查记录和截图。历史审计保留用于追溯，当前结论以最新验收记录为准。

所有施工安排、路线、商家和处理记录均为课程虚构示例。新反馈仅保存在当前浏览器，不会发送到真实机构，也不跨设备同步。

## 文档与验证

- [网站说明、演示路线与测试用法](cmt322ass1/website/README.md)
- [PRD V1.1](cmt322ass1/PRD-MutiaLine-Hub-V1.1.md)
- [最新验收记录](cmt322ass1/website/docs/redesign-2026-10-16/ACCEPTANCE.md)
- [本轮 UI 规格更新](cmt322ass1/website/docs/redesign-2026-10-16/PRD-UI-ADDENDUM.md)
- [AI 使用与来源说明](cmt322ass1/website/docs/AI-AND-SOURCES.md)

在 `cmt322ass1/website` 目录执行 `npm test` 可运行单元测试。已保存的验收证据包括 29 条单元测试、Chrome / Edge 功能回归及 228 个界面状态检查；浏览器复跑需要额外配置 Playwright 和本机浏览器，见网站说明。

原作业要求与评分标准保留在 `cmt322ass1/`。正式报告、模型图及学生本人演示视频仍由小组完成；网站验收结果不代表课程最终成绩。

## 首页预览

![MutiaLine Hub 首页](cmt322ass1/website/docs/redesign-2026-10-16/preview-home.png)
