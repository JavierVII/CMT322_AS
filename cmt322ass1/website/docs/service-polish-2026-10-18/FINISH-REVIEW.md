# Independent finish review

Date: 2026-10-18. Scope: the current local source after the service-polish repairs. This is an independent, read-only application review; the only file written by this reviewer is this record. It is not the formal course report or a claim of deployment.

## Decision

**No remaining release-blocking issue found in the reviewed source.** Three small issues identified during review were corrected by the implementation owners and reread before this conclusion. Browser interaction, layout and publication verification remain the main task's responsibility; this review does not substitute for those checks or guarantee an Excellent grade.

## Findings resolved during review

1. **P2 — Home map shortcut silently changed the selected information mode.** The newly neutral map introduction still linked to fixed `source=demo`. `home.js` now retains the current `source` in this shortcut, consistent with the other public-service links. The corrected URL was reread.
2. **P3 — Business source disclosure was nested in an unclosed button container.** `directory.js` now closes `.detail-map-links` before emitting `sourceNotes(item)`. This prevents the source disclosure from unintentionally becoming part of the action-row flex layout.
3. **P3 — English and Malay feedback help suggested a future recorded review.** The `fb.statusNote` “until a review is recorded” clause was removed in those locales. All four languages now say new records remain Submitted, without suggesting a working review mechanism.

## Review evidence

| Area | Source inspection result |
| --- | --- |
| R1: business access | Details reuse the linked scenario's four-language `vehicleAccess` and `pedestrianAccess`. Official records retain unknown-access wording instead of borrowing fictional routes. |
| R2: deep-link focus | A requested business is included in the expanded set; auto-open uses its visible summary. The shared close handler checks connection, hidden/inert ancestry, rendered rectangles and visibility, then falls back to a focusable list heading if focus cannot be restored. |
| R3: map disclosure state | Guide/source `open` values are read before rerender and restored independently. Summaries have stable IDs. Road-basis disclosure state is also retained per station. |
| R4: zoom semantics | MapLibre uses dedicated `zoomIn` and `zoomOut` strings in all four locales. Full-route fit retains its own action. |
| R5: layer targets | `.course-layers label` has a 44px minimum height; the reviewed responsive rule changes font size without reducing that height. Runtime size is for the main browser check. |
| R6: small text contrast | Relevant labels use `#526975`. Independent sRGB contrast calculation gives 5.20:1 on `#f2f3f4`, 5.78:1 on white, 4.89:1 on selected `#e4eef1`, and 5.16:1 on hover `#eef3f5`. This is a check of these opaque CSS pairs, not whole-site accessibility certification. |
| Feature linkage | Home service links retain mode; business links retain mode, station, scenario and business as applicable; feedback and tracking use the normalized navigation helper. User title, body and email are not inserted into those URLs. |
| Feedback boundary | Successful local storage precedes redirect. New submissions retain a single Submitted event. Later sample roles are presentation metadata for known sample history; local receipts explicitly deny institutional delivery. No login or administrative writer was introduced. |
| Source boundary | Sample and official collections remain separate. Compact mode/record labels remain visible; detailed source and geometry statements move into disclosures. S17 remains unlocated, and map-source/imagery/license notes are still available. |
| Documentation | The two current PRD copies were byte-equal when checked. `FEEDBACK-CONTRACT.md` describes v2/location/name snapshot, read-only v1, source-aware URLs and single-event local creation. `docs/ACCEPTANCE.md` explicitly marks the old five-zone/3D results as historical. |

An actual Node import/key comparison checked all four locales in six groups: merged UI dictionary **285 keys**, route **65**, course **56**, impact **40**, home services **13**, and stakeholder content **17**. No missing, empty or extra locale keys were found. This proves key structure only; it is not native-speaker language approval. An initial reviewer command used the wrong home-service export name; it was corrected to the actual `homeServiceText` export before the successful check and was not an application failure.

## Limits

This reviewer did not rerun the complete automated suite, drive shared browser tabs, inject browser-storage failures, reverify road geometry or current government publications, or publish the site. The main task should record its own executed browser, test and deployment results separately. Existing historical samples, route coordinates and geometry were inspected only for continued separation from the presentation changes, not independently recertified.

## Follow-up: hero text during immediate pause

The main task found a pre-existing runtime issue while inspecting public version 12: an immediate pause or keyboard focus on hero controls could stop the title reveal with low opacity and most text behind its mask. This reviewer then read the single `home-motion.js` delta; no browser result is claimed here.

`schedule()` now finishes the two finite headline animations when reduced motion, manual pause or control focus applies. The existing `stopClock()` still runs first, and `canPlay()` still prevents image advancement in those states. Visibility-only or offscreen pauses retain the existing pause/resume behavior. Explicit play still clears the focus suspension. A completed title is not restarted by resuming playback; the existing return-to-first-slide condition controls intentional replay. Disposal saves the completed animation time before cancellation, so a locale rerender does not reconstruct a half-revealed headline when the manually paused state is retained.

**No adverse side effect found in this bounded source review.** Completing only the text reveal resolves readability without defeating the paused image timer. The main task is separately checking immediate pause, image selection and locale changes at 375px and 1280px before the follow-up publication; this note does not preclaim those checks or version 13 deployment.
