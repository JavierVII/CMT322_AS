# 公告海报轮播检查

日期：2026-10-24（Asia/Shanghai）

## 本轮变化

- 三条公告转为四语、桌面/手机各自排版的SVG图片，共24张；下方原公告列表移除。保留全部公告入口。
- 点击海报进入匹配的DA01/DA02/DA03详情，沿用source=demo与S07/S08/S09关联。
- 当前片链接可操作，其他片inert/aria-hidden；手动选择暂停，9秒自动播放，hover/键盘焦点暂停。修复hover导致品牌标题入场被暂停在不可见位置的问题。
- 手机放大站名、日期、时段，既有OSM道路几何仅作为静态插图；无新坐标和现场照片。

## 实际完成的验证

- node --check：home.js、home-motion.js、海报生成脚本通过。
- node --test tests/navigation-context.test.mjs tests/demo-impact.test.mjs：10项通过。
- 独立子代理在内存DOM/虚拟时钟执行当前轮播：自动换片、手动暂停、焦点/hover暂停与恢复、四语重挂载、reduced-motion及活动链接状态通过；没有把该检查称为真实浏览器验收。
- 24张SVG的XML解析通过；代表语言/尺寸栅格渲染检查通过。
- 内置浏览器：375/768/1280 × 四语12组合，无横向溢出，三张图片加载、适当手机版源、当前DA02/暂停状态保留、仅1个非inert幻灯片、旧列表0节点。见browser-checks.json。
- 实际键盘进入三张海报，三个公告弹窗正确打开；读取详情中的地图/反馈链接，source与对应站点匹配。没有在此轮重复完整反馈提交或管理员处理。
- 实际查看桌面简中/马来语和375px手机版；手机截图mobile-ms.png。
- Sites生产构建通过。首轮因npm未在PATH失败，恢复使用既有.sites-runtime/bin/npm.cmd后成功，未改变依赖或业务后端。

## 未验证与维护说明

未重复Chrome/Edge/Firefox三浏览器、实体手机、真实认证或反馈全闭环。reduced-motion检查为内存模拟，本轮未做系统偏好的浏览器切换。地图/反馈下游链接核对不等于重新验证所有页面。公告数据变更后须重新执行scripts/generate-announcement-posters.mjs；目前全部公告同日，前三条由id稳定排序。

公网发布结果另记DEPLOYMENT.md，不从本地结果推定公网已更新。
