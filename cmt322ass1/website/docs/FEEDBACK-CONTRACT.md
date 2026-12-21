# Feedback module contract

Current specification: [PRD V1.3](../../PRD-MutiaLine-Hub-V1.3.md). Updated 2026-10-18 against `assets/js/feedback-store.js`, `locations.js`, `navigation-context.js`, `feedback.js` and `track.js`. This documents browser-local behaviour, not a remote API or institutional processing. Earlier new-write v1/zoneId wording is superseded; existing v1 records remain read-only.

## Inputs and validation

`validateFeedback(input, locationIds)` returns `{ valid, values, errors }`. It does not mutate input. `values` trims title, description and email; lengths count Unicode code points with `Array.from`.

| Field | Accepted value |
| --- | --- |
| `category` | `complaint`, `enquiry` or `suggestion` |
| `title` | 1–100 code points after trimming |
| `description` | 20–2,000 code points after trimming |
| `locationId` | An ID from supplied `locations`; production uses the 22 planned-station references |
| `email` | Blank, or at most 254 code points: ASCII local part, dotted domain, non-empty DNS labels (1–63 characters), no leading/trailing label hyphens |
| `consent` | Boolean `true` |

The station is the user's location association, not a verified works position. S17 can be a named reference while its coordinate remains unconfirmed. New input does not accept an old Z-area as a station. Email validation checks syntax only, never address existence. Malformed email values in stored records fail schema validation and remain intact.

Error fields are `category`, `title`, `description`, `locationId`, `email`, `consent`; their stable identifiers are `category`, `title`, `description`, `location`, `email`, `consent`. The UI translates them; the store returns no display prose.

## Store interface

`createFeedbackStore({ samples, locations, legacyLocationIds, storage?, crypto?, now? })` returns `{ submit, lookup }`. A location has an `id` and `name` object containing `en`, `ms`, `zh-Hans`, `zh-Hant`. Production uses `locations.js`; the legacy ID set contains original Z01–Z05 references. Optional dependencies support deterministic tests and failure simulation. Production resolves current-origin `localStorage`, `crypto.getRandomValues()` and the device clock inside failure-handled operations.

`submit(input)` returns `{ ok: true, id, record }` only after successful `setItem`. Failure returns `{ ok: false, error }`, with `errors` additionally present for `validation`. Identifiers are `validation`, `clockFailure`, `storageFailure`, `randomFailure`, `collision`. The chosen location's four-language name must also pass snapshot validation.

The page prevents repeated submission while saving. Validation preserves input and focuses the first invalid field; save failure preserves input and focuses its message. Success navigates to `track.html?source=<demo|official>&id=<ID>` and queries that ID. Parameter order is immaterial. A failed write never redirects or displays success.

`lookup(value)` trims and uppercases input. Success returns `{ ok: true, id, record }`; failure returns `{ ok: false, error, id }`:

| Error | Meaning |
| --- | --- |
| `empty` | No ID supplied |
| `invalid` | Wrong structure or invalid Gregorian calendar date |
| `notFound` | Valid ID, no sample and neither versioned local key exists |
| `storageFailure` | Browser storage could not be read |
| `corrupt` | Both versioned keys claim the ID, malformed JSON, prefix/schema mismatch or invalid stored structure |

Four fixed samples are checked first and remain queryable if storage is unavailable. Otherwise both exact v2 and v1 keys are read. A duplicate across versions is an error even if either record is valid; neither is silently preferred. Unknown IDs never substitute samples. Reading never deletes, repairs, migrates or overwrites stored bytes.

## IDs, new writes and legacy reads

IDs use `FB-YYYYMMDD-XXXXXXXX`: date in `Asia/Kuala_Lumpur`, suffix from four cryptographically generated random bytes formatted as eight uppercase hexadecimal characters. Candidates are checked against samples and both exact versioned keys, including malformed occupied data. At most five candidates are attempted before `collision`.

