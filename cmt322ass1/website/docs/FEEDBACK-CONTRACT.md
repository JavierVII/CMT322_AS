# Feedback module contract

Implementation: `assets/js/feedback-store.js`, used by `feedback.js` and `track.js`. This documents the actual Part A browser-local behavior; it is not a remote API or a promise of real processing.

## Inputs and validation

`validateFeedback(input, zoneIds)` returns `{ valid, values, errors }`. Validation does not mutate the input. `values` trims title, description and email; lengths count Unicode code points with `Array.from`.

| Field | Accepted value |
| --- | --- |
| `category` | `complaint`, `enquiry` or `suggestion` |
| `title` | 1–100 code points after trimming |
| `description` | 20–2,000 code points after trimming |
| `zoneId` | One of the supplied shared zone IDs (`Z01`–`Z05` currently) |
| `email` | Blank, or at most 254 code points: ASCII local part, dotted domain, non-empty DNS labels (1–63 characters), no leading/trailing label hyphens |
| `consent` | Boolean `true` |

This is a syntax check; it does not contact email servers or verify that an address exists. Older stored records containing malformed email addresses fail schema validation and are reported as corrupt; their stored bytes are preserved.

Validation error fields are `category`, `title`, `description`, `zoneId`, `email` and `consent`. Their stable message identifiers are respectively `category`, `title`, `description`, `zone`, `email` and `consent`. The interface translates them; the store returns no display prose.

## Store interface

`createFeedbackStore({ samples, zoneIds, storage?, crypto?, now? })` returns `{ submit, lookup }`. Optional dependencies support deterministic tests and browser failure simulation. Production uses the current origin's `localStorage`, `crypto.getRandomValues()` and the device clock.

`submit(input)` returns `{ ok: true, id, record }` only after a successful `setItem`. Failure returns `{ ok: false, error }`, with `errors` additionally present for `validation`. Failure identifiers are `validation`, `clockFailure`, `storageFailure`, `randomFailure` and `collision`.

The submit page disables repeated submission while saving. Validation focuses the first invalid field; save failure preserves entered values and focuses the failure message. Success navigates to `track.html?id=<ID>` and automatically queries that ID.

`lookup(value)` trims and uppercases the input. Success returns `{ ok: true, id, record }`. Failure returns `{ ok: false, error, id }` with one of:

| Error | Meaning |
| --- | --- |
| `empty` | No ID supplied |
| `invalid` | Wrong structure or invalid Gregorian calendar date |
| `notFound` | Valid ID, with no matching sample or local key |
| `storageFailure` | Browser storage could not be read |
| `corrupt` | Existing value is malformed JSON or fails schema validation |

Samples are checked first and remain queryable if browser storage is unavailable. An unknown ID never substitutes a sample. Reading never deletes, repairs or overwrites stored values.

## IDs and storage

IDs have the form `FB-YYYYMMDD-XXXXXXXX`: the date is taken in `Asia/Kuala_Lumpur`; the suffix is four cryptographically generated random bytes formatted as eight uppercase hexadecimal characters. A candidate is checked against samples and the exact local key, including malformed existing data. At most five candidates are attempted before `collision` is returned.

Each new record uses its own key, `mutialine.feedback.v1.<ID>`. The app does not rewrite a shared feedback array, clear other keys or enumerate and remove data. Language preference separately uses `mutialine.locale.v1`.

The schema has exactly these fields:

```js
{
  schemaVersion: 1,
  id, category, title, description, zoneId,
  email: null, // or the validated optional address
  submittedAt, consentAcceptedAt, // canonical UTC ISO strings
  expectedReplyAt: null,
  history: [{ status: 'Submitted', timestamp: submittedAt,
              noteKey: 'history.submitted' }],
  sourceType: 'local'
}
```

New submissions contain exactly the first history event, and consent time equals submission time. Current status is always derived from the final history event; there is no duplicate `currentStatus` field. The reader accepts a contiguous, chronological prefix of `Submitted` → `In Review` → `In Progress` → `Resolved`, with the corresponding fixed note keys. Part A has no writer that advances a local record's status. Four read-only sample records demonstrate those states.

The reader checks exact top-level shape, ID and date consistency, shared enums and zone references, text limits, optional email, canonical ISO dates, consent ordering, nullable expected reply, and ordered history/note keys. Invalid existing data produces `corrupt` and stays intact.

## Display, language and privacy

The track page displays the ID, category, original title and description, area, submission date, expected reply and history. It never displays the optional email. User text is escaped as plain text. URL parameters contain only IDs, never title, description or email.

User-written title and description stay in their original language. Fixed labels, errors, status and history notes support English, Bahasa Melayu, simplified Chinese and traditional Chinese. Switching language preserves form input, validation errors, query input and the displayed result. Display dates use `Asia/Kuala_Lumpur`.

Records remain only within this browser's current origin (protocol, host and port). Changing browser, device or origin, clearing site data or ending private browsing can make them unavailable. There is no institutional submission, email notification, identity verification, cross-device synchronization or automatic review. The form states these limits before its required consent checkbox.

## Verification scope

`tests/store.test.mjs` covers Unicode boundaries, required fields, ID/date rules, save/read behavior, separate keys, schema validation, collisions, storage refusal/corruption and sample histories. Browser checks separately cover the submission-to-tracking flow, refresh and state-preserving language changes. Actual execution results and environments belong in the acceptance record.
