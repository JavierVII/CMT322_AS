# 公网地址改名记录（2026-10-22）

- 用户指定新前缀：`mutialine-hub`。
- Sites project ID 保持 `appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf`。
- 新地址：https://mutialine-hub.hanbowen9698397.chatgpt.site/
- 旧地址：https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site/
- 原生 Sites 改名操作返回 `slug_change.status: complete`，站点 active，版本仍为 28。本次没有修改应用代码或重新部署版本。

## 本轮实测

通过无登录 HTTP GET 检查以下路径：

| 路径 | 新域名 | 旧域名 |
| --- | --- | --- |
| `/?source=demo` | 200，页面标题 MutiaLine Hub | 307，Location 指向新域名的相同路径与查询参数 |
| `/map?source=demo&view=streets&station=S08` | 200，页面标题 MutiaLine Hub | 307，Location 指向新域名的相同路径与查询参数 |

这确认当前旧链接可通过重定向访问新地址；没有据此承诺平台永久保留旧域名。未重新执行整站功能或三浏览器回归。

运行时文件只读核查：website 和 Sites checkout 中均未检出写死旧域名的导航、请求或回跳 URL；站内联动使用相对路径，不需因本次改名修改代码。

## 浏览器本地数据

反馈记录及语言偏好按 origin 存放于 localStorage。域名更改及 307 重定向不会自动迁移旧域名的数据。新域名首次使用默认英语；旧域名中原有的新提交反馈不会自动出现在新域名中。本次未迁移、删除或修改反馈数据。
