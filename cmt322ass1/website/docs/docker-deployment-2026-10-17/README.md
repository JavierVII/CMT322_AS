# Docker 部署与首屏调整

日期：2026-10-17。

## 部署

- 在现有本机 Docker Desktop 的 Linux engine 中构建 `mutialine-hub:local`。
- Nginx 基础镜像固定为 `nginx:stable-alpine@sha256:970364228b1e4f932abc22d321932816782cca8a20b85a77552a7cfe9acfb3b5`。
- 运行容器 `mutialine-hub-web-1`，本机 `127.0.0.1:3220` 映射容器 `8080`；用户继续使用 `http://localhost:3220/`。
- 原 Node 预览进程在暂存容器验证通过后停止，未变更浏览器存储。临时 3221 端口容器仅用于切换前检查。
- 镜像只包含六个 HTML 入口及本地运行资源，使用非 root Nginx、只读根文件系统和 `/tmp` 临时存储。
- 启动及更新：在网站目录运行 `docker compose up -d --build --wait`。停止：`docker compose down`。
- 这是本机部署；没有发布云服务器、配置公网域名或 HTTPS。

## 首页布局

- 轮播控件移入标题区域的正常文档流，位于两个文字动画 mask 外，避免裁切焦点或按钮。
- 保持原异形图片及比例，调整文字位置、组内间距和下一段的距离。
- 四语、轮播逻辑、下方地图入口及其他五页功能保持原实现。

## 本轮实际验证

- Docker Compose 构建、容器健康检查及 `nginx -t`。
- HTTP 检查六页、JS/CSS、PNG/JPEG、TTF、健康端点；不存在路径及未打包的文档/开发服务器应返回 404。具体结果见 `http-checks.json`。
- 内置浏览器首页 1280px 和 375px 四语检查；768px、1024px 马来语布局与轮播选中状态检查，无横向溢出，手机控件均为 44×44px。
- 其余五页在 Docker 地址打开，标题及主内容均正常渲染；本轮浏览器日志未见 warning/error。
- 首页 JS 语法、CSS 结构、设计 JSON 解析及 layout detector 检查通过。浏览器具体数据见 `browser-checks.json`，截图见 `home-desktop.png`、`home-mobile.png`。

本轮没有重新提交反馈、运行完整业务回归或多个独立浏览器引擎验收；未修改反馈存储逻辑，也未清理既有浏览器数据。
