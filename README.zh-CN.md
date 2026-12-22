<p align="center">
  <img src="docs/assets/readme-banner.svg" alt="MutiaLine Hub — 连接槟城社区" width="100%" />
</p>

<h1 align="center">MutiaLine Hub</h1>
<p align="center"><strong>了解身边的变化，让出行更从容，让社区的声音被听见。</strong></p>
<p align="center">
  <a href="https://mutialine-hub.hanbowen9698397.chatgpt.site/?source=demo"><strong>体验网站</strong></a> &nbsp; · &nbsp;
  <a href="https://mutialine-hub.hanbowen9698397.chatgpt.site/map?source=demo&amp;view=streets">探索地图</a> &nbsp; · &nbsp;
  <a href="DEVELOPMENT.md">开发文档</a> &nbsp; · &nbsp; <a href="docs/MutiaLine-QA-v56.md">第 56 版复验记录</a>
</p>

<p align="center"><code>JavaScript</code> &nbsp; <code>Supabase Auth</code> &nbsp; <code>Cloudflare D1</code> &nbsp; <code>MapLibre</code></p>

<p align="center"><a href="README.md">English</a> · <strong>简体中文</strong> · <a href="README.ms.md">Bahasa Melayu</a></p>

---

面向槟城珍珠线沿线社区的信息与反馈平台。居民、通勤者、访客和沿线商家可以查看施工公告、探索通行路线，并跟进自己所提交问题的处理结果。

## 看看实际界面

<a href="https://mutialine-hub.hanbowen9698397.chatgpt.site/?source=demo"><img src="docs/assets/home-preview.jpg" alt="MutiaLine Hub 公众首页，英文界面" width="100%" /></a>

<sub>从已部署网站截取的公众首页。进入网站，可以继续体验地图和各项服务之间的联动。</sub>

## 围绕日常出行，连接社区服务

五项公众服务互相联动，并配有独立的管理员工作台。

<table>
<tr>
<td width="50%" valign="top"><h3>社区公告</h3><p>查看施工安排，按分类或车站筛选公告，并直接进入对应地点的地图。</p></td>
<td width="50%" valign="top"><h3>施工影响地图</h3><p>切换全线示意图与真实街道图，查看五个施工情境的围挡、车辆绕行和行人通道。</p></td>
</tr>
<tr>
<td width="50%" valign="top"><h3>沿线商家</h3><p>查询营业时间与出入说明。在地图上先预览商家简略信息，再打开详情。</p></td>
<td width="50%" valign="top"><h3>提交反馈</h3><p>支持匿名或登录提交；凭原编号和私密查询密钥，将之前的匿名反馈关联到个人账户。</p></td>
</tr>
<tr>
<td width="50%" valign="top"><h3>跟踪进展</h3><p>凭编号和私密查询密钥查看处理结果，也可以在个人账户中查看本人反馈。</p></td>
<td width="50%" valign="top"><h3>管理员工作台</h3><p>处理反馈、管理公告与商家，并维护施工时间、状态及影响说明。</p></td>
</tr>
</table>

## 从提出问题，到收到回应

每条新反馈都从 **已提交（Submitted）** 开始。只有管理员实际处理后，状态才会改变；登录或等待不会自动推进处理进度。

```mermaid
flowchart LR
  A["已提交 Submitted"] --> B["审核中 In Review"]
  B --> C["处理中 In Progress"]
  C --> D["已完成 Resolved"]
```

已审核且无需现场处理的咨询可以直接结案，不虚构“处理中”阶段。内部备注与公众回复分别保存。

## 三人协作，共同完成

**本系统由 Cao Chengwei、Han Bowen 和 Rongyi 三人共同设计与开发完成，所有成员的贡献相同。**

| 成员姓名 | 学号 | 团队身份 | 项目贡献 |
| :--- | :--- | :--- | :--- |
| **Cao Chengwei** | USM202308634 | 组长 | 相同贡献 |
| **Han Bowen** | USM202308717 | 组员 | 相同贡献 |
| **Rongyi** | USM202308900 | 组员 | 相同贡献 |

<sub>组长身份用于标明团队协调职责，三位成员均按相同贡献署名。</sub>

## 在本地运行

<details>
<summary><strong>界面预览</strong></summary>

```bash
git clone https://github.com/JavierVII/CMT322_AS.git
cd CMT322_AS/cmt322ass1/website
node server.mjs
```

打开 **http://localhost:3220/**。此方式预览界面；真实认证及数据库反馈闭环需要完整服务端配置。

</details>

<details>
<summary><strong>完整应用</strong></summary>

```bash
cd CMT322_AS/cmt322ass1/hosting
npm run install:ci
node scripts/sync-portal.mjs
npm run dev -- --port 3221 --hostname 127.0.0.1
```

打开 **http://127.0.0.1:3221/**。测试登录和数据保存前，需要配置 Supabase、本地 D1 迁移及环境变量；占位配置见 `cmt322ass1/hosting/.dev.vars.example`。

修改 `website/` 后，在 `hosting/` 执行同步命令，再运行 `npm run build`。详细配置、迁移和测试命令见[开发文档](DEVELOPMENT.md)。

</details>

## 技术与实现

<details>
<summary><strong>架构、安全机制与仓库结构</strong></summary>

| 层级 | 实现 |
| :--- | :--- |
| 界面 | HTML、CSS 与原生 JavaScript |
| 服务端 | Vinext 路由与 Cloudflare Worker |
| 身份认证 | Supabase Auth · 邮箱密码、验证码与 Google OAuth |
| 业务存储 | D1 · 账户资料、反馈、内容、审计事件及站内会话 |
| 地图 | MapLibre · 归档 OpenStreetMap 路网几何 |

服务器逐请求校验 user/admin 权限，并使用输入校验、SQL 参数化查询、输出转义和同源写请求检查。正常会话采用安全 HttpOnly Cookie，设有 30 分钟闲置期限及 7 日硬期限。

`website/` 保存可编辑页面、业务模块和测试；`hosting/` 保存完整构建工程、schema 与迁移。GitHub 用于管理源码，公网应用由 Sites 托管；推送 GitHub 不会自动更新公网版本。

</details>

## 文档与语言

本 README 提供 **中文、English 和 Bahasa Melayu** 三种版本。网站界面本身支持 **英语、马来语、简体中文和繁体中文**。

[需求规格](cmt322ass1/PRD-MutiaLine-Hub-V1.10.md) &nbsp; · &nbsp; [验收记录](cmt322ass1/website/docs/partb-security-2026-12-05/EVIDENCE-INDEX.md) &nbsp; · &nbsp; [图片与资料来源](cmt322ass1/website/assets/images/SOURCES.md)

<details>
<summary>资料说明</summary>

本站为独立社区项目，包含用于展示的施工情境和商家信息。地理资料的精度限制已记录；地图不用于实际导航，也不是政府实时交通通告。

</details>

---

<p align="center"><sub>共同建设，让槟城社区连接得更紧密。</sub></p>
