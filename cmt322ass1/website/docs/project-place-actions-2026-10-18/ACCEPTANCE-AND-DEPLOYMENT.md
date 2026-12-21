# 地点单一地图入口

2026-10-18：移除五篇地点的选择车站按钮、专用样式和事件处理，仅保留原生地图链接。上方线路概览选站、交错版式和滚动入场保持。

实际检查：两份修改JS的node --check通过，Docker重建健康。浏览器四语逐一确认每篇只有一个地图入口、五篇按钮总数为0，上方选择器仍存在。实际点击S03/S05/S13/S20/S31的demo入口，地图station-select各自选中对应站；official/S31入口同样正确，全部保留繁中语言及source。结果见browser-checks.json。1280桌面和375手机截图见desktop.png/mobile.png；375px无横向溢出。本轮未重跑43项单元测试，未执行六页全量回归。

两份PRD、DESIGN和design.json由独立协作者同步，PRD SHA256为29925B2EA189CC7E2F12121A841AD91414F3652357C897FE86787E0BF3A79119。

公网版本：19，audience保持public。
项目：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf
版本：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_90fc189e04108191b2a14e67e143c2ca
部署：appgdep_6ad4d5103f048191aaa3da7080e7cec1
源码：76b056b7ddaf4348ecefa92b22264ba510f95d66
终态：succeeded，时间：2026-10-18T14:18:12.825240+00:00
页面：https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/project?source=demo

103个运行文件逐一复制校验，归档104文件（含manifest）。verify-public.mjs 19核查七页面HTTP状态和12项运行资源哈希，具体结果见public-check.json。原GitHub仓库未提交或推送，上述提交仅属Sites发布仓库。
