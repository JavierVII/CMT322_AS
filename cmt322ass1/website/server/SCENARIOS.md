# Construction scenario metadata API

This API edits work schedules and descriptions for the five existing community scenarios. It does not create, delete or redraw scenarios. Official source material, railway reference positions, road vertices, entrance registry and geometry evidence remain unchanged.

## Endpoints and response shape

- `GET /api/scenarios` returns `{ok:true,scenarios:[...]}` in the fixed order DEMO-S07, DEMO-S08, DEMO-S09, DEMO-S19, DEMO-S20.
- `GET /api/admin/scenarios` returns `{ok:true,records:[...]}`.
- `GET /api/admin/scenarios/:id` and successful `POST` to that address return `{ok:true,record,values,history}`.
- The only write body is `{expectedUserId,expectedVersion,actionId,values}`. Collection POST, DELETE and lifecycle endpoints are unsupported. Unknown IDs return 404.

Unedited records have version 0 and updatedAt null. Each successful changed edit increments the version once. Private history includes version, timestamp, actor ID/email, actionId, changedFields and operation `edit`. Public records never contain private history or actor details.

## Editable values

`assets/js/scenario-contract.js` exports the shared IDs, states, field lists, limits, choices, baseline values and trusted immutable projection.

| Field | Validation |
| --- | --- |
| status | planned, inProgress, completed; explicitly selected, never inferred from the current date |
| impactStartAt, impactEndAt | Valid YYYY-MM-DD calendar dates; end is on or after start |
| expectedCompletionAt | Valid YYYY-MM-DD date, on or after impactStartAt; not forced to equal or follow the last impact date |
| dailyStart, dailyEnd | HH:mm; dailyEnd is later than dailyStart; no overnight intervals in this version |
| description | Required en/ms/zh-Hans/zh-Hant text, each at most 1500 Unicode code points |
| vehicleAccess, pedestrianAccess, businessAccess | Required four-language text, each at most 800 Unicode code points |

Unknown fields, extra locale keys, blank translations, prohibited control characters and excessive text are rejected. Text is trimmed and line endings normalized. `400 validation` errors use scalar or dotted locale field paths. An unchanged save returns `errors.values=unchanged` and does not add audit history.

The server derives `summary` from description, `roadAccess` from vehicleAccess, four-language `dailyWindow` as `HH:mm–HH:mm`, and `sourceWindow` as `YYYY-MM-DD – YYYY-MM-DD · HH:mm–HH:mm`.

## Fixed location and independently managed content

The saved baseline registry supplies sourceType, example, asOf, ID, stationId/stationIds, fixed name/title, locationText, all three geometry layers, roadNetwork, closedRoadName, geometryProvenance, sources and checkedOn. Clients cannot submit any of these fields. Original OSM node/way steps, source hash, geometry limitations and fictional-data claims survive edits unchanged. The registry returns independent clones.

The public projection omits obsolete bundled announcementIds/businessIds arrays. Public consumers derive these relationships from the current announcement and business records. The announcement API owns its own editable dates, titles and access descriptions; the business API owns its editable name, hours, access note and saved entrance choice. Neither API needs its independently edited content overwritten when a scenario changes. Public scenario panels and business-detail route explanations must read current scenario metadata through `/api/scenarios`.

## Authorization, concurrency and storage

Routes reuse verified Supabase identity, the current administrator UUID allowlist and active account checks. Recovery sessions remain restricted. Anonymous and ordinary users cannot access management routes. Writes require same origin, JSON and `X-MutiaLine-Request: 1`, with a 65,536-byte body limit.

Every write checks expectedUserId against the verified internal account ID before editing or replay (`409 sessionChanged` on mismatch or absence). expectedVersion protects against stale edits (`409 versionConflict` with currentVersion). A stable actionId binds normalized values, original expectedVersion and actor. Identical retries return the current saved record; changed reuse returns `409 actionConflict`. Unknown results must retry the same endpoint and payload.

`scenario_overrides` and `scenario_events` are written in one D1 batch transaction, with a unique event per scenario/version and per scenario/action. Initial overrides and later edits roll back if audit insertion fails. No fallback success is returned on database failure.

## Actual verification scope

The new `tests/scenarios-api.test.mjs` exercises the real handler with in-memory SQLite and simulated provider identity. Its 15 tests cover fixed IDs and provenance, aliases, localized validation, date/time ranges, permission/recovery/identity boundaries, forbidden writes and geometry input, idempotency/concurrency, audit rollback and independent announcement/business content preservation. Together with the existing business, announcement, administrator-feedback and account API suites, 98 tests passed on 2026-10-25.

An independent in-memory migration check applied the five existing migrations, inserted account/profile/session/stakeholder, feedback/event/rate-limit and DA06 v2/deleted AN v4/deleted BU v5 fixtures, then applied `0005_sharp_silver_samurai.sql`. All rows in the 11 prior tables remained byte-equivalent at the field level, foreign_key_check returned no violations, and the new scenario tables were initially empty. A scenario override and audit insert then succeeded without altering the old rows. Existing SQL migration hashes remained unchanged. These checks do not establish real browser authentication, production-row equality or deployment success.
