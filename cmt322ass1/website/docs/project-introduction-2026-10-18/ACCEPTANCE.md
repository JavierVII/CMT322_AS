# 工程介绍子页：本轮验收

日期：2026-10-18。仅覆盖本轮首页工程入口与新增介绍子页；不是六页全功能、三浏览器或实体手机完整验收。

## 实际执行

- `node --check`：home.js、project.js、project-content.js、project-home.js、common-strings.js 通过。
- `node --test tests/data.test.mjs tests/store.test.mjs tests/navigation-context.test.mjs`：43/43 通过。
- Docker Desktop 初次未运行；启动后 `docker compose up -d --build --wait --wait-timeout 45` 成功，容器 Healthy。Dockerfile 已包括 project.html，七份 HTML 均以 HTTP 200 返回并与源码字节一致。
- 内置浏览器：Home 与 Project 两页，各四语、375/768/1280 三种宽度，共 24 组布局状态。无横向溢出；工程页面图片均加载；首页工程区只有一个站内链接和一段正文。原始结果见 layout-checks.json。
- 工程页实际目视检查：1280px 简体中文桌面页与 375px 马来语手机页；手机整页截图见 project-mobile-ms.png。未将 DOM 尺寸检查冒充每组截图的人工审美审查。
- 默认资料模式：首页“了解工程”打开 project.html，保持简体中文和 source=demo；返回首页、进入地图及公告成功。地图打开全线示意视图。
- 官方资料模式：从首页进入工程页，再访问地图、公告、返回首页，均保持 source=official 与简体中文。未把官方交通通告描述成已有通行几何或全部按站关联。
- 页脚工程来源默认折叠；键盘 Enter 可展开；键盘切换英语后仍保持展开，焦点留在语言按钮。一次从页脚直接定位点击顶部语言按钮未切换成功；检查状态后改以键盘激活并验证，未把该次鼠标尝试记作成功。
- 新页继承六个主导航项目，没有增加第六项业务功能。测量结果 navCount=8 包含移动菜单内品牌链接及反馈快捷入口，不代表新增八个主导航项。
- 两份最新 PRD 字节一致，SHA-256：aa5edd65ddae13f6c01f94372196dee1711b342deff72f9bf8edde07a174e654。

## 独立检查与修复

- 将工程页社区说明改成适用于两种资料模式的中性文案，不承诺官方模式已有施工几何或所有资料有站点关联。
- 焦点恢复保存正文实际活动元素 ID，而不是父级 main 的 ID。
- 首页移除第二个建设进度链接、当前施工进度段落和外部来源标签；可靠来源收纳于工程子页的折叠页脚。

## 边界

- 马来语未进行母语人工审校；四语结构与界面切换通过不等于翻译认证。
- 本轮没有修改地图坐标、路线几何、反馈保存规则，也没有重新运行所有地图与反馈浏览器异常流程。
- 公网结果另见 DEPLOYMENT.md；本记录不代替部署成功状态。
