> 历史V1.2快照，已由当前PRD V1.3及现行同名文档替代；不是本轮验收记录。

# MutiaLine Hub

<!-- impeccable:product-schema 1 -->

## Platform

web

## Confirmed product scope

Source: [team PRD V1.2](../PRD-MutiaLine-Hub-V1.2.md), the two assignment documents in E:/web, the user's confirmed official-site visual direction, and the 2026-10-18 instruction to integrate construction information into the researched full-line map. V1.1 and the original Word remain historical sources. The school did not require five fictitious places.

Residents, commuters and local businesses need construction notices, temporary pedestrian and vehicle access information, business entrances and a way to submit and look up demo feedback.

## Capabilities and constraints

Six pages: Home, Announcements, Impact Map, Business Directory, Submit Feedback, Track Status. Five functions: announcements, construction impact information, business directory, local feedback submission and lookup. Public announcements and commercial places use attributable sources. The five fictional zones are retired from public map, announcement, directory and new-feedback selection; their names remain only when reading historical feedback. Four explicitly labelled preset feedback histories remain for the state-lifecycle demonstration. Source completeness takes priority over filling a numerical quota. Native HTML/CSS/JavaScript. Core functions and the line schematic use local assets; the explicitly requested geographic views added on 2026-10-18 use online map, satellite and elevation services. English, Malay, Simplified Chinese and Traditional Chinese; switching language preserves task state. User-entered text stays in its original language.

New feedback is browser-local schemaVersion 2, keyed as mutialine.feedback.v2.<ID>, with a real station locationId and a four-language locationNameSnapshot. It is stored only after validation and starts at Submitted. Existing schemaVersion 1 records retain their original fictional zone and are read without rewriting or mapping to a station. A duplicate ID across both versions is treated as corrupt data rather than silently choosing a result. No automatic progression, notification or actual institutional submission. Local preview origin: http://localhost:3220/.

## Brand commitments

The user explicitly requests the previously extracted MRT Mutiara Line website's visual components and motion. MutiaLine Hub keeps its own name and course-demo disclosure. Official imagery is visual reference, never proof of a construction impact, an open business or an entrance. The full-line map now carries construction-information controls and details; a station diagram alone does not fulfil the impact-information function.

The user's further clarification on 2026-10-17 is to follow that reference UI directly and as completely as practical, replacing its logo with the project's identity. A hybrid interpretation or a palette-only adaptation no longer satisfies the confirmed direction. The existing six-page functions, four languages, sample labels and browser-local feedback contract remain required.

This clarification updates the previous visual specification: locally hosted PT Sans 400/700 now supplies Latin typography to match the reference, while Chinese characters retain system-font fallback. This replaces the earlier PRD's system-Latin-font convention for presentation; it is a documented change from the latest user direction, not a claim that the original PRD specified PT Sans. No runtime remote font service is introduced.

