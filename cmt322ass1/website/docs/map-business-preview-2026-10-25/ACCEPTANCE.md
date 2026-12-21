# Map business preview — 2026-10-25

Scope: replace immediate map-business navigation with a shared preview. Circle and label, fallback road sketch, and keyboard-accessible business list open the same current-data card. Only the explicit details link enters the existing directory detail. Four languages and source/business/station associations remain. No database or geometry changes; retained test records are untouched.

## Executed checks

- `node --check` on the changed JavaScript entry points: passed.
- `node --test --test-reporter=dot tests/*.test.mjs`: 380 passing dots, no failures; raw output in `tests.txt`.
- New preview tests exercise all four translations, escaping, closed status, shared-entrance choices, hover versus click, focus restoration, outside/Escape dismissal, updated/deleted records, viewport bounds, and cleanup. Geographic tests exercise actual registered callbacks, marker/label priority and duplicate-event protection, touch behavior, live anchors, and disposal.
- Local in-app browser: S07 real-map circle click opened Canopy Coffee without navigation. Fixed card switched through en/ms/zh-Hans/zh-Hant. Paper & Thread list entry opened via Enter, Escape closed it, and details opened the correct DB02 directory detail with map and feedback links.
- Local 375 × 812 viewport override (360px layout viewport with scrollbar): card stayed inside viewport; no page horizontal overflow. Fallback SVG DB01 opened the card; hiding construction information closed it.
- One Impeccable detector pass reviewed the changed files. It reported advisory design-token differences including existing map CSS and the compact preview type/color sizes; no broad restyling was introduced. Visual check retained the existing blue/teal/white component style.

## Limits

This browser check used the in-app browser. No new standalone Chrome/Edge/Firefox or physical-phone pass. Hover event behavior is covered by automatic callback tests; actual mouse traversal from marker to card was not separately exercised because the available UI automation did not expose a hover action. No new auth, admin CRUD, or feedback submission was needed for this UI-only change.

Publication and post-deploy results are recorded separately in DEPLOYMENT.md.
