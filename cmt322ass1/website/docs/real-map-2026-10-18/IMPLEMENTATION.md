# 工程介绍与线路地图实施记录

## 需求与范围

用户于 2026-10-18 明确要求首页工程介绍、地图说明、完整真实线路参考和卫星式 3D。校方没有固定五地点限制；原 PRD 的五示例区、离线 SVG 是团队承诺。本次新增全线内容，不删除原五区影响功能，不增加第七页面，也不把示例工区定位到真实街道。

首页 Hero 与现有动效保留；下方全景图片区改为始终可读的工程介绍，包含官方项目和工程进度链接。地图入口展示全线入口；独立说明五区示例的用途。地图使用说明位于地图视图工具栏下方，折叠展开可读。

地图默认本地 SVG 全线示意，22 站（20 + 2 暂定），在 S19 Macallum 分岔。灰色线路、规划站圆环、黄色分岔站环、红色附近地点和暂定站虚线环对应用户参考；可选择车站、用键盘切换、查看官方资料关联的地点、暂停与重播线路动画。减少动态效果时保持静态结果。

新增“街道图”和“卫星·3D”可选视图，首次点击才加载地图库与在线底图。卫星视图为 Sentinel-2 2024 合成影像 + Mapzen 真实高程地形（exaggeration 1），不是三维建筑测绘，也不是实时影像。图中线路是参考点连接线，不是工程中心线。

21 个站有参考坐标；S17 无坐标，仍在全线示意中可选。槟岛 19 点来自旧政府规划，名称匹配包含明示推断；大陆 2 点来自 2026 EIA 且 datum 未注明，显示时暂按 WGS84。精度限制同时在 UI、每条数据记录及 SOURCE-RESEARCH.md 中保存。不要把网页底图真实解读成叠加路线已完成工程测量。

## 组件与状态

- `route-page.js`：全线/施工演示、三视图、站点详情、来源与使用说明。语言重绘保留视图、选站、相机、地点显隐与暂停状态。
- `route-diagram.js` / `route-explorer.css`：桌面与手机本地示意，动画及图例。
- `route-geographic.js`：按需加载 MapLibre，街道/卫星/地形，选站和相机联动；加载、超时、部分资源失败、重试和静态图返回操作。
- `map-impact.js`：从原 `map.js` 保留五区局部 SVG、商家入口、图层和文本操作；不再挂载旧虚构街区 3D。
- `route-data.js` / `route-geography.js`：官方站点清单与地理参考分离；不修改共享虚构 data.js，也不改变 localStorage 反馈契约。
- `route-strings.js` / `project-home.js`：四语 UI；官方站名与地名保留原名，避免未经核实的译名。在线底图的地名来自供应商，不承诺所有地图地名均有四语版本。

## 外部服务与授权

- MapLibre GL JS **5.6.2**，从 npm 官方包源提取 JS/CSS 到 `assets/vendor/maplibre/`，原许可证在同目录 `LICENSE.txt`（BSD-3-Clause 与分发依赖声明）。无需运行时 CDN、npm 安装或 API key。
- 街道底图：OpenFreeMap Positron，https://openfreemap.org/quick_start/ 。样式自动提供 OpenFreeMap、OpenMapTiles、OpenStreetMap attribution。运行时请求 `tiles.openfreemap.org`，不批量缓存瓦片。
- 卫星：EOxCloudless 2024，https://cloudless.eox.at/license-non-commercial 。2018–2025 影像按 CC BY-NC-SA 4.0 用于非商业课程演示；地图内保留 EOxCloudless、EOX IT Services GmbH、Copernicus 2024、许可链接与 EOX::Maps backlink。影像未打包下载。它不是“任意商业免费”的影像服务；未来用途改变需重新核对许可。
- 地形：Mapzen Terrain Tiles，https://registry.opendata.aws/terrain-tiles/ ，Terrarium 编码。署名链接 https://github.com/tilezen/joerd/blob/master/docs/attribution.md ，地图显示 Mapzen / USGS / NOAA。
- Google Maps 仅作为用户点击后的地点搜索外链，不读取私有接口，不嵌入未授权卫星瓦片，不要求用户提供 Google key。

在线底图供应商可限流或不可用；静态 SVG、五区影响、公告/目录/本地反馈功能不依赖这些服务。浏览器访问在线视图会请求上述第三方资源；未加入定位权限、用户位置收集、远程数据库或上传反馈。

## PRD 差异

本轮明确更新原 PRD 的纯离线地图和无第三方地图库实现限制：核心五功能及默认示意保持本地，在线地理视图为用户最新授权的扩展。未修改校方原 Word，也不声称新增在线地图属于校方必考项。原旧 3D 示意现在由真实地形视图替代。Excellent 等级仍取决于报告、模型解释、团队材料及本人演示等未在本轮完成的交付。
