> 历史快照，2026-10-18 整合前。已由当前 website/PRODUCT.md 及 PRD V1.2 替代，不是现行需求，也不是本轮验收记录。

# MutiaLine Hub

<!-- impeccable:product-schema 1 -->

## Platform

web

## Confirmed product scope

Source: team PRD V1.1, the two assignment documents in E:/web, and the user's 2026-10-17 instruction to apply the extracted Mutiara Line site's design. These already settle the audience, stack and visual reference; this record does not introduce new product assumptions.

Residents, commuters and local businesses need construction notices, temporary pedestrian and vehicle access information, business entrances and a way to submit and look up demo feedback.

## Capabilities and constraints

Six pages: Home, Announcements, Impact Map, Business Directory, Submit Feedback, Track Status. Five functions, five sample impact zones, six sample announcements, eight sample businesses and four preset feedback histories. Native HTML/CSS/JavaScript. Core functions and the line schematic use local assets; the explicitly requested geographic views added on 2026-10-18 use online map, satellite and elevation services. English, Malay, Simplified Chinese and Traditional Chinese; switching language preserves task state. User-entered text stays in its original language.

New feedback is browser-local, stored only after validation, and starts at Submitted. No automatic progression, notification or actual institutional submission. Local preview origin: http://localhost:3220/.

## Brand commitments

The user explicitly requests the previously extracted MRT Mutiara Line website's visual components and motion. MutiaLine Hub keeps its own name and course-demo disclosure. Official imagery is visual reference, never evidence for the fictitious records. Do not replace the five-zone impact diagram with the real line's station map.

The user's further clarification on 2026-10-17 is to follow that reference UI directly and as completely as practical, replacing its logo with the project's identity. A hybrid interpretation or a palette-only adaptation no longer satisfies the confirmed direction. The existing six-page functions, four languages, sample labels and browser-local feedback contract remain required.

This clarification updates the previous visual specification: locally hosted PT Sans 400/700 now supplies Latin typography to match the reference, while Chinese characters retain system-font fallback. This replaces the earlier PRD's system-Latin-font convention for presentation; it is a documented change from the latest user direction, not a claim that the original PRD specified PT Sans. No runtime remote font service is introduced.

