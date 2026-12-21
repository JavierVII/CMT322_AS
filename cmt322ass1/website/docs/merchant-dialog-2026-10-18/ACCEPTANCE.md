# Merchant detail dialog — 2026-10-18

## Change

The directory's merchant dialog now groups opening hours and station context beneath its name/status; entrance and location information lead directly into the primary map action and secondary feedback action. Vehicle and pedestrian route notes follow in two desktop columns, one column on mobile. The established blue buttons, fine dividers, rounded dialog and restrained arrow hover remain aligned with the reference visual system.

Only directory.js content structure and directory.css directory-dialog selectors changed at runtime. No new claims, coordinates, translations, backend, login, business data or feedback states. Existing native dialog lifecycle, four-language rendering, official source disclosure, map parameters and feedback parameters are retained. List layout remains as release 21. DESIGN.md and design.json record this refinement; no PRD business requirement changed.

## Executed

- JS syntax check passed.
- `node --test tests/data.test.mjs tests/navigation-context.test.mjs`: 13/13 passed.
- Impeccable layout scan on the modified JS/CSS: no findings.
- Docker rebuilt and local browser preview inspected.
- In-app browser: DB01 dialog at 1280/768/375 CSS px × en/ms/zh-Hans/zh-Hant. All 12 states retain the name, hours/station content and two actions. No horizontal overflow inside the dialog. Minimum action height measured 50px. See layout-checks.json.
- Desktop Chinese and mobile Malay screenshots inspected; no correction batch necessary. Independent source/screenshot reviewer returned ship; this was not an independent browser run.
- Tab from the bottom close button wraps to dialog-locale; Shift+Tab wraps back. Escape on the initial deep link restores focus to business-summary-DB01.
- DB04 shows temporarily closed and retains its no-entry wording. Top close restores business-open-DB04.
- Official PWCC at 375px in all four languages keeps access unverified, full long name, source disclosure open across language changes and official/S15 map-feedback parameters. Bottom close restores business-open-PLACE-PWCC.
- Mobile Malay scroll position 504px: toolbar top remains equal to dialog top (12px), with the close control visible. No nested scroll container introduced.
- Food + S07 filter remains DB01 after changing language within the dialog and closing; focus restores to business-open-DB01.
- Actually followed DB01 map action: street view, S07, DEMO-S07 and selected Canopy Coffee were displayed, retaining Malay. Followed selected business back to its dialog and then feedback: demo/S07 and Malay retained, title/description empty. No feedback submitted.
- No browser error logs at end of checked flow. See flow-checks.json.

## Limits

Scoped in-app-browser dialog verification only; not a complete six-page regression, multi-browser/physical-device test or native-language proofreading. Feedback storage behavior and map geometry were not modified. Public deployment and HTTP/hash verification are recorded separately.
