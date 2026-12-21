# Announcement filters and list — 2026-10-18

## Change

The category controls and station select now use the directory's outlined pills and 52px native-select treatment. Controls stack below 1100px; categories use two columns below 580px. Announcement rows replace the oversized image cards with dividers and compact spacing. The left column groups category, status, publication date, title, location, summary and detail action. The right column groups start/end dates and the existing daily window; below 767px this follows the summary. No fixed minimum card height or mobile decorative bottom padding remains on this list.

Runtime files: announcements.html, assets/js/announcements.js, assets/css/announcement-list.css. All list styling is scoped to announcements; the shared homepage cards and existing announcement detail dialog are retained. Daily windows reuse existing four-language content and labels. Unknown official dates, unassigned stations and historical/planning evidence remain explicit. No data, station assignment, map geometry, feedback status or persistence changes. DESIGN.md and .impeccable/design.json are synchronized; this visual refinement does not change the PRD business contract.

## Actual validation

- `node --check assets/js/announcements.js` passed.
- `node --test tests/data.test.mjs tests/navigation-context.test.mjs`: 13/13 passed.
- Impeccable layout detector on announcement JS/CSS: no findings.
- Docker rebuilt successfully with the final CSS.
- In-app browser: default six-item list at 375/768/1280 CSS pixels in en/ms/zh-Hans/zh-Hant. Final 12 states have no page overflow or measured horizontal clipping in dates/category controls; see layout-final.json. Pre-adjustment observations are retained separately.
- Desktop Chinese and mobile Malay screenshots inspected. Independent read-only source/screenshot review identified the same desktop Chinese date wrap; a bounded correction changes desktop dates to label/value rows. Desktop confirmation screenshot shows whole dates. Mobile dates remain paired, daily window full width.
- S07/all yields DA01 and DA06. S07/progressUpdate yields 0 results; switching through all four locales retains both filters and localized recovery guidance. Choosing roadClosure recovers DA01.
- DA01 opens its existing detail dialog. Switching the dialog locale then pressing Escape retains filters and returns focus to announcement-open-DA01.
- DA01 map action was followed: source=demo, S07, DEMO-S07 and DA01 are present, street map selects S07. Feedback action was followed separately: source=demo and locationId=S07, no submission performed.
- Official mode has seven records; S07 has none; S19 has only EIA-SEG2-ACCESS. At 375px Malay, EIA retains unspecified publication/start/end/daily values and planning-only evidence without page overflow.
- EIA dialog exposes three map/feedback pairs for S19/S30/S31 with official source. TA01571 keyboard activation confirms its map and feedback links have no invented station. TA01469 retains the warning that the original period has passed without confirming road reopening. See flow-check.json.
- No browser error logs were observed at the end of these flows.

## Limits

This is a scoped in-app-browser list/filter and related-link check, not a new full-site, multiple-engine, physical-device, or native-language review. Feedback persistence and map rendering contracts were not changed. No GitHub commit or push was performed. Public publication is recorded in DEPLOYMENT.md after the service confirms it.
