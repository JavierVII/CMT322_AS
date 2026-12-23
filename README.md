<p align="center">
  <img src="docs/assets/readme-banner.svg" alt="MutiaLine Hub — a community connected" width="100%" />
</p>

<h1 align="center">MutiaLine Hub</h1>
<p align="center"><strong>Helping Penang stay informed, keep moving and be heard.</strong></p>
<p align="center">
  <a href="https://mutialine-hub.hanbowen9698397.chatgpt.site/?source=demo"><strong>Explore the website</strong></a> &nbsp; · &nbsp;
  <a href="https://mutialine-hub.hanbowen9698397.chatgpt.site/map?source=demo&amp;view=streets">Open the map</a> &nbsp; · &nbsp;
  <a href="DEVELOPMENT.md">Developer guide</a> &nbsp; · &nbsp; <a href="docs/MutiaLine-QA-v57.md">v57 QA results (中文)</a>
</p>

<p align="center"><code>JavaScript</code> &nbsp; <code>Supabase Auth</code> &nbsp; <code>Cloudflare D1</code> &nbsp; <code>MapLibre</code></p>

<p align="center"><strong>English</strong> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ms.md">Bahasa Melayu</a></p>

---

A community information and feedback platform for Penang’s Mutiara Line. Residents, commuters, visitors and local businesses can find construction updates, explore access routes and follow the response to their concerns.

## A look inside

<a href="https://mutialine-hub.hanbowen9698397.chatgpt.site/?source=demo"><img src="docs/assets/home-preview.jpg" alt="MutiaLine Hub public homepage — English interface" width="100%" /></a>

<sub>The public homepage, captured from the deployed website. Open the live site to explore the map and connected services.</sub>

## Designed around everyday journeys

Five connected public services, supported by a dedicated administration workspace.

<table>
<tr>
<td width="50%" valign="top"><h3>Community announcements</h3><p>Read construction notices, filter by category or station, and open the relevant area on the map.</p></td>
<td width="50%" valign="top"><h3>Construction impact map</h3><p>Explore the line diagram or street map. Toggle hoardings, vehicle diversions and pedestrian routes across five scenarios.</p></td>
</tr>
<tr>
<td width="50%" valign="top"><h3>Businesses along the line</h3><p>Find opening hours and access information. Preview a business on the map before opening its details.</p></td>
<td width="50%" valign="top"><h3>Share a concern</h3><p>Submit anonymously or while signed in. Link previous anonymous feedback using its ID and private query key.</p></td>
</tr>
<tr>
<td width="50%" valign="top"><h3>Follow the response</h3><p>Track feedback with its ID and private key, or view your own submissions in your account.</p></td>
<td width="50%" valign="top"><h3>Administration workspace</h3><p>Process feedback, manage announcements and businesses, and update construction schedules and impact descriptions.</p></td>
</tr>
</table>

## From a concern to a response

Every new submission starts as **Submitted**. Status changes follow deliberate administrator actions; signing in or waiting does not advance the process.

```mermaid
flowchart LR
  A["Submitted"] --> B["In Review"]
  B --> C["In Progress"]
  C --> D["Resolved"]
```

A reviewed enquiry that needs no site work can be resolved directly, without inventing an In Progress event. Internal notes remain separate from public replies.

## Built together

**Cao Chengwei, Han Bowen and Rongyi jointly designed and developed this system. All three members contributed equally.**

| Member | Student ID | Team role | Contribution |
| :--- | :--- | :--- | :--- |
| **Cao Chengwei** | USM202308634 | Team leader | Equal |
| **Han Bowen** | USM202308717 | Team member | Equal |
| **Rongyi** | USM202308900 | Team member | Equal |

<sub>The team leader designation reflects coordination; all three members receive equal contribution credit.</sub>

## Run it locally

<details>
<summary><strong>Interface preview</strong></summary>

```bash
git clone https://github.com/JavierVII/CMT322_AS.git
cd CMT322_AS/cmt322ass1/website
node server.mjs
```

Open **http://localhost:3220/**. This previews the interface; real authentication and database-backed workflows require the complete server setup.

</details>

<details>
<summary><strong>Complete application</strong></summary>

```bash
cd CMT322_AS/cmt322ass1/hosting
npm run install:ci
node scripts/sync-portal.mjs
npm run dev -- --port 3221 --hostname 127.0.0.1
```

Open **http://127.0.0.1:3221/**. Configure Supabase, local D1 migrations and environment variables before testing authentication or persistence. Start with `cmt322ass1/hosting/.dev.vars.example`.

After editing `website/`, run the sync command from `hosting/`, then `npm run build`. Configuration, migration and test instructions are in the [developer guide](DEVELOPMENT.md).

</details>

## Under the hood

<details>
<summary><strong>Architecture, security and repository structure</strong></summary>

| Layer | Implementation |
| :--- | :--- |
| Interface | HTML, CSS and native JavaScript |
| Server | Vinext routes running in a Cloudflare Worker |
| Identity | Supabase Auth · email/password, verification codes and Google OAuth |
| Persistence | D1 · profiles, feedback, content, audit events and application sessions |
| Maps | MapLibre · archived OpenStreetMap road-network geometry |

The server checks user/admin permissions on each protected request. Input validation, parameterized queries, escaped output and same-origin write checks protect the data flow. Normal sessions use secure HttpOnly cookies, a 30-minute idle timeout and a seven-day hard limit.

`website/` holds editable pages, business modules and tests. `hosting/` holds the complete build project, schema and migrations. GitHub stores the source; the live application is hosted on Sites. A GitHub push does not automatically deploy the website.

</details>

## Documentation & languages

This README is available in **English, Simplified Chinese and Bahasa Melayu**. The application itself supports **English, Bahasa Melayu, Simplified Chinese and Traditional Chinese**.

[Requirements](cmt322ass1/PRD-MutiaLine-Hub-V1.10.md) &nbsp; · &nbsp; [Verification records](cmt322ass1/website/docs/partb-security-2026-12-05/EVIDENCE-INDEX.md) &nbsp; · &nbsp; [Image & data sources](cmt322ass1/website/assets/images/SOURCES.md)

<details>
<summary>About the information</summary>

An independent community project with illustrative construction scenarios and business information. Geographic sources have documented accuracy limits; the map is not a navigation service or a live government traffic feed.

</details>

---

<p align="center"><sub>Made together for a more connected Penang.</sub></p>
