# Admin save-result focus regression

Date: 2026-10-25. Source: `E:/web/CMT322_AS/cmt322ass1/website`.

The root agent reported a real public-browser observation on a phone viewport: a newly created announcement showed `#notice-save-success`, but focus remained on BODY and Save was disabled. That observation is separate from the automated checks below.

## Change

Only the four admin controllers and their UI-state test were changed. Success and error results have a stable ID and `tabindex="-1"`. After a completed mutation redraw, focus can move to its success result, correct validation field, existing unknown-result retry, or error result. This occurs only for the current authorized workspace and request identity/sequence, while the document is visible and focus is otherwise on BODY/documentElement or absent.

The shared focus-render counter is captured after the initial saving redraw. A later redraw with a focused control invalidates automatic result focus, including controls without an ID that an intermediate list refresh removes. The existing request sequences, pending request payload/action identity, drafts, and identity cleanup remain in use. Asynchronous field errors no longer override the user's active language/search control.

## Executed validation

Working directory: `E:/web/CMT322_AS/cmt322ass1/website`

```powershell
node --test --test-reporter=tap tests/admin-ui-state.test.mjs tests/admin-return-context.test.mjs
```

Result: **60 tests passed, 0 failed, 0 skipped**, exit code 0. Raw output: `focus-regression.tap`.

Seven added runtime test groups execute the actual controllers against deterministic API/DOM fixtures. The DOM fixture replaces nodes on innerHTML updates, refuses focus on disabled/nonfocusable or absent nodes, and tracks activeElement. Coverage includes all four workspaces: success, unknown-result keyboard retry and exact payload reuse, conflict/rate failure, server field errors, preserving interface/content language and search focus, anonymous summary focus across list refresh, and late results after pagehide, access loss, identity change, hidden document, or module change.

An independent agent also reviewed these four controllers and the new tests without modifying them; it reported no additional P1/P2 issue within this fix scope.

## Final full-suite rerun after the fix

At root's request, the complete suite was then run again after the focus fix with Node v24.19.0:

```powershell
$env:MUTIALINE_AUTH_SDK_MODULE = 'file:///E:/web/sites/mutialine-hub/node_modules/@supabase/supabase-js/dist/index.mjs'
node --test --test-reporter=tap tests/*.test.mjs
```

Result: **361 tests passed, 0 failed, 0 skipped**, exit code 0. There are 359 top-level tests and 361 total including nested tests. Evidence: `final-full-tests.tap` and `execution-final.json`. Both actual installed Supabase SDK tests ran: cross-BFF PKCE handling and explicit signup/recovery OTP purpose preservation; they used mock HTTP, not real provider authentication.

`node --check` also passed individually for `assets/js/admin.js`, `assets/js/admin-announcements.js`, `assets/js/admin-businesses.js`, and `assets/js/admin-scenarios.js`. Static patch review found only the authorized focus-result changes: no endpoint, mutation payload, business state transition, request sequence, pending replay, or permission policy change.

The earlier `full-tests.tap` count of **354/354** remains the pre-fix baseline. This fix changed no API/backend implementation. No production browser, real provider authentication, database, deployment, or credentials were accessed by this reviewer. Root owns subsequent real-browser verification and deployment.
