# Anonymous feedback claim repair — 2026-10-27

## Root cause and change

The production account form contains an input named `id`. In a native HTMLFormElement, that named control shadows the form's `id` DOM property. The production browser confirmed `form.id` was the INPUT element and `form.id === 'claim-form'` was false. The save controller therefore skipped the claim request entirely.

The account controller now reads `form.getAttribute('id')` to select its action. The API payload still contains the feedback ID, private query key and original authenticated user ID. No database migration, ownership reassignment or permission change is needed. This implements the existing PRD V1.5 claim contract; it does not change requirements.

## Actual verification

- Regression first reproduced the bug (zero claim requests); it passes after the fix.
- 63/63 relevant automated checks pass, zero skips. Suites: account-ui-state, accounts-api, account-source-context, accounts-sdk, remote-feedback and public-feedback-lifecycle.
- Enabled the real installed Supabase SDK with a deterministic provider fixture. Enabled the exact Sites drizzle migration directory, rather than only the final schema.
- New database regressions exercise anonymous creation, fresh registration/OTP session, claim, owner list/detail, same-owner replay and original-key public lookup. Status, version and public history remain unchanged; foreign keys are valid.
- The in-app browser exercised the real account controller and HTTP API against a local in-memory SQLite database with a fixture identity. Correct-key claim succeeded separately in English, Malay, Simplified Chinese and Traditional Chinese. Switching language before submitting preserved the entered credentials. Each claim refreshed My feedback and cleared the form; all four records remained Submitted. An incorrect key was rejected without creating an association.
- Existing security regressions cover wrong keys, another account claiming an owned record, atomic competing claims, cross-tab identity changes and recovery-session restrictions.

Command environment:

```powershell
$env:MUTIALINE_MIGRATIONS_DIR='E:/web/sites/mutialine-hub/drizzle'
$env:MUTIALINE_AUTH_SDK_MODULE='file:///E:/web/sites/mutialine-hub/node_modules/@supabase/supabase-js/dist/index.cjs'
node --test tests/account-ui-state.test.mjs tests/accounts-api.test.mjs tests/account-source-context.test.mjs tests/accounts-sdk.test.mjs tests/remote-feedback.test.mjs tests/public-feedback-lifecycle.test.mjs
```

## Production

- Sites version: 52.
- Source commit: `e0e6e06f3adc951002d7b34c51dd19887e8261b4`.
- Deployment: `appgdep_6adf84d3c6608191af2f9eb12db0dd59`, succeeded.
- Environment revision 5 retained, including existing administrator UUIDs.
- URL: https://mutialine-hub.hanbowen9698397.chatgpt.site
- Published `/assets/js/account.js` returned HTTP 200; SHA-256 `5fae24617d1406b3bb685e5ae76ca83da2c03e0f6410861200fcbf3d470aeb0c` matches the local repaired file. The old `form.id` claim branch is absent. Reloaded production account page successfully; it correctly required sign-in.

## Verification limits

The browser had no authenticated production account in this round. After the user asked to proceed directly, no password was requested or changed. A successful claim through a real production login was therefore not exercised. Local browser evidence uses an explicitly mocked identity and must not be described as real Supabase end-to-end verification. No new email delivery/Google OAuth test, cross-browser matrix or physical-mobile test was performed. Existing production feedback, report screenshots' businesses/announcements and account ownership were not modified.

Local visual evidence: `local-claim-success.png` (test database, not production).