The user's latest MRT CORP reference establishes a bold italic wordmark: uppercase MUTIALINE, smaller HUB and original flowing arcs with two cable-bridge peaks. [PLUS's Penang Bridge section](https://www.plus.com.my/our-expressways/) provides the regional design reference. The curves are a project-specific interpretation, not an accurate bridge diagram or an official MRT CORP, PLUS or government emblem, and do not imply endorsement. This is a new visual requirement beyond the original PRD.

Navigation, the expanded mobile menu and the footer use the outlined SVG wordmark, exported from Barlow Condensed ExtraBold Italic 800. Barlow is an export asset and is not loaded as an additional webpage font. Dark surfaces use brand-logo-light.svg; the white menu uses brand-logo.svg. The 236 by 68px artwork displays at 200px wide, or 180px at <=767px; footer widths are 260px and 240px. The homepage brand title remains local Manrope 650 with -0.03em tracking. Body copy and functional links retain PT Sans with Chinese system-font fallback. Font sources and SIL Open Font License files remain in assets/fonts. The six-page scope, four languages, local assets and browser-local feedback contract remain unchanged.

The latest page-by-page direction uses distinct reference patterns: the official home's visible hero, panorama, wide window and two Related Topics cards, traffic notice layout, LRT category content, FAQ search surface and technical-page disclosures. Feedback and tracking are project functions adapted to those patterns; no equivalent official feedback workflow was found in the extracted pages. See `docs/full-reference-2026-10-17/REFERENCE-MAPPING.md`.

The homepage recheck removes the previously reproduced bento section: its source container and the Public Inspection related card are hidden at desktop, tablet and mobile breakpoints. Source DOM presence alone does not establish visible reference content. The current hero keeps its title and two-line statement in the 49% image cutout. The hero-followup and hero-actions blocks and their dedicated styles are removed. The hero contains only its title, images and carousel controls. The controls now follow the statement in normal flow inside hero-copy, outside the animated text masks, and align left at every size. Their top padding is 16px, or 12px on mobile, with the existing 44px targets. Desktop copy starts at a 40% top margin; mobile copy uses 92% and a 95% width, retaining the separate 398/509 image. Long localized copy can expand the shared grid row. The gap after the hero is 72px, or 56px on mobile; later section gaps remain 100px/64px. Map links remain in the panorama and home-map-feature sections below; shared navigation and footer links remain unchanged. Whole title blocks enter over 2 seconds, with the statement delayed 50ms; images follow a 5/5/4.5-second cycle and a 1500ms cubic-bezier(.76,0,.24,1) crossfade. Language changes preserve the active image, pause state, remaining interval and title progress. The panorama project introduction and its source link are now always visible; the older hover-only treatment was superseded on 2026-10-18.

The latest navigation direction moves language switching into a separate pale bar above the blue navigation. The original portal tagline remains removed. EN, BM, 简体 and 繁體 buttons align right, keep full language names for assistive technology, and expose the selected state; each target is at least 52 by 44px. The bar remains in normal flow inside the header, with a 52px desktop height and 44px height at <=1024px, shifting the page imagery and content down. It scrolls away while the blue navigation keeps its existing fixed position. The six desktop page links align right. The former nav-language/site-locale select is removed, while mobile-menu and dialog selects remain available. Switching through the new buttons restores focus after rendering without scrolling. Overlay pages still position navigation at main-content top plus 24px. The map navigation follows the bar in normal flow; its scroll-threshold origin remains 0, and fixed-navigation padding replaces only the navigation height because the bar already occupies its own space.

The wide image is a static, working impact-map entry adapted from the reference's video-window layout; it does not claim to play the official video. Up to three collected announcements are sorted by verified publication date, with undated records last, and all five functions remain reachable from the homepage: feedback uses the shared six-page navigation, mobile menu or footer. The two Related Topics entries lead to the directory and tracking, fading in over 1250ms with desktop delays of 500/800ms and compact-layout delays of 0/150ms. Two newly copied local reference images bring the asset inventory to 22. These describe the implementation and source mapping, not a browser-acceptance result.

The former five-zone 2D illustration and fictional 3D neighbourhood are retired from the current map page. Their historical design record is preserved in [the pre-integration product snapshot](docs/integrated-impact-2026-10-18/PRODUCT-BEFORE-INTEGRATION.md). Reintroducing these as real construction geometry would violate the current source requirements.

## Evidence and open work

The current PRD is V1.2. Public source records, uncertainty decisions and the changed acceptance contract are documented in docs/integrated-impact-2026-10-18/. Test reports from 2026-10-16 are historical. Formal modelling diagrams, the <=10-page report, native-speaker language review and the student's own <=15-minute presentation remain separate deliverables. Specific Week 7 date and the meaning of the required user diagram need teacher clarification.

## Accessibility

Four languages, keyboard navigation, labelled focus-contained dialogs, visible errors, >=44px targets and readable contrast remain requirements. New animation adds reduced-motion support, playback control for loops and pausing when hidden/offscreen. Motion never changes a task's underlying status.

## Integrated map and information contract (2026-10-18)

The existing Impact Map page presents the same 22-entry official station catalogue across a local schematic, optional street map and satellite/terrain view. There is no separate five-zone scope. Construction information has a visible toggle, type filter, station-related details and a separate list for notices without reliable station associations. Selection is retained across view and language changes. Notices without a station match remain readable; absence of a matched record never means no construction or safe access.

The 20 stations and 2 provisional stations come from the official catalogue. Twenty-one geographic reference positions are available; S17 remains unlocated. Older PEGIS points are not current surveyed positions. The mainland alignment is digitized from the official EIA map revised 2025-09-04; later 2025-12-19 engineering drawings have not been georeferenced. Its solid reference line and older dashed island station connections remain distinct; neither is called the latest engineering centreline. See docs/alignment-verification-2026-10-18/ for evidence and reproducible methods. Satellite imagery does not validate overlay precision.

Announcements and impact details share source records. Historical traffic windows are labelled, publication dates are not inferred from impact start dates, and planningOnly assessments are not displayed as current closures. stationIds is empty when the source has no reliable station association. geometry stays null for unverified construction boundaries, diversions, pedestrian paths, commercial locations and entrances. The UI must not invent a shape to make the map look populated.

The directory lists real commercial places with source-backed nearby-station associations. Its purpose is location and access information, not an endorsement or proof of operation. Unverified opening hours, operating status and temporary access are displayed as unknown; a source saying a venue is near a station does not establish that it is currently affected by construction.

Feedback can be associated with any catalogue station, including S17 as a named location without a map point. User text is unverified and remains original-language text. Old view=impact links open the integrated information; old zone=Zxx links do not silently map fictional geography onto real places. New feedback and history remain browser-local and never reach an actual agency.

Optional street and satellite/terrain views use local MapLibre with OpenFreeMap, EOX and Mapzen services. Attribution, EOX's non-commercial licence and geographic uncertainty labels remain visible. Offline users retain the local schematic, locally bundled source summaries and local workflows; online map and source-link failures are explained. No user geolocation, Google Maps API key, server database, runtime translation or cross-device feedback sync is added.

The detailed supersession and requirements mapping is in [REQUIREMENTS-CHANGE.md](docs/integrated-impact-2026-10-18/REQUIREMENTS-CHANGE.md). This product contract states intended and source-supported behaviour, not a test-pass claim; actual execution results belong in the round's acceptance record.
