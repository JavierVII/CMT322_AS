# Directory filter refinement

The user identified an oversized four-column category strip and a cramped, unstyled station selector in the business directory. This refinement keeps the established MRT-reference page, brand, typography, header, illustration and business details.

The filter area now has compact category buttons with a blue selected state, a visibly labelled native station select, and an aligned results row. Desktop places the station control beside the category group. Below 1000px the controls stack; below 580px categories form two columns and the select fills the available width. Category targets are at least 48px and the select at least 52px. Native button/select behavior, visible focus, aria-pressed and result announcements remain available. Motion is limited to existing-style color transitions and removed for reduced-motion preference.

The implementation keeps the existing IDs, category values, station associations, filtering logic, expanded business state, source mode, URL handling, locale switching, business map links and feedback actions. No business facts, translations, geographic data, map behavior or project-page controls are changed by this refinement.

Files: `assets/js/directory.js`, `assets/css/directory.css`, `directory.html`. New CSS is scoped to `body[data-page="directory"]` and does not restyle the announcements or project pages.

`node --check assets/js/directory.js` completed successfully. Browser checks, responsive screenshots and public deployment must be recorded separately after they are actually run; this file does not establish those results.
