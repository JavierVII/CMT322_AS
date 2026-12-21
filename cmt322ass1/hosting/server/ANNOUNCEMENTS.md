# Administrator announcement management

Editing was requested on 2026-10-24; creating, deleting and restoring community
announcements were added on 2026-10-25. Official source records remain read-only.
The six bundled notices are initial content, not a permanent minimum or maximum.
No operation changes saved map geometry or grants new roles. The authenticated
UUID allowlist, disabled-account checks and restricted recovery rules still apply.

## Endpoints

- `GET /api/announcements`: anonymous `{ok:true,announcements:[...]}` containing
  active bundled and newly created community notices. A successful empty array is
  valid. No deletion state, audit or account identity appears in this projection.
  Official records stay in their existing read-only dataset. Database failure is
  an error, never permission to repopulate the page with old bundled notices.
- `GET /api/admin/announcements`: administrator `{ok:true,records:[...]}` containing
  both active and deleted records. Each has `deletedAt:null` or its ISO timestamp.
- `GET /api/admin/announcements/:id`: administrator
  `{ok:true,record,values,history}`. `record` has the existing public shape plus
  `deletedAt`. Public records already include `version` and `updatedAt`. Unedited
  bundled records start at version `0`, timestamp null. New records start at `1`.
- `POST /api/admin/announcements`: administrator body
  `{expectedUserId,actionId,values}`. The server derives the ID as `AN-` followed by
  the lowercase UUID `actionId`; clients cannot supply an ID or version. The
  response is `{ok:true,record,values,history}`, status `201` on first creation and
  `200` on an identical retry. The UUID is an operation identifier, not a secret.
- `POST /api/admin/announcements/:id`: administrator body
  `{expectedVersion,expectedUserId,actionId,values}`; response has the same shape
  as the administrator detail. `expectedUserId` is the internal authenticated
  account ID, and `actionId` is a UUID retained during an uncertain-result retry.
- `POST /api/admin/announcements/:id/delete` and `.../:id/restore`: administrator
  body `{expectedVersion,expectedUserId,actionId}`, same detail response. Deletion
  is reversible: only the tombstone, version and update time change. It does not
  destroy the content or audit. Restoration reuses the original ID and preserves
  all content, including the original publication date.

All write requests retain same-origin, JSON content type and
`X-MutiaLine-Request: 1` requirements. Create/edit allow 65,536 bytes; delete,
restore and other existing endpoints retain the 16,384-byte limit. Missing or
different `expectedUserId` returns `409 sessionChanged` before any mutation.

## Editable values

`category`: `roadClosure`, `progressUpdate`, `officialStatement`.
`currentStatus`: `planned`, `inProgress`, `completed`.
`stationId`: `S07`, `S08`, `S09`, `S19`, `S20`.
`publishAt`, `impactStartAt`, `impactEndAt`: real calendar dates in `YYYY-MM-DD`,
with end not before start. `dailyStart`, `dailyEnd`: `HH:MM`, with end after start;
this release does not accept a single overnight period.

`title`, `summary`, `body`, `roadAccess`, `pedestrianAccess`, `businessAccess` each
require nonblank `en`, `ms`, `zh-Hans`, `zh-Hant` strings. Unicode code-point limits
are 120, 400, 1,500, 800, 800, 800 respectively. Unknown fields/locales and control
characters are rejected. Text is plain text; clients must escape it when rendering.

The server derives `stationIds`, `scenarioId`, `locationText`, `geometry`,
`geometryProvenance` and `roadNetwork` from the selected existing saved scenario.
It derives four-language `dailyWindow` and `sourceWindow` from the dates/times.
These are not editable coordinates or a claim that a real construction order was
issued. Editing a notice does not rewrite the underlying road-network scenario;
deleting a notice does not delete its station, scenario, businesses or feedback.

## Concurrency, identity and audit

An expected-version condition and immutable audit insertion share one D1 batch
transaction. Creation uses one deterministic ID and an insert-if-absent condition.
An audit failure rolls back the entire revision, including a new seed tombstone.
Repeating the same actor/action/operation/payload is idempotent, even after later
revisions. A successful retry returns current detail, which may be newer than the
retried operation. For example, retrying a previously successful create after
deletion returns its deleted record; it must not recreate or restore it. Retrying
a previous delete after restoration returns its now-active record without deleting
it again. Clients must use the returned state rather than infer it from the action.

`announcement_overrides` stores current values/revision/time/last action/deleted_at.
Deleting an untouched bundled notice inserts a complete tombstone row so static
seed content cannot reappear. There is no hard-delete endpoint.
`announcement_events` stores each revision's actor, timestamp, normalized values,
action hash, changed field paths and operation (`create`, `edit`, `delete`,
`restore`). Legacy events default to `edit`, and legacy edit hash serialization
is retained for compatible uncertain-result retries. Administrator history exposes
only `version`, `timestamp`, `actor:{id,email}`, `actionId`, `changedFields`,
`operation`; public responses expose none of these audit fields.

Errors: `400 validation` with `errors` by field path (for example
`title.zh-Hans`); `409 sessionChanged` for a switched draft owner;
`409 versionConflict` with `currentVersion`; `409 actionConflict` for reusing an
action with another payload, operation or actor; `409 archived` when editing a
deleted notice; `409 alreadyDeleted` for a new delete on a deleted notice;
`409 notDeleted` for a new restore on an active notice; standard `401`/`403`
authorization and `503 unavailable`. An unchanged edit returns
`400 validation/errors.values=unchanged` and creates no audit entry.

Migration `0002_slow_barracuda.sql` introduced editing. The appended
`0003_small_eternals.sql`, generated from `db/schema.ts`, only adds
`announcement_events.operation DEFAULT 'edit' NOT NULL` and nullable
`announcement_overrides.deleted_at`. Existing rows and migrations remain unchanged.
Deploy the new schema together with API and public readers; local static hosting
alone is not a database. Tests use an in-memory SQLite database with simulated
authentication; they do not establish successful live deployment or real login.
