# 工程地点直达街道地图

2026-10-18。五处“在地图探索此区域”使用现有参数view=streets；上方概览与页末全线入口仍为schematic。保留source及同源语言设置，不增加坐标或改动线路资料。

## 本轮实际验证

- 三份修改模块 node --check 通过。Docker重建健康。
- `node --test tests/route-geographic.test.mjs tests/navigation-context.test.mjs tests/route.test.mjs`：36/36通过。新增8个回归用例，覆盖五地点首次相机、载入后不被全线/施工范围覆盖、保留已有视角、未知S17回退与载入过程中后续选择优先。测试模拟MapLibre生命周期，不等于外部底图测试。
- 浏览器逐一点击五地点的demo入口，均显示street按钮选中、对应station-select值、MapLibre canvas与ready状态；见browser-checks.json。
- 工程页四语的五个official入口均保留正确source/station/streets参数，见four-language-links.json。实际点击繁中official/S31后街道底图ready，语言、来源、站点正确。
- 机场站实际地图居中截图：airport-street.png。首次截图时滚轮落在地图中导致用户式缩放，已重载并改在地图外滚动后留档；没有因此误改相机逻辑。

首次定位仅针对明确station且没有business/scenario上下文的入口，有坐标时复用geographicStations参考位置、zoom13；没有可靠坐标继续原回退，不声称最终站址精度。已有相机在语言/视图重绘时优先保留。同期目录筛选UI验证记录位于../directory-filter-2026-10-18/。

本轮没有六页完整回归、实体手机或多浏览器验收。没有修改真实规划数据，也没有把参考位置重新声明为已核实工程点。
