# 工程介绍页扩充：本轮验收

核查日期：2026-10-18。范围是现有工程介绍子页，不新增主导航或业务功能。六个主页面、五项功能、本地反馈契约未更改。

## 本轮实际执行

- `node --check` 检查 project.js、project-explore.js、project-content.js、project-explore-content.js，均通过。
- `node --test tests/data.test.mjs tests/store.test.mjs tests/navigation-context.test.mjs`：43/43 通过。
- Docker 重新构建，`docker compose ps` 显示 healthy。
- 内置浏览器检查工程页 375、768、1280 px × en、ms、zh-Hans、zh-Hant，共 12 个实际视口状态。没有横向溢出，站点选项共 22 项；切换语言保留 S13 选择及展开状态，来源说明默认收起。原始结果见 layout-checks.json。最初隐藏标签页未能应用尺寸的尝试不计入这 12 项。
- 五个地点逐一展开：同一时间只有所选面板展开，对应站点同步选择；五张图片实际加载成功，地图链接带正确 source、station、view。见 place-checks.json。
- 实际点击 S13 图文入口进入 demo 地图、S31 图文入口进入 official 地图；两者保留资料模式、站点和简中语言。返回后关闭 S31 面板并切换马来语，保持 S31 选站及全部关闭状态。
- S16 的无附近地点说明正常；SVG 站点可由 Enter 选择 S19。重播时读取到线路 3.2 秒、一次播放及变化中的 stroke-dashoffset。
- 新页浏览器 error 日志为空。最终桌面及手机截图位于 `.impeccable/review/desktop.png`、`mobile.png`。

## 独立视觉复核

初次复核仅发现桌面 S03 三行站名与圆环靠得太近。已用工程页专属 CSS 将名称上移 18 px，不改变共享线路图。重建后的 1280 px 浏览器实测文字下缘与圆环上缘间距约 10.60 px；桌面与手机截图重新生成。独立复核结论为 ship，确认该唯一实质问题解决；其复核方式为源码与截图，没有再次操作浏览器。

## 证据边界

- 本轮不是六页完整回归，也不是 Chrome、Edge、Firefox 或实体手机验收。
- reduced-motion、离屏/隐藏页暂停由源码核对；没有执行操作系统减弱动态效果测试。离屏运行状态的即时查询不足以证明暂停，故不将其列为运行验收通过。
- 四语内容及布局已核对，不等于马来语母语审校。
- 地理坐标、S17 空值、规划走向没有修改；照片介绍既有地点，不声称照片就是已建成的轻轨站或当前实时工程状态。详细来源见 REFERENCE-AND-IMAGES.md。
- 两份 V1.3 PRD 同步，SHA256 为 F7EFA24FD0FD900375516BF0CF115E65CB34EC56DA57EFF6C1082D848740E1D5；DESIGN.md 和 design.json 同步。没有制作报告或演示材料。
