# Announcement detail dialog — 2026-10-18

## Scope

Unified announcement details with the merchant-dialog visual system: title/meta, grouped start/end/daily times, timezone, affected location and original body, primary map and secondary feedback actions, grouped access notes, roles and official source disclosure. Desktop dates use three columns; mobile uses two dates plus a full-width daily window. The existing list and shared dialog lifecycle are unchanged.

Runtime changes: announcements.html, assets/js/announcements.js, assets/js/info-strings.js (four-language affected-area label), and scoped assets/css/announcement-detail.css. The former dialog had map links only; this change adds a direct F4 feedback link. Existing known station associations are passed explicitly, zero-association official notices pass only source, and multistation records show a map/feedback pair per station. Original map notice/scenario/source parameters and official construction anchor are preserved. No guessed dates, stations, coordinates or live conditions were added. No new main page, feature, login or backend. New feedback remains Submitted only.

## Actual checks

- JS syntax checks passed for announcements.js and info-strings.js.
- `node --test tests/data.test.mjs tests/navigation-context.test.mjs`: 13/13 passed.
- Impeccable layout detector on modified announcement JS/CSS: no findings.
- Docker rebuilt and local preview checked.
- In-app browser DA01: 1280/768/375 CSS px × en/ms/zh-Hans/zh-Hant, 12 states. No dialog horizontal overflow; two actions at least 50px high; dates, title and three responsibility roles retained. layout-checks.json records DOM observations.
- Desktop Chinese/mobile Malay screenshots inspected. Independent screenshot/source reviewer returned ship, without claiming a separate browser run.
- Tab and Shift+Tab wrap between the bottom close control and language selector. Escape restores announcement-open-DA01. At mobile scrollTop 1151, toolbar remains at dialog top 12px.
- Road-closure/S07 filtering remains DA01 after changing the dialog language and closing; focus returns to the original button.
- DA01 map action actually opens street view with S07, DEMO-S07 and notice DA01. Following its related announcement and feedback action retains demo/S07 and Malay; title/description remain empty.
- EIA-SEG2-ACCESS at 375px across all four languages retains missing-date text, planning-only evidence, open source disclosure and three separate station groups. Its S30 map action actually selects S30 and retains official/notice parameters. All three feedback actions were followed separately: S19, S30 and S31 are preselected correctly, with no title/body content prefilled.
- TA01571 has no associated station. Its map action has no station argument and opens the official construction record without fabricating a notice association. The map's pre-existing default selected station is S19; the record still states that it is not located to a station. Its feedback action passes only source=official and leaves location/title/description empty.
- DA02 retains Planned, DA04 retains Completed and historical-arrangement wording. TA01469 retains the original expired-window notice and overnight 22:00–05:00 period. No horizontal overflow for these 375px fixtures.
- No browser error logs at the end of the checked flows. flow-checks.json records the observations. One test navigation used a nonexistent exact reverse-link selector on the official map; the check continued by reopening the known notice URL, not by modifying the application.

## Limits

Scoped in-app-browser dialog verification, not a full six-page regression, multiple browser engines, physical phones or native-language proofreading. No feedback submitted. Data/route geometry and feedback persistence were not modified. DESIGN.md/design.json and both current PRD copies record the direct-feedback contract; deployment is recorded separately.