Each new record uses `mutialine.feedback.v2.<ID>`. Language preference remains `mutialine.locale.v1`, unrelated to the feedback schema version. No shared feedback array is rewritten and no other application's data is cleared.

The exact new-record shape is:

```js
{
  schemaVersion: 2,
  id, category, title, description, locationId,
  locationNameSnapshot: { en, ms, 'zh-Hans': simplified, 'zh-Hant': traditional },
  email: null, // or the validated optional address
  submittedAt, consentAcceptedAt, // canonical UTC ISO strings
  expectedReplyAt: null,
  history: [{ status: 'Submitted', timestamp: submittedAt,
              noteKey: 'history.submitted' }],
  sourceType: 'local'
}
```

`locationNameSnapshot` copies the catalogue name at creation, has exactly four locale keys, and contains trimmed strings of 1–160 code points. Display uses that saved name instead of retroactively replacing it after a catalogue rename. It does not verify the user's claim or the station coordinate.

Old `mutialine.feedback.v1.<ID>` values require `schemaVersion:1` and `zoneId` in place of v2 location fields. Their Z-area meaning remains unchanged. They are read-only; name similarity or proximity never justifies reassignment. Four fixed historical samples retain IDs, text, timestamps, note keys, status histories and original areas.

New submissions contain exactly one `Submitted` event; consent time equals submission time. Current status derives from the last history event, with no duplicate `currentStatus`. The strict reader permits a contiguous chronological prefix of `Submitted` → `In Review` → `In Progress` → `Resolved` with matching fixed note keys, but this site has no writer advancing a local record. Four prewritten samples show later stages.

The reader checks exact top-level shape, version for its prefix, ID/calendar/date consistency, enums and location references, text limits, v2 name snapshot, optional email, canonical ISO dates, consent ordering, nullable expected reply and ordered history/note keys. Invalid existing data produces `corrupt` and remains intact. Unknown schemas are not coerced.

## Navigation, language and truthful receipts

Results show ID, category, original title/description, saved location, submission date, expected reply and history; never email. User text is escaped as plain text. The navigation helper normalizes `source` to `demo` or `official` (default `demo`) and admits only needed `id`, `station`, `view` context. Generated URLs never carry title, body, email or identity. Queries normalize their own URL instead of copying arbitrary inbound parameters.

The feedback cross-link, successful redirect, query/refresh, map return, new-feedback and not-found submission links preserve source. Source is a browsing mode only: it is not stored in feedback, does not select a separate lookup database and never changes `sourceType:'local'` into an official record. Map returns use a known station when present; historical Z records are not mapped to real stations.

User-written text keeps its original language. Labels, errors, statuses and fixed history notes support English, Bahasa Melayu, simplified and traditional Chinese. Language switches preserve current inputs, errors, consent, query and displayed result. The locale choice persists across same-origin refresh/navigation; unsaved drafts are not promised to survive reload or navigation. Display dates use `Asia/Kuala_Lumpur`.

Public wording stays concise and task-focused. One readable statement beside required consent explains browser-only storage, no institutional delivery and avoidance of sensitive data; the optional email field explains that notifications are unavailable. Each local receipt confirms that the record is saved only in this browser and has not been sent to an institution. New records show only `Submitted`; later stages remain pending. Sample labels and recorded sample actors remain distinguishable from actual local events. The separate responsibility guide describes roles, not a receipt, assignment or proof of processing.

Changing browser, device or origin (protocol/host/port), clearing site data or ending private browsing can make records unavailable. There is no institutional submission, email notification, identity verification, cross-device synchronization, database, login, backend or automatic review.

## Verification scope

Store, v2/location, navigation-context and stakeholder-content tests cover their corresponding rules. Browser verification separately covers actual submission/redirect, refresh, mode-aware navigation, four-language state retention and error/focus behaviour. Counts, environments and pass/fail findings belong in dated acceptance records; this contract does not claim they have run. See the [acceptance index](ACCEPTANCE.md) and [current scope](service-polish-2026-10-18/CHANGE-SCOPE.md).