The user's latest MRT CORP reference establishes a bold italic wordmark: uppercase MUTIALINE, smaller HUB and original flowing arcs with two cable-bridge peaks. [PLUS's Penang Bridge section](https://www.plus.com.my/our-expressways/) provides the regional design reference. The curves are a project-specific interpretation, not an accurate bridge diagram or an official MRT CORP, PLUS or government emblem, and do not imply endorsement. This is a new visual requirement beyond the original PRD.

Navigation, the expanded mobile menu and the footer use the outlined SVG wordmark, exported from Barlow Condensed ExtraBold Italic 800. Barlow is an export asset and is not loaded as an additional webpage font. Dark surfaces use brand-logo-light.svg; the white menu uses brand-logo.svg. The 236 by 68px artwork displays at 200px wide, or 180px at <=767px; footer widths are 260px and 240px. The homepage brand title remains local Manrope 650 with -0.03em tracking. Body copy and functional links retain PT Sans with Chinese system-font fallback. Font sources and SIL Open Font License files remain in assets/fonts. The six-page scope, four languages, local assets and browser-local feedback contract remain unchanged.

The latest page-by-page direction uses distinct reference patterns: the official home's visible hero, panorama, wide window and two Related Topics cards, traffic notice layout, LRT category content, FAQ search surface and technical-page disclosures. Feedback and tracking are project functions adapted to those patterns; no equivalent official feedback workflow was found in the extracted pages. See `docs/full-reference-2026-10-17/REFERENCE-MAPPING.md`.

The homepage recheck removes the previously reproduced bento section: its source container and the Public Inspection related card are hidden at desktop, tablet and mobile breakpoints. Source DOM presence alone does not establish visible reference content. The current hero keeps its title and two-line statement in the 49% image cutout. The hero-followup and hero-actions blocks and their dedicated styles are removed. The hero contains only its title, images and carousel controls. The controls now follow the statement in normal flow inside hero-copy, outside the animated text masks, and align left at every size. Their top padding is 16px, or 12px on mobile, with the existing 44px targets. Desktop copy starts at a 40% top margin; mobile copy uses 92% and a 95% width, retaining the separate 398/509 image. Long localized copy can expand the shared grid row. The gap after the hero is 72px, or 56px on mobile; later section gaps remain 100px/64px. Map links remain in the panorama and home-map-feature sections below; shared navigation and footer links remain unchanged. Whole title blocks enter over 2 seconds, with the statement delayed 50ms; images follow a 5/5/4.5-second cycle and a 1500ms cubic-bezier(.76,0,.24,1) crossfade. Language changes preserve the active image, pause state, remaining interval and title progress. The panorama reveals its right-side copy on desktop hover or keyboard focus, while mobile and touch layouts show it continuously.

The latest navigation direction moves language switching into a separate pale bar above the blue navigation. The original portal tagline remains removed. EN, BM, 简体 and 繁體 buttons align right, keep full language names for assistive technology, and expose the selected state; each target is at least 52 by 44px. The bar remains in normal flow inside the header, with a 52px desktop height and 44px height at <=1024px, shifting the page imagery and content down. It scrolls away while the blue navigation keeps its existing fixed position. The six desktop page links align right. The former nav-language/site-locale select is removed, while mobile-menu and dialog selects remain available. Switching through the new buttons restores focus after rendering without scrolling. Overlay pages still position navigation at main-content top plus 24px. The map navigation follows the bar in normal flow; its scroll-threshold origin remains 0, and fixed-navigation padding replaces only the navigation height because the bar already occupies its own space.

The wide image is a static, working impact-map entry adapted from the reference's video-window layout; it does not claim to play the official video. The latest three announcements remain sorted by publication time, and all five functions remain reachable from the homepage: feedback uses the shared six-page navigation, mobile menu or footer. The two Related Topics entries lead to the directory and tracking, fading in over 1250ms with desktop delays of 500/800ms and compact-layout delays of 0/150ms. Two newly copied local reference images bring the asset inventory to 22. These describe the implementation and source mapping, not a browser-acceptance result.

The user explicitly selected keeping the functional 2D map and adding a switchable lightweight 3D overview. The default is 2D. The 3D view is an illustrative spatial index of the same five sample zones, using local geometry, shared selection and explicit camera controls; it is not a real terrain, station or engineering model. The 2D local diagram remains responsible for the three impact layers and business entrances.

The user's subsequent request adds a neighbourhood feel to that overview: schematic roads, sidewalks, crossings, varied-height buildings, storefronts and landscaping. The eight shop models use separate illustrative positions and the existing business-to-zone associations. They do not change the source 2D entrance coordinates or access instructions. Selecting an area highlights its shops; the associated shop entries lead to their existing written access guidance. Business status continues to come from the sample dataset, including B05's temporary closure.

## Evidence and open work

PRD and existing implementation are available. Test reports from 2026-10-16 are historical. Formal modelling diagrams, the <=10-page report, native-speaker language review and the student's own <=15-minute presentation remain separate deliverables. Specific Week 7 date and the meaning of the required user diagram need teacher clarification.

## Accessibility

Four languages, keyboard navigation, labelled focus-contained dialogs, visible errors, >=44px targets and readable contrast remain requirements. New animation adds reduced-motion support, playback control for loops and pausing when hidden/offscreen. Motion never changes a task's underlying status.

## 2026-10-18 confirmed extension

The latest user instruction adds a researched project introduction on Home and full-line exploration on the existing Impact Map page. The local schematic lists the 20 stations plus 2 provisional stations in the February 2026 official notice. Optional street and satellite/terrain views use MapLibre, OpenFreeMap, EOX and Mapzen; this explicitly supersedes the original local-SVG-only implementation constraint for those optional views. The default schematic and five-area impact exercise remain local. The earlier fictional 3D district is no longer exposed in the map UI.

The project introduction is always readable, superseding the historical hover-only panorama treatment above. The map guide is alongside the view controls. Twenty-one geographic reference positions are available; S17 remains unlocated. Legacy island planning points and two EIA points are labelled as approximate references, with datum uncertainty preserved. The connection lines are not final engineering geometry; real satellite terrain does not verify the planned route. The map has no user geolocation or Google Maps API key. See docs/real-map-2026-10-18/IMPLEMENTATION.md for runtime sources and acceptance boundaries.
