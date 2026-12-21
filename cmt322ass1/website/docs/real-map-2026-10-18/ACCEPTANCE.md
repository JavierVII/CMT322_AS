# 本轮实际验证：2026-10-18

## 自动检查

运行：`node --test tests/data.test.mjs tests/store.test.mjs tests/route.test.mjs tests/route-geographic.test.mjs`，**42/42 通过**。

- 原共享数据、反馈保存/检索/失败分类：29 项。
- 新站点清单、20+2、S19 分支拓扑、21 个参考点与 S17 空缺、来源精度、EIA 度分秒换算、GeoJSON 对应关系、四语键：8 项。
- 模拟地图库的异步回归：加载期间选站、20 秒超时后重复错误、迟到成功、两个销毁时机：5 项。这些是离线 mock，不能称为实际断网或 GPU 故障验收。

`map-impact.js`、`route-page.js`、`route-geographic.js`、`home.js`、`project-home.js` 的 Node 语法检查通过。改动文件空白检查无错误，仅既有 LF/CRLF 提示。

## 浏览器实际范围

使用 Codex 内置浏览器，未声称覆盖 Chrome/Edge/Firefox 三浏览器或实体手机。

- 首页与线路示意页各检查 375、768、1280px × 四语言，共 **24 个宽度/语言状态**：无页面横向溢出；首页工程介绍正文始终可见、完整线路入口及五区入口均存在。
- 示意站点鼠标选择、方向键 S03→S04、下拉、语言切换：所选站保持；四语言渲染期间仍为 S04。
- 周边地点关闭→切换语言→重新勾选后，标记组恢复显示。
- 五区施工演示：选择 Z03、关闭车辆绕行、切换语言后 Z03 与图层开关保持，局部 SVG 图层为 hidden，五区按钮完整。
- 街道底图实际加载至 ready；卫星影像与地形实际加载至 ready。卫星视图的完整线路复位与 S19 联动可用；S17 显示未取得可靠坐标的说明，无编造地理定位。
- 本轮观察的地理视图控制台没有 error/warn。未做网络断开、WebGL 禁用、极慢网络、全部站点/全部设备的完整穷举，也未重跑本轮未修改的所有表单浏览器流程。
- 修复后一次确认检查：POI 恢复、手机线路排版、S17 未定位说明、卫星 ready、来源署名。没有无限循环微调。

截图在 `screenshots/`：`line-desktop.png`、`line-mobile.png`、`satellite-desktop.png`；截图只说明捕获时的页面，不作为现实工程精度证明。页面内保留底图/卫星/地形署名；分享卫星截图时需一并保留对应署名。

## 运行与部署

- Docker Desktop 启动后，`docker compose up -d --build --wait --wait-timeout 45` 成功，`mutialine-hub-web-1` Healthy，本地继续使用 http://localhost:3220/。
- 现有 Sites 项目 `appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf` 保持 public。
- 本轮发布 **版本 5**；Sites 专用源码提交 `ee1a8e8606ae48319d1500cd86c74388de1f2aaa`。
- 部署 `appgdep_6ad3ddd0ccd08191b0f8e10c2d8795e7` 返回 succeeded。公网：https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/ 。
- 只同步六页与运行资源；研究 PDF/GIS 原件、Word、PRD、测试、截图及本报告没有发布到静态站点。未提交或推送 JavierVII/CMT322_AS 原 GitHub 仓库。

## 仍然明确的限制

全线示意是完整 22 站；地理视图只有 21 个参考位置。旧 PEGIS、datum 未注明的 EIA 点和连站折线都不是现行工程测量线位。卫星采用 2024 合成影像与真实高程，不是实时卫星图或真实建筑模型。五施工区仍为虚构课程示例。以上限制在界面、数据与研究记录中分别保存。

本轮 AI 用于读取要求、官方资料检索与整理、网页代码和测试编写、浏览器检查及部署；未制作学生本人 presentation 或录制演示。

补充公网核对：发布后的 /map?view=satellite 在内置浏览器实际加载至 ready，控制台无 error/warn；保留地图内 EOX / Mapzen / USGS / NOAA 署名，截图 public-satellite.png。该核对仅证明本次实际加载，不承诺第三方瓦片永远可用。
