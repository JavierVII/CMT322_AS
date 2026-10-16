# MutiaLine Hub UI redesign and acceptance plan

Approved basis: the user explicitly authorized the 2026-10-16 UI-RESEARCH recommendations and full implementation. No new feature discovery or repeat approval is needed. The site is a student simulation for residents, commuters and small businesses affected by construction.

## Design contract

The identity is a useful local public-service portal: quiet white surfaces, a compact green masthead, legible notices and geographic information. Its distinctive content is the construction area, dates, access conditions and community businesses. Avoid generic marketing slogans, decorative numbered feature cards and arrows on every action. Keep the system font stack required by PRD, with careful Chinese fallbacks.

- Palette: white #ffffff, page #f5f7f6, ink #172f29, secondary #52645d, service green #09664f, amber #8b5b12. Borders #d4ded8. Error #a52925. Use opaque surfaces so actual text contrast is testable.
- Typography: system-ui / Segoe UI / Microsoft YaHei / PingFang SC; body, guidance, errors and meaningful descriptions >=16px; 1.6 body line-height; main titles 36px desktop / 28–32px mobile, section 24px, subsection 20px. Metadata may use 14px when it is not instructional prose.
- Layout: maximum 1200px, 32px desktop / 16px mobile page gutters; paragraphs generally <=75ch. Primary buttons/links/summary/labels >=44px hit area. Six navigation entries at >=768px; collapsible menu below that; language always in normal flow.
- Home: short project introduction and direct map/feedback actions; on desktop a real five-area overview. Latest three announcements visible much earlier on mobile. Five service links retained, with feedback/query clearly paired.
- Announcements: structured list with category, place, publication date and actual impact period. Preserve all six details and links.
- Directory: each business has an identity/status section and aligned hours/access information; desktop rows and mobile stacked sections. Preserve eight records and filters.
- Map: named schematic roads and B01 entrance, strong selected area, useful layer controls, accessible equivalent area list; details remain below map on phone.
- Feedback: readable single form column and quiet supporting explanation; inline errors and full consent. Query: primary query input, detailed result/timeline, quieter samples.
- Shared demo statement: compact visible statement that it is a course simulation and not live official information, with expandable detail; record sample labels remain; submission consent remains fully readable.

## Functional work

Repair email domain syntax with shared UI/store validation and adversarial examples. Preserve the existing v1 storage contract, crypto IDs, four languages, original text, failure states, no false success, and no external runtime dependencies. Improve dialog-local storage warning, metadata labels and focus/keyboard handling where needed.

## Implementation sequence

1. Skills installation and source backup (completed; this workspace has no Git repository, so the original assets and HTML are copied under before/).
2. Shared validation, copy, semantic page structures and design tokens.
3. Six-page CSS and map presentation.
4. First desktop/mobile visual review; batch fixes.
5. Unit/data tests, two-browser main and information regressions, independent adversarial tests, email regression, four-language/three-width rendered text and touch checks, representative screenshots, measured interaction readiness.
6. Update the acceptance matrix with actual evidence and remaining non-website grading dependencies. Open the running result for the user.

## Skill application

Installed frontend-design from anthropics/skills and web-design-guidelines from vercel-labs/agent-skills using the skill-installer helper. The approved research document fulfills the brainstorming design decision; this document records implementation detail. The requested outcome takes precedence over repeating approval gates. MYDS principles are adapted to the existing native, offline PRD; no framework, external fonts or third-party identity marks are introduced.

## Self-review

All six pages and five functions have specific scope. Existing data and selectors can remain stable for meaningful regression tests. No placeholder feature, backend, login, real dispatch or live construction claim is implied. “Excellent” is assessed against the website rubric; actual course marks also depend on the report and student demonstration.
