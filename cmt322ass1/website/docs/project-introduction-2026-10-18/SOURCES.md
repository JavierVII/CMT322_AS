# 项目介绍子页：事实与来源

核查日期：2026-10-18。范围仅为新增 `assets/js/project-content.js` 的四语工程科普文案；不是全线工程状态核验。没有修改站点、坐标、地图走向或业务数据。

## 本轮实际核查

| 来源 | 本轮访问方式与日期依据 | 采纳范围 |
| --- | --- | --- |
| [MRT Corp 公共检阅正式通知](https://www.mymrt.com.my/wp-content/uploads/2026/02/PML-PI-Notice-BW-ENG-1.pdf) | web PDF 正文；文件为一页。通知载检阅期 2026-02-24 至 2026-05-24，不把检阅开始日写成文档发布日期。 | 20 个规划站加 2 个暂定站；PSR-A、Bagan Luar 的暂定性质；机场、Bayan Lepas FIZ、George Town、Penang Sentral 四个主要连接地区。 |
| [MRT Corp 珍珠线 FAQ](https://laluanmutiara.mymrt.com.my/faqs/) | web 页面正文，页面未注明统一发布日期，包含不同时间的预测性表述。 | PTMP 背景、出行目标；PSR-A 至 Macallum 共线并分往 KOMTAR / Penang Sentral；Penang Sentral 对 KTM Komuter、ETS 等交通方式的规划衔接。 |
| [MRT Corp 岛与威省延伸线公共检阅新闻稿](https://www.mymrt.com.my/wp-content/uploads/2026/02/MRTC-FOR-IMMEDIATE-RELEASE-MRT-CORP-ANNOUNCES-PUBLIC-INSPECTION-FOR-LRT-MUTIARA-LINE-EXTENSION-LINKING-ISLAND-AND-SEBERANG-PERAI_1.pdf) | web PDF 正文，两页，原文明确日期为 2026-02-21。 | 与正式通知交叉核对 20+2；Penang Sentral 是既有多模式枢纽，规划轻轨将衔接既有铁路、巴士、渡轮。 |

同时读取 `assets/js/project-home.js`、`assets/js/route-data.js`、`docs/real-map-2026-10-18/SOURCE-RESEARCH.md` 及 `docs/alignment-verification-2026-10-18/CURRENT-ALIGNMENT-RESEARCH.md`，核对既有工程范围与地图精度边界。

当前专项工程页 `https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/` 在本轮 web 直接打开时返回“内容超过 4194305 字节”的抓取错误；搜索引擎仍返回该官方页面及马来文页面的索引摘要。未将其写成“本轮完整重读成功”。S19 的编号沿用此前完整读取官网整理的本地官方站点目录；Macallum 的分岔关系另由本轮可读取的 FAQ 验证。

## 采用方式与不确定项

- **站数冲突**：FAQ 一处写 22 站、另一处写“22 stations, as well as 2 provisional stations”，其表达会被误读成 24。较清楚的 2026 年正式通知和同月新闻稿均为 **20+2**，本页采用这一版本，并明确修订方案月份。旧 MRT 项目简介仍见 21 站，不据此改回旧数字。
- **线路关系**：Macallum 为共线走廊的分岔／换乘点；不将 KOMTAR、Bagan Luar、Penang Sentral 描述成没有分岔的顺序串联。
- **规划与运营**：全部连接使用“规划／拟连接”等语气。没有把未来 LRT 或未来 metro 线路写成已提供的运营服务。
- **未纳入信息**：本页不公布当前工程百分比、各段施工状态、开通时间、票价、班次、旅行时长、客流预测、征地或审批结论。即使 FAQ 含这些预测，也不将其转成截至核查日的已确认事实。
- **地理边界**：新增文案不确认任何最终站址或工程中心线；S17 坐标待核实及现有参考线路精度规则保持不变。
- **社区段落**：描述本站地图、公告、商家间的现有导航能力，是产品功能介绍；不是 MRT Corp 已提供或正式受理的服务承诺。数据性质继续由共享页脚说明。
- **转述与语言**：四语内容为简明原创转述，未复制官网营销段落；公共来源原始标题在页脚保留英文，日期说明四语。马来语未经过母语审校，不能将键结构一致称为人工翻译认证。

## 模块接口

- `projectContent`：`en`、`ms`、`zh-Hans`、`zh-Hant` 四组相同键。`overview` 为两段字符串，`connections` 为三项 `{ title, text }`，其余值为普通字符串，不含 HTML。
- `projectSources`：三项 `{ url, title, date }`。`title` 为官方来源的识别标题；`date` 为四语对象，供现有 `content()` 读取。来源链接供项目子页页脚折叠区呈现。

本文只记录内容来源和范围，不代表浏览器验收或公网发布成功。
