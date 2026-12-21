# Original photos and announcement posters

Date: 2026-10-24

The latest instruction preserves the three original community photos and adds the three newest announcement posters to the same homepage carousel. The removed announcement list remains removed.

## Implementation

- Order: `community-1`, `community-2`, `community-3`, then announcements selected by the existing newest-first ordering (currently `DA01`, `DA02`, `DA03`). A fresh page starts on `community-1`.
- Original photo slides are non-interactive. Poster slides retain their announcement detail links and `source=demo` context.
- Photos hold for five seconds; posters hold for nine seconds. Existing pause, focus/hover suspension, reduced-motion behavior and language-change state preservation remain.
- Six 44px dot controls identify the slides. Four-language control copy refers to a mixed slideshow and derives the status total from the actual slide count. “All announcements” occupies its own control row.
- Desktop photos retain their original full images. On mobile, the existing 398×509 PNGs are centered at 145% width and clipped inside the same 800:1000 slot used by posters. The shared brand copy remains below this slot, so slide type does not alter the layout height. Original image files are unchanged.

## Checks performed

- `node --check assets/js/home.js` and `node --check assets/js/home-motion.js`: passed.
- One-off Node logic checks using simulated DOM/event/timer objects: initial photo, five/nine-second holds, six-slide wraparound, manual pause/play, inactive-slide `inert`, dynamic status count, and preserving the current slide across a language remount passed.
- File checks found all six original desktop/mobile PNGs and all 24 poster SVG variants required by three notices × four languages × two sizes.
- PNG alpha sampling found the earliest lower transparent edge at row 352 within the centered mobile crop for all three original photos. The 145% treatment exposes approximately 343 source-image rows in the fixed slot, keeping the lower transparent cutout outside it.
- `node --test tests/navigation-context.test.mjs tests/demo-impact.test.mjs`: 10 tests passed, zero failures. These cover source-aware navigation and the existing demo-data relationships, not browser rendering.
- Both copies of `PRD-MutiaLine-Hub-V1.5.md` remain identical after normalizing line endings. They and `DESIGN.md` now append the six-slide clarification; `assets/images/SOURCES.md` identifies the original photos as actively used again while preserving the earlier poster-only history.
- `git diff --check` for the edited tracked source/specification files: passed; Git emitted only its existing LF-to-CRLF conversion warning for `home.js`.

These checks are not browser or deployment verification. Actual mobile framing, six-control wrapping, layout stability across photo/poster transitions, four-language rendering and poster click-through still require the main agent's browser check. No public version was published by this implementation subtask.
