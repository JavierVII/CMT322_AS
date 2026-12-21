# Public deployment — announcement list

- Site: https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site
- Existing public audience retained.
- Saved version: 24
- Source commit: c87387b9fbc7196feca6d5eaac1a2406a5b68c18
- Version ID: appgprj_6ad2fb2e9bb4819194d2aa6b223c23cf~appgver_959f48cac2d48191b84f6fa0588adc41
- Deployment ID: appgdep_6ad4e747ea28819183ece94f7c6da450
- Service result: succeeded, 2026-10-18T15:35:58.915851+00:00
- Archive: 106 runtime files plus hosting manifest (107 total), built from the pushed Sites source. The original GitHub repository was not committed or pushed.

## Verification performed

Seven public routes returned HTTP 200. Seven selected runtime assets, including the new announcement list CSS and changed JS, match local SHA-256 hashes. Announcement HTML matches application source apart from the recognized CDN-injected script. See public-check.json.

The public in-app browser filtered road closures to S07, opened DA01 using the keyboard, and confirmed the existing map link keeps demo/S07/DEMO-S07/DA01 and feedback keeps demo/S07. Escape closed the modal. Filters were restored to all, viewport override reset, and the public list left open for the user. Screenshot: public.png.

Four-language responsive coverage and actual local map/feedback navigation are recorded in ACCEPTANCE.md. Public smoke checking is not a separate full four-language or full-site functional regression.
