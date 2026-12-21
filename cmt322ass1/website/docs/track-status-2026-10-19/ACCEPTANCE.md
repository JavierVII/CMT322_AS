# Tracking page refinement — 2026-10-19

## Scope

Tracking adopts the submission/announcement styling: flat surface, compact blue headings, 52px rounded query control, grouped status/title, ruled metadata, description and a compact progress timeline. The existing new-feedback link sits beside the query label. Desktop details/progress use a 1.2:1 split; at 1000px they stack. Timeline nodes are 32px and future stages have one pending label, with no duplicate paragraph or fabricated dates. Reference-record buttons use two divided columns, one below 767px. Responsibility and local-record disclosures follow in a compact two-column group, one below 767px.

Runtime files: track.html, assets/js/track.js, assets/css/track-status.css. New CSS is scoped to body[data-page="track"]. The already refined submission page, shared feedback.css, storage implementation and all business data are unchanged. Local v2 record links retain station/source; historical v1 areas are never mapped to real stations. New records remain Submitted only. DESIGN.md and design.json document the implementation; no change to the PRD business contract.

## Actual checks

- `node --check assets/js/track.js` passed.
- `node --test tests/store.test.mjs tests/navigation-context.test.mjs`: 34/34 passed, including schema/Unicode/status/source and storage-read/write failure contracts.
- Impeccable layout scan returned no findings before/after implementation.
- Docker rebuilt with the new page assets.
- In-app browser: complete four-event reference record at 375/768/1280 CSS pixels in en/ms/zh-Hans/zh-Hant. No page overflow or measured clipping in checked result/query/sample/support elements. ID, selected reference, current status, four event dates and both expanded disclosures survived locale switches. See layout-check.json.
- Desktop Chinese and mobile Malay screenshots inspected. Independent source/screenshot reviewer returned ship; it did not perform an additional browser run.
- Four reference buttons yielded Submitted/In Review/In Progress/Resolved with 1/2/3/4 dated events. Future stages have zero dates. All reference records retain Z01/Z02/Z03/Z05 and no station map link.
- Enter queries normalize leading/trailing spaces and lowercase IDs. Empty and invalid-calendar IDs focus feedback-id with validation; a confirmed absent ID yields notFound and focuses track-result. Its translated explanation/recovery link remained readable at 375px through all four languages.
- Two actual local submissions through the feedback form retained demo/official modes on their tracking URLs. IDs: FB-20261019-B59D81B7 and FB-20261019-059E61A1. Both retain original multiline text and S07; one event is Submitted, three stages are pending without dates/roles. Reload preserved state; four-language switching of the official-mode record preserved original text and Submitted status.
- The official-mode result's map action was followed: source=official and S07 retained, station-select=S07. Its new-feedback action was followed separately and retained official source. See flow-check.json.

## Limits

This is scoped in-app-browser UI verification, not a full-site, multiple-engine, physical-device or native-language review. Corrupt-record/storage failures were covered by existing unit tests, not browser fault injection. The two new test records exist only on localhost; no public or agency submission was performed. Original GitHub source was not committed/pushed. Deployment and public checks are documented separately after confirmation.
