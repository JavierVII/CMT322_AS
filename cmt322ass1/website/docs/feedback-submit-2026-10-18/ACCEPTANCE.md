# Feedback submission refinement — 2026-10-18

## Scope

The submission page adopts the directory and announcement form treatment: compact headings, flat ruled groups, blue typography, white 52px native controls with 12px radii and select chevrons. Station and category now precede title/description/email. DOM order and first-error focus order agree. The description guidance and character count share a row when space allows. Consent, primary save action and the existing tracking link form the final group. The sidebar is narrower and compact; at 1100px it follows the form, and at 767px the two context fields stack with a full-width submit action.

Runtime files: feedback.html, assets/js/feedback.js, assets/js/feedback-strings.js and scoped assets/css/feedback-submit.css. The shared feedback.css and track implementation are unchanged. English/Malay station guidance no longer refers to a description above the control. Existing data, validation, Unicode counting, local-storage schema, source mode and Submitted-only behavior remain unchanged. No new login, backend, feature or primary page. DESIGN.md and design.json are synchronized separately; the PRD business contract is unchanged.

## Checks actually performed

- Syntax checks: feedback.js and feedback-strings.js passed.
- `node --test tests/store.test.mjs tests/navigation-context.test.mjs`: 34/34 passed. Includes refused storage writes, Unicode boundaries, invalid input, schema snapshots, source preservation and Submitted-only creation.
- Impeccable layout scan returned no findings before and after implementation.
- Docker rebuilt with the final submission stylesheet.
- In-app browser: 375/768/1280 CSS pixels × en/ms/zh-Hans/zh-Hant, with populated inputs, checked consent and toggled sidebar disclosures. No page overflow or measured horizontal clipping in checked fields/labels/actions. Station/category/title/description/consent, character count and disclosure state survived locale changes. See layout-check.json.
- Desktop Chinese and mobile Malay screenshots inspected. Independent read-only review covered source and upper-page screenshots. Error border specificity was corrected for text input/select/textarea, including hover; a final confirmation also verified red consent error text. See flow-check.json.
- A local demo/S07 feedback was submitted through the UI. The tracking URL retained demo and the generated ID, displayed the original content and S07, and showed one completed/current Submitted event with three pending steps. Reload and four-language switching retained that state.
- An actual official/S31 map feedback link was followed. It preselected S31 without prefilling title/description/category. Successful local save retained official source on the tracking URL and showed only Submitted. Browser back returned to an enabled submit control (BFCache use was not separately instrumented).
- S17 retained its coordinate-unverified guidance; an invalid station and a missing station remained unselected. Empty submit focused locationId, matching the new visible field order.
- Short description, invalid email and missing consent remained on the form, with preserved entered content and four-language errors. Final invalid controls and error paragraphs all have the intended error color.
- No browser error logs were observed during the checked flows. Two test records were created only on localhost: FB-20261018-2A39A1BC and FB-20261018-3E3F6F5A; no agency transmission or public feedback submission occurred.

## Limits

Scoped in-app-browser verification, not a full-site, multi-engine, physical-phone or native-language review. Storage refusal was checked by existing unit tests, not browser fault injection. No automatic status progression, email delivery or cross-device synchronization was added. No GitHub commit/push. Public verification and deployment metadata are recorded after service confirmation in DEPLOYMENT.md.
