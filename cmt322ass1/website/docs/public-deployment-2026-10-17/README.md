# 公网发布记录

日期：2026-10-17。

## 已发布版本

后续更新：版本 2 将四语切换移到导航上方，版本 3 更新原创交通风格 SVG 字标和首页品牌字体。版本 3 已成功发布，当前源码 `0d679dd79db69e4c4504f398f321c52487e40de5`，部署 `appgdep_6ad3166878748191a3024f51865dfa9d`。详细变更及验证见 [品牌记录](../brand-2026-10-17/README.md)。以下版本 1 信息保留为首次发布历史。

- URL：https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site
- 托管：Sites 静态站点，访问权限 `public`。
- Site ID：`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf`。
- 保存版本：1。
- Version ID：`appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_3ce02801733c8191a8236352482eb34e`。
- Deployment ID：`appgdep_6ad2fc5473608191b866c5c0c22c778d`。
- 发布结果：原生发布工具返回 `succeeded`。
- 发布源码 commit：`dbca45a772a8942250b83a16dd9c6d047e443d9f`，属于独立的 Sites 源码仓库；未向原 GitHub 作业仓库推送。

## 文件及后续更新

开发源码保留在 `E:/web/CMT322_AS/cmt322ass1/website`。独立发布目录为 `E:/web/sites/mutialine-hub`；其 `.openai/hosting.json` 声明上述 Site ID 和 `dist` 静态目录。发布包为 `E:/web/sites/mutialine-hub-deployment.tar.gz`。

后续更新沿用当前 Site，不再次创建：

1. 将六个 HTML 入口及 `assets` 中的运行文件同步到发布目录的 `dist`。不复制项目文档、测试、截图或浏览器反馈记录；保留 `.openai/hosting.json`。
2. 向 Sites 获取该项目的新短期写凭据，通过官方 `site-workflow.mjs` 的隐藏 stdin 传入，完成源码同步与打包。凭据不得保存在文件或命令行参数中。
3. 将 helper 返回的同一 `project_id`、`commit_sha` 和 `archive` 交给保存版本工具，再部署该版本。保留已有 public 权限。
4. 以成功发布结果和实际访问检查确认更新，保存返回的版本及部署 ID。

本机初次打包时，默认 `bash.exe` 指向缺少 Bash 的 WSL 环境。已使用现有 Git 随附的 GNU Bash，在 `E:/web/sites/.tools/bash.exe` 创建工作区内副本；执行 helper 时，仅为该进程把此目录和 Git 的 `usr/bin` 放到 PATH 前方。没有修改系统 PATH 或安装 WSL。官方 helper 已随后成功完成源码推送和归档。

## 本轮实际检查

- 六页及 CSS/JS/图片/字体已打包。修改了四语 `fb.error.randomFailure`，使提示同时适用于 HTTPS 和本机预览。
- 未发现运行资源使用本机请求地址或需要远程业务后端；示例邮箱为空，未发现明显硬编码凭据或真实个人联系方式。
- 不携带 Cookie 或授权头的 HTTP 请求可取得六页，每页均返回 200，正文标识对应页面。JS、CSS、PNG 和 TTF 请求也返回 200；具体响应记录见 `anonymous-http-checks.json`。
- 平台将部分 `.html` 请求规范化为无扩展名路径，六页实际内容仍正确。
- 内置浏览器已打开公开首页，导航、图片、标题与轮播正常显示，未见 warning/error；截图为 `home-public.png`。
- 本地 Docker 同步重建后保持 healthy。

未执行线上完整业务回归、跨设备同步或真实数据提交。反馈仍使用各访问者自己的 localStorage；换成公开域名后不会自动读取 localhost 的反馈记录。本次没有新增服务器数据库或共享后台。
