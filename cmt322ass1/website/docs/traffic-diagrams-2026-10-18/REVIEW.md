# 六份交通附图核查：本轮未采纳官方几何

核查日期：2026-10-18。结论是**输入资料目前不可视核验**，不是“这六份官方图不存在”或“图中一定没有坐标”。没有补画、插值或用示例坐标替代。

## 实际完成与限制

1. 上轮已读取六份官方 PDF 的可检索正文。正文标明第 2、4 页为马来文／英文地图。该事实只能说明有附图，不能替代本轮查看其像素和测量。
2. 本轮各官方 PDF 仅请求一次直接下载，均为 HTTP 403；错误明细保存于 sources/download-manifest.json。随后未修改请求身份、切换协议、使用代理或猜测隐藏资源路径来绕过限制。
3. 检索 E:/web 全部已有文件（含官网镜像、作业研究目录及 Sites 发布目录），未找到这六份原 PDF 或附图。官网镜像的 traffic inventory 仅有页面装饰资源；原交通列表 DOM 保存了 PDF 链接而没有附件字节。
4. 现有 docs/integrated-impact-2026-10-18/eia-access-page-057.png 是环评文字表格，不是这六份交通管制附图。历史官网列表截图也不能作为交通附图配准输入。
5. 对官方 PDF 执行网页截图查询：新 URL 返回不可生成截图；已有 PDF 引用的返回值为纯文本引用，没有可读取的 image content、原始图像字节或本地文件。另一个网页读取接口也返回不可访问。**未把工具返回引用冒充已看过图片。**
6. 因未取得图像，无法确认图种（底图／不按比例示意）、比例尺、坐标参考系、道路相交节点或图中真实封闭端点。未开始 OSM 控制点拟合，未生成误差数值，未声称配准通过。

当前可采纳数量：0。运行时 assets/js/official-impact-geometries.js 导出空 FeatureCollection；它与课程演示几何必须保持独立。空集合表示没有通过核验的图形，**不表示没有施工或没有交通影响**。

## 逐份结论

### TA01571 — Jalan Sultan Azlan Shah · JPJ Batu Uban – Sunny Point

