# 本轮实际验证：S17 与跨海参考走向

日期：2026-10-18（Asia/Shanghai）。不将历史验收作为本轮结果。

## 自动检查

- `node --test tests/data.test.mjs tests/store.test.mjs tests/route.test.mjs tests/route-geographic.test.mjs tests/alignment.test.mjs`：44/44 通过。
- 后续只补充四语版本限制文字，再运行 `node --test tests/route.test.mjs`：8/8 通过。
- `node --check` 检查 `route-page.js`、`route-geographic.js` 通过。
- 数据检查涵盖 S17 保持空值、旧站位保持原值、跨海几何与审查后的38点数据一致、没有吸附车站、来源页码和修订日期、校准训练/检查刻度分离。自动检查本身不证明真实规划线位精度。
- 独立证据复核见 `INDEPENDENT-VALIDATION.md`；校准内部一致性和表点至线距离均不宣传为测量精度。
- 扩大到整个历史 tests 目录的 `git diff --check` 报告旧 `browser-check.mjs`、`information-browser.mjs` 的行尾空白；这些不是本轮修改，未改动或宣称全仓库空白检查通过。

## Docker 与浏览器

- Docker 两次按修改构建成功，`mutialine-hub-web-1` 健康；`http://localhost:3220/` 可访问。
- 本地 HTTP 比较五个修改后的运行文件与源码一致；补充最终四语说明后再次构建。
- Codex 内置浏览器，本地595px宽度：卫星地图 ready；选择 S30 显示新弯道，选择 S17 显示未定位说明；四语切换保留 S17 和卫星视图且无水平溢出。街道视图 ready，来源折叠区可读。
- 公网：375px、768px、1280px × 四语，共12个状态。新图例、图件日期均存在，无水平溢出，切换保留所选车站。DOM记录见 `browser-checks.json`。这12项是布局和状态检查，不声称每次重绘均逐一等待全部在线瓦片完成。
- 公网卫星 ready 后实际截图核对了跨海线、大陆转弯和终端轨道；街道视图 ready，S17仍无伪造定位。
- 在线瓦片曾出现一次 partial 提示，点击页面的重新加载后恢复 ready；保持原有错误提示和本地示意图回退，未隐藏错误。在线影像仍依赖外部服务。
- 公网施工影响演示选择 Z03，关闭行人图层，切换英语后 Z03 和关闭状态保留；未重做其余五页完整业务端到端验收。没有声称 Chrome、Edge、Firefox 或实体手机全部通过。
- 视口临时覆盖已重置，本地与公网预览保留。证据：`screenshots/public-satellite-alignment.png`，保留完整影像署名。

## 公网发布

- 网站保持原有 public 范围，六页与70个运行资产；未上传 docs 中的 PDF 或校方文件。
- Sites 版本：6。
- 源码提交：4e8dd7237b0632ee2bef9124f0189e5e8dfc2375（Sites 发布仓库，不是原 GitHub 仓库）。
- 版本 ID：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_977200556d14819197ba806916ee78ae。
- 部署 ID：appgdep_6ad3e24caf688191a3900281e0a6375f。
- 原生部署结果：succeeded。
- 地址：https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/map?view=satellite
- 原 `CMT322_AS` GitHub 仓库未提交或推送。
