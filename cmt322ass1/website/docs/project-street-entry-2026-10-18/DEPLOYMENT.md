# 街道入口及目录筛选共同发布

版本：20；保持原public访问范围。
项目：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf
保存版本：appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_5d9b8cd79ee8819188b4521bab94e0f9
部署：appgdep_6ad4db4001a481918ce7209d3b9b2539
源码提交：c8b933e182f7b9ea7317ea3850653cb276314c80
终态：succeeded；返回时间：2026-10-18T14:44:36.960218+00:00

104个运行文件复制后逐一比较SHA256，归档105文件（含hosting.json）。公网七页面HTTP 200，16项指定JS/CSS/图片逐字节哈希与本地一致。初次对directory.html直接哈希不一致，诊断确认应用HTML完整相同，CDN仅在body结束前附加challenge-platform脚本；已改为严格比较应用HTML前后内容并识别该附加片段，复检appSourceMatches=true。初次原始结果保留在public-check-with-html-hash.json，最终结果在public-check.json（2026-10-18T14:45:59.114Z）。没有修改网页绕过CDN。

公网浏览器实际显示新版目录筛选栏、52px站点选择框，截图在../directory-filter-2026-10-18/public.png。实际点击公网工程页S03地点入口后，街道视图选中、S03选中、底图ready、简中和demo模式保留。用户的目录页已保留打开。

本次不代表六页完整业务回归，具体本地检查见两个修改目录的ACCEPTANCE.md。原CMT322_AS GitHub仓库没有提交或推送，上述commit只属于Sites发布源码仓库。
