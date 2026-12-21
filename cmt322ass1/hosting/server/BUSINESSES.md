# Business management API

Community businesses use the existing verified administrator session and same-origin write protections. Official source records remain read-only. Business changes never update feedback status or authentication configuration.

## Endpoints

- `GET /api/businesses` returns `{ok:true,businesses:[...]}` containing only active community businesses. Zero active records is a valid empty array; storage failure returns 503, never bundled fallback success.
- `GET /api/admin/businesses` returns `{ok:true,records:[...]}`, including archived records.
- `GET /api/admin/businesses/:id` returns `{ok:true,record,values,history}`.
- `POST /api/admin/businesses` creates a business with `{expectedUserId,actionId,values}`. The server derives `BU-<lowercase actionId>`; first success is 201, identical retries are 200.
- `POST /api/admin/businesses/:id` edits with `{expectedUserId,expectedVersion,actionId,values}`.
- `POST /api/admin/businesses/:id/delete` and `/restore` take `{expectedUserId,expectedVersion,actionId}`. All mutations return the same detail envelope.

Original DB01–DB08 IDs remain valid. New BU IDs use a canonical lowercase UUID; there is no eight-business limit. Administrator records include `deletedAt`, public records do not. Versions begin at zero for bundled records and one for newly created records. Audit entries include `version`, `timestamp`, `actor:{id,email}`, `actionId`, `changedFields`, and `operation:create|edit|delete|restore`. None of this private audit material is included in public responses.

## Editable values and trusted location

`assets/js/business-contract.js` is the shared contract. Exact scalar choices:

- `category`: `food`, `retail`, or `service`.
- `operatingStatus`: `operatingDuringWorks` or `temporarilyClosed`.
- `entranceId`: one of the immutable DB01–DB08 saved entrance keys.

Required text maps contain exactly `en`, `ms`, `zh-Hans`, and `zh-Hant`: `name` (120 Unicode code points), `openingHours` (300), `accessNote` (800), `locationDescription` (500). Text is trimmed, line endings normalized, and prohibited control characters rejected. Names in bundled data are converted into identical four-language brand strings. No automatic translation occurs.

The entrance registry is captured from bundled baseline data, independently of editable records. The API derives station, scenario, coordinates, entrance reference, OSM source evidence and geometry limitations from this registry. Clients cannot submit coordinates, source type, station ID, or verification claims. Renaming, moving or deleting the business that originally used an entrance does not remove or move that saved entrance. Multiple businesses may share a saved access point. Public records carry `entranceId` separately from business `id`.

## Concurrency and access

All administrator routes require a verified provider identity, current server UUID allowlist membership and an active application account. Every mutation compares `expectedUserId` with the current internal account ID before writing or replay; missing/mismatched IDs return `409 sessionChanged`. Password-recovery sessions remain restricted. Anonymous access is 401 and ordinary authenticated users are rejected with 403.

Writes require JSON, same origin and `X-MutiaLine-Request: 1`; content operations allow up to 65,536 bytes, lifecycle operations retain the 16,384-byte limit. Unknown request/value fields and invalid localized values return `400 validation` with dotted field paths in `errors`.

`business_overrides` and `business_events` store content/tombstones and audit together in one D1 transaction. Expected versions prevent silent overwrite (`409 versionConflict`, `currentVersion`). Stable action IDs bind actor, operation and normalized payload; changed reuse returns `409 actionConflict`. Identical retry returns the current record without repeating the old action. A lost response must be retried with the original operation, URL and payload.

Deletion is recoverable and never removes audit or saved entrance evidence. Bundled records receive explicit tombstones, preventing static fallback resurrection. Archived records cannot be edited (`archived`), deleting an archived record returns `alreadyDeleted`, and restoring an active record returns `notDeleted`. Restore retains all content and the original ID. No permanent deletion endpoint exists.

## Actual local verification

`node --test tests/businesses-api.test.mjs tests/announcements-api.test.mjs tests/admin-api.test.mjs tests/accounts-api.test.mjs` passed 83 tests on 2026-10-25, including 18 new business API tests. Business coverage includes four-language validation, exact entrance/source derivation, public privacy, CRUD and zero records, authorization/recovery restrictions, account changes, CSRF, concurrency/idempotency and transaction rollback. Tests use in-memory SQLite with simulated provider identity; they do not establish production OAuth, browser or deployment success.
