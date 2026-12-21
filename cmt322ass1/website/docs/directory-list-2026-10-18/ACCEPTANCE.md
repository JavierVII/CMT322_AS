# Directory business list refinement — 2026-10-18

## Scope

Grouped the business name and operating/access status, followed by category and station on a single metadata line. The expanded row prioritises entrance/access information and its compact details action; hours and location form a supporting column. Mobile uses one column. Retained the reference site's divider-and-chevron accordion language, existing filters, copy and all four translations.

Runtime changes: `assets/js/directory.js`, `assets/css/directory.css`. List-only detail styles are scoped to `#business-list`; the shared dialog retains hours/access/location order. Native details, stable heading/summary/action IDs, source context and map/feedback URLs remain. No new data, feature, backend, login, or feedback transition was introduced. DESIGN.md and its JSON preview were updated; the PRD's business requirements did not change.

## Executed verification

- `node --check assets/js/directory.js`: passed.
- `node --test tests/data.test.mjs tests/navigation-context.test.mjs`: 13/13 passed on the final code.
- Impeccable layout detector on directory JS/CSS: no findings.
- Docker image rebuilt and local preview served on port 3220.
- In-app browser: 1280, 768, 375 CSS px × en, ms, zh-Hans, zh-Hant = 12 list states. Eight rows, populated names/status/access labels, no document horizontal overflow, DB01 expansion retained, visible action height 44px. See `layout-checks.json`.
- Desktop Chinese and mobile Malay screenshots inspected together. One correction moved the action next to entrance text instead of leaving it below the taller supporting column. Final screenshots: `desktop.png`, `mobile.png`.
- Enter closes/reopens the native disclosure. Food + S07 stays on DB01 across four locales; service + S07 returns the existing empty state.
- DB01 dialog switches language, keeps its original field order and links; Escape restores focus to `business-open-DB01`.
- Official PWCC long name expanded at 375px across four locales without horizontal overflow. Access remains unverified; its map/feedback links retain official mode and S15.
- Actually followed DB01's map action: street view, selected S07 and Canopy Coffee, and the S07 scenario details were shown. Followed the selected merchant back to its detail dialog, then its feedback action: S07 preselected, demo source and Traditional Chinese retained, title/description empty. No feedback submitted.
- Browser error log empty at end of the checked flow. `flow-checks.json` records DOM results. Its empty `selectedScenario` array reflects a selector that did not match the scenario control; the displayed S07 selected control and scenario panel were checked in the browser accessibility tree instead.
- Independent reviewer inspected final screenshots and source and returned ship; did not run a separate browser session.

## Limits

This is scoped directory verification in the in-app browser, not a full six-page regression, cross-browser certification, physical-phone test or native-language proofreading. Data sources, map geometry, feedback persistence and submission behavior were not modified. Existing historical reports are not evidence of this run. Deployment is recorded separately.
