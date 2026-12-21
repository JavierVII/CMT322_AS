# 官方走向核查与 Segment 2 图件数字化

核查日期：2026-10-18。这里只记录研究与数据整理，不声明浏览器验收完成，不修改运行时代码。

## 可以确认的版本事实

- [MRT Corp 2026-02-21 公共检阅公告](https://www.mymrt.com.my/wp-content/uploads/2026/02/MRTC-FOR-IMMEDIATE-RELEASE-MRT-CORP-ANNOUNCES-PUBLIC-INSPECTION-FOR-LRT-MUTIARA-LINE-EXTENSION-LINKING-ISLAND-AND-SEBERANG-PERAI_1.pdf) 与 [正式检阅通知](https://www.mymrt.com.my/wp-content/uploads/2026/02/PML-PI-Notice-BW-ENG-1.pdf) 是本轮找到的现行修订方案公开文件。检阅期是 2026-02-24 至 2026-05-24。不能仅因检阅期结束就断言最终审批已获批。
- [2026/02 Plan & Profile](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/02/01-PML-Table-Document_Plan-and-Profile_watermark.pdf) 中 CMC2 图签日期为 19/12/2025、Rev 00。该 PDF 共 21 页；图面在修订方案获最终批准前仍可能变化。文件已保存为 `sources/plan-profile-2026-02.pdf`。
- [2026/03 EIA 执行摘要](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/EIA-PML-SEGMENT-2-EXECUTIVE-SUMMARY-DAN-RINGKASAN-EKSEKUTIF.pdf) 第 78 个物理页／印刷第 76 页包含完整跨海段、明确的坐标系统和图框刻度。**该页地图自身的 LAST MODIFIED 为 04 Sep 2025**，因此“2026 年发布的 EIA 图件”不等于“2026 年最新测量成果”。
- 本轮针对官方站点检索较晚的线路文件，没有找到可直接下载且有明确版本/坐标系统的新 GeoJSON、KML 或完整经纬度中心线。网页外壳的文本抓取不能充分证明所有 iframe 内版本；普通 HTTP 重新读取页面遇到 Cloudflare 挑战。这里不将“未找到”写成“绝对不存在”。

## 可交付的地图线

`eia-segment2-digitized-reference.geojson` 是 **EIA-map-digitized-reference**：从上述第 78 页原生图像按其印刷经纬刻度配准后，沿可辨识紫色 Segment 2 线描出的参考走向。它改善站点直接相连的折线，但不是官方 GIS 导出、竣工路线、导航路线或最终工程中心线。

它保留 Macallum 方向弯折、跨海直段、大陆沿岸的转弯，以及 Penang Sentral 站后的图示轨道。没有增加站点，没有给 S17 造坐标，没有把旧 PEGIS 点吸附到新线，也没有用平滑算法生成未见于原图的曲线。

2025-12-19 Plan & Profile 的物理第 12、19、21 页已渲染检查：Macallum 侧绕弯、大陆侧转向、Penang Sentral 一侧弯道属于同样的大体走廊。因为这些细图尚无经验证的地理配准，本轮**不能证明 EIA 图线与较晚工程细图在每一段完全一致**，也没有把工程细图的视觉曲线凭印象移到地理坐标上。

## 可复现的方法

执行脚本：`digitize_eia_segment2.py`。依赖 numpy、scipy、pyproj、Pillow、PyMuPDF，仅用于本地资料处理，不属于网站运行依赖。

本机执行命令：

```powershell
& 'C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe' -X utf8 'E:/web/CMT322_AS/cmt322ass1/website/docs/alignment-verification-2026-10-18/digitize_eia_segment2.py' --deps 'E:/web/sites/.tools/alignment-research'
```

1. 直接提取 PDF 第 78 页的原始 940 × 650 JPEG，不以放大后的页面截图作坐标基准。
2. 原图明确写 `WGS 1984 UTM zone 47N`。沿底边读取 6 个经度刻度、左边读取 5 个纬度刻度。使用每个刻度实际能提供的一维约束，没有为它们猜补第二个经纬分量。
3. 用其中 3 个经度刻度及 3 个纬度刻度，拟合北向正立矩形图框的 `E=e0+sx*x; N=n0-sy*y`，再通过 EPSG:32647 转成 EPSG:4326。未拟合旋转、剪切，也没有用车站、海岸线或现今底图参与配准。
4. 其余 3 个经度刻度和 2 个纬度刻度作为独立留出检查。最大单轴残差约 5.00 m，小于一原始像素；这只代表图框内部一致性。
5. 在原始图像上记录 38 个描线顶点；图中桥墩标注和横向剖面不当成轨道转折。独立复核发现最初两个候选点落在黄色 Segment 1 或黄紫交界，已删除；从明确的紫线 `[110,239]` 开始，不凭空补到 S19。所有像素坐标、参数、输入文件 SHA-256、残差与限制保存在 `eia-segment2-georeferencing.json`。

拟合像素尺度约 7.59 m/px。紫色走廊常见宽度为 2–5 px，分岔处更宽，因此单是描线取点就存在约 15–40 m 的图面尺度限制。**这不是总误差半径**；原图绘制误差、规划阶段变更等没有可量化误差上界。GeoJSON 小数位数不表示测量精度。

## 与站位的独立比较

EIA 物理第 7 页／印刷第 5 页的两个站点坐标只用于检查，没有用于拟合或吸附：

| 检查项 | 结果 | 正确解释 |
| --- | ---: | --- |
| S30 表格点至所描线的最近距离 | 7.39 m | 表点与图示走廊相容，不证明路线精度为 7.39 m |
| S31 表格点至所描线的最近距离 | 15.94 m | 表点与图示走廊相容，不证明路线精度为 15.94 m |
| 旧 PEGIS S19 点至描线西端 | 56.53 m | 西端仅取图中明确的紫色 Segment 2；端点不是站中心 |
| 旧 PEGIS S19 点至描线最近处 | 56.53 m | 保留间隙，不吸附、不补连接线；不证明旧站位已被新方案确认 |

图上没有能独立辨识的 S30/S31 站中心符号，因此前两项是“站点表格坐标到走廊的距离”，**不是独立测量点位误差**。表格未注明 datum，这一限制仍保留。

## 审核材料

- `sources/eia-page-078.png`：完整原页渲染。
- `sources/eia-page-078-map.jpg`：直接提取的原生地图。
- `sources/eia-segment2-trace-review.png`：同图叠加白色描线、黄色原始顶点、红色图框检查点，供人工核对是否忠实描线。
- `sources/plan-profile-page-012.png`、`019.png`、`021.png`：较晚工程图的视觉交叉检查。
- `eia-segment2-georeferencing.json`：完整数字化证据。
- `eia-segment2-digitized-reference.geojson`：提供给网站的研究成果；是否纳入网站及其界面提示由主任务处理。

## 建议在页面保留的标注

“EIA 图件参考走向（图件修订 2025-09-04）；从公开地图数字化，非最终工程线位。”

岛内早期资料与当前跨海参考线应分别标注。不要把这次跨海段核查扩大表述成“全线已核实”或“S17 已确认”。未核实的站位或区段继续明确保留待核状态。