- 原件：[官方 PDF](https://www.mymrt.com.my/wp-content/uploads/2026/04/TA01571-FINAL.pdf)；附图页码：2、4（由已读取正文确认）。
- 当前状态：原始图像不可用；图种、比例尺和 CRS 未核实；没有有效控制点；没有生成施工范围、车道边界或绕行路径。
- 具体缺口：原文为两方向车道改道。JPJ Batu Uban 是场所而非经纬度点，须确认图中起点是机关边界、出入口还是道路断面；Sunny Point 的具体路口及改道所在侧亦须看图。即使取得 OSM 道路中心线，也不能代替车道改道线。
- 后续可检查的控制对象（只是名称，尚无像素／经纬度配对）：JPJ Batu Uban 图中所指起点；Sunny Point 图中具体交叉口；两端之外至少两个独立可辨认道路交叉口。
- 本轮采纳：无。

### TA01469 — Jalan Tun Dr Awang · Persiaran Bukit Jambul

- 原件：[官方 PDF](https://www.mymrt.com.my/wp-content/uploads/2026/03/TA01469-FINAL.pdf)；附图页码：2、4（由已读取正文确认）。
- 当前状态：原始图像不可用；图种、比例尺和 CRS 未核实；没有有效控制点；没有生成施工范围、车道边界或绕行路径。
- 具体缺口：原文涉及 Min Sin 学校附近、指向 Persiaran Bukit Jambul 的道路分支；标题和正文的方向性描述不足以确定拐弯前后哪条车道及末端。学校质心不是道路控制点。
- 后续可检查的控制对象（只是名称，尚无像素／经纬度配对）：Persiaran Bukit Jambul 信号路口；SJK(C) Min Sin 旁图中标明的道路节点；施工线实际两端。
- 本轮采纳：无。

### TA01403 — Jalan Sultan Azlan Shah · Sunny Point – USM

- 原件：[官方 PDF](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2025/11/TA01403-FINAL.pdf)；附图页码：2、4（由已读取正文确认）。
- 当前状态：原始图像不可用；图种、比例尺和 CRS 未核实；没有有效控制点；没有生成施工范围、车道边界或绕行路径。
- 具体缺口：原文分别提到 Sunny Point 路口、USM 运动场及 Batu Uban 军营前最左车道。尚不能确定附图是否把它们画成一个连续路段，运动场和军营均为大范围地标。不能用两处地标质心连线当封闭车道。
- 后续可检查的控制对象（只是名称，尚无像素／经纬度配对）：Sunny Point 路口；USM 运动场旁道路上图示端点；Batu Uban 军营前图示端点。
- 本轮采纳：无。

### TA01395 — Jalan Sultan Azlan Shah · Gelugor

- 原件：[官方 PDF](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2025/11/TA01395-FINAL.pdf)；附图页码：2、4（由已读取正文确认）。
- 当前状态：原始图像不可用；图种、比例尺和 CRS 未核实；没有有效控制点；没有生成施工范围、车道边界或绕行路径。
- 具体缺口：原文包含 Jalan Ismail Nagore 至 Kuarters Lot 3390 的双向左车道，以及 SK-88 附近往 KOMTAR 的中间车道，至少存在不同车道/路段关系。Lot 3390 尚需地籍或清晰原图确认，不能将整个 Gelugor 范围设为施工区。
- 后续可检查的控制对象（只是名称，尚无像素／经纬度配对）：Jalan Ismail Nagore 实际交叉口；Kuarters Lot 3390 图中道路边界；SK-88 对应道路断面。
- 本轮采纳：无。

### TA01391 — Jalan Sultan Azlan Shah · Jalan Tengah Apartment – Snake Temple

- 原件：[官方 PDF](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2025/11/TA01391-FINAL.pdf)；附图页码：2、4（由已读取正文确认）。
- 当前状态：原始图像不可用；图种、比例尺和 CRS 未核实；没有有效控制点；没有生成施工范围、车道边界或绕行路径。
- 具体缺口：原文涉及双向左车道及 Jalan Tengah 往 KOMTAR 的匝道。公寓和蛇庙位置只能帮助识别背景，不能自动作为交通管制起终点；主路与匝道必须在附图中分别辨认。
- 后续可检查的控制对象（只是名称，尚无像素／经纬度配对）：Jalan Tengah 与主路连接匝道；公寓旁实际施工端点；Snake Temple 旁实际施工端点。
- 本轮采纳：无。

### TA01387 — Jalan Tengah · Persiaran Mahsuri – Jalan Mayang Pasir

- 原件：[官方 PDF](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2025/11/TA01387-FINAL.pdf)；附图页码：2、4（由已读取正文确认）。
- 当前状态：原始图像不可用；图种、比例尺和 CRS 未核实；没有有效控制点；没有生成施工范围、车道边界或绕行路径。
- 具体缺口：原文同时包含两方向左车道、两所学校前内部道路及 Jalan Mayang Pasir 匝道。这不是可由单一主路中心线表达的范围；需分清内部路网和匝道，不能画一整条通行绕路线冒充原安排。
- 后续可检查的控制对象（只是名称，尚无像素／经纬度配对）：Persiaran Mahsuri 信号路口；Jalan Mayang Pasir 信号路口；两所学校前内部道路接点；匝道实际出入口。
- 本轮采纳：无。

## 三类几何不得混同

- **道路走廊参考**：即使获得可靠底图道路中心线，也只说明原文提及某道路走廊。需单独命名、附底图来源，并说明不是封闭车道边界。
- **官方附图配准参考**：需先取得原页像素、明确图种，再以可重现控制点拟合，并记录独立检查点误差。即使通过，也不自动成为工程实测边界。
- **课程示例几何**：可以在真实底图上明确展示课堂场景，但不是官方管制记录，不能写入此文件的 officialImpactFeatures。

本轮没有通过文字中的“左车道”“学校前”“某地标附近”自行生成多边形，也没有以站点参考坐标生成施工围挡。旧附图文本的部分页脚出现 (SUNGAI TIRAM) 模板残留，不作为定位依据。

## 可复现文件

- sources/download-manifest.json：本轮六次下载结果（均 403，无 PDF 被写入）。
- control-points.json：每份资料的状态、未来可核查对象；controlPoints: []、acceptedGeometry: null，不填写假数值。
- inspect_sources.py：只读取本地 PDF；取得合法来源原件后，可将其放入 sources/TAxxxxx.pdf，脚本渲染第 2、4 页并记录尺寸、文字和源文件 SHA-256。脚本不联网、不自动配准，也不自动发布几何。

没有可保存的原页像素或拟合参数，因此本目录没有伪造“原图”、配准截图或误差报告。外部输入改善后才能继续这些步骤。

## 本轮验证

脚本运行完成，确认六个目标本地 PDF 均缺失；Node 检查运行时模块语法和导入成功，空集合与六份待核资料对应。未作浏览器测试，未部署。保留文字资料及指向官方原件的链接。

