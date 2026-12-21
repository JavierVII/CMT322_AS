# 目录筛选栏局部优化验收

2026-10-18。四等分下划线分类改为紧凑按钮组，车站选择框52px高；桌面两组左右排列，≤1000px纵排，≤580px分类两列。所有新CSS限定目录页，保留旧数据、筛选状态、详情与关联入口。

- directory.js语法检查通过，Docker重建健康。
- 内置浏览器1280/768/375px × en/ms/zh-Hans/zh-Hant，共12状态：无横向溢出；分类food、站点S07与数量1在切语间保持；类别按钮最小48px，select52px。记录见layout-checks.json。
- 记录中的names数组使用错误的h3选择器，不用于结果内容断言；实际目录标题为span[role=heading]。后续DOM检查确认该筛选结果为Canopy Coffee。
- Enter选择分类与原生select选择站点成功。恢复全部分类/全部站点显示8处。
- 切换official来源，S17实际显示Fisherman’s Wharf；S02实际显示0处及可恢复的空结果说明，未混入demo。
- 桌面简中和手机马来文已保存desktop.png/mobile.png，手机长分类名正常换行。
- 独立finish review为ship；其基于源码、截图和矩阵，没有独立重跑浏览器或测试。

这是目录局部验收，不是六页全量回归或实体设备测试。同期工程页街道入口与相机测试位于../project-street-entry-2026-10-18/；两项一起发布，部署记录以该目录为准。
