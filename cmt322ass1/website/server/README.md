# Account and feedback API integration

`feedback-api.js` exports `handleFeedbackRequest(request, env)`. The deployed adapter
must pass a D1-compatible `env.DB`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`,
and the server-side comma-separated `SUPABASE_ADMIN_UIDS` UUID allowlist.
An empty allowlist grants nobody admin access; removing a UUID takes effect on
the next request even if its old D1 role mirror says admin. Disabled D1 users are
also rejected. `ADMIN_EMAILS` and former Sites identity headers are ignored.
`env.FEEDBACK_RATE_SALT` is an optional server secret for IP-counter pseudonymization.
Install the official `@supabase/supabase-js` in the deployment project (adapter
tested against 2.118.0). It is dynamically imported only when auth is used.
Set `AUTH_GOOGLE_ENABLED=true` only after Google is configured. Set
`AUTH_EMAIL_ENABLED=false` until public SMTP and both OTP templates are configured.

Apply a schema migration generated from `schema.ts` before enabling the API.
`schema.sql` is the equivalent standalone schema used by the Node SQLite tests.
Requests never create or migrate tables.

## Authentication boundary

The BFF calls Supabase `getUser` and requires a confirmed email. Passwords, OTPs,
identity linking, OAuth state and PKCE exchanges belong to Supabase. The application
does not implement them itself or trust a client JWT payload/user metadata.
Supabase access/refresh tokens only use Secure, HttpOnly, SameSite=Lax cookies.
A separate random app session token has a seven-day hard expiry and is stored as a
SHA-256 digest in D1. Password-recovery sessions instead expire after ten minutes
and permit only reset-password, logout and limited session metadata. They are not
normal user or admin sessions; every other API request is rejected, including
anonymous feedback submission or credential lookup. Expiry destroys the recovery
session rather than promoting it or falling back to anonymous submission.
Logout revokes it before clearing cookies, even if upstream
logout is unavailable. Revocation performed outside this application may only be
observed when Supabase rejects an access or refresh token.

For loopback HTTP only, cookie names use `ml-local-`; production uses `__Host-ml-`
and Secure. Sessions never appear in frontend JS or URLs. Missing infrastructure
fails closed; a failed signed-in authentication check cannot turn a new submission
silently into an anonymous submission. Old request retries preserve original ownership.

Google starts at `/api/auth/google` and returns to fixed `/api/auth/callback`.
Supabase Redirect URLs must explicitly include that exact path for the production
origin and each intentional local preview origin. A ten-minute HttpOnly flow cookie
holds the allowed local destination/context, and the SDK PKCE verifier has the same
lifetime. The SDK storage adapter uses request-local memory for session/user and
per-flow index objects; only its legacy verifier key crosses requests. Callbacks
consume the flow and verifier. Login and callback destination paths are allowlisted.
Configure Confirm signup and Reset password email templates with `{{ .Token }}`:
verification uses type `email` for signup and `recovery` for password recovery.

All write/lookup calls require matching `Origin`, `Content-Type: application/json`,
and `X-MutiaLine-Request: 1`. Bodies are limited to 16 KiB. All API responses are
`Cache-Control: no-store`, with no CORS permission. Cloudflare's trusted
`cf-connecting-ip` header supplies the IP for a hashed, expiring rate counter;
missing IPs share a conservative bucket instead of bypassing the limiter.

## Public contract

- `POST /api/feedback`: existing validated fields plus `source`, `locale`, a UUID
  `requestId`, and a browser-generated 64-character lowercase hex `queryToken`.
  Returns `{ok:true,id,record}` after a committed write. The same request ID, token
  and normalized payload can be retried safely. Changed contents return
  `409 requestConflict`. The token is stored only as a SHA-256 digest.
- `POST /api/feedback/lookup`: `{id,queryToken}`. Missing/wrong credentials and
  missing records have the same `404 notFound` response. Credentials stay out of
  URLs. No email, actor, assignment or internal note is returned publicly.
- Record: `schemaVersion:3`, `sourceType:'remote'`, explicit `status` and `version`,
  ordinary feedback fields, server-generated station-name snapshot and timestamps,
  `source`, `locale`, `expectedReplyAt:null`, and public `history` entries containing
  only `{status,timestamp,publicReply}`. Internal-only note events are omitted.
- Creation starts with one `Submitted` event. No timer advances a record.
- Limits: 10 submission attempts/hour and 60 lookup attempts/15 minutes per
  IP-derived counter. `429 rateLimited` supplies `retryAfter` and `Retry-After`.

## Admin contract

- `GET /api/admin/session`: authenticated/authorized booleans, minimal user,
  and local sign-in/sign-out URLs. This aliases `/api/auth/session`.
  Anonymous requests get no record data.
- `GET /api/admin/feedback?status=&station=&source=&q=&page=`: records, total,
  page, pageSize=20 and counts. Counts apply source/station/query filters but not the
  selected status. Search is a literal title/ID substring, not a SQL pattern.
- `GET /api/admin/feedback/:id`: full detail. Admin records add email, assignment
  and full `history` audit entries with `actionId`, `version`, `previousStatus`,
  `internalNote`, `actor:{id,email,name:null}` and `assignedTo`.
- `POST /api/admin/feedback/:id/events`: UUID `actionId`, integer `expectedVersion`,
  required `expectedUserId` matching the verified internal administrator account,
  `status`, optional `publicReply`, `internalNote` and `assignedTo`. Reply/note max
  2000 codepoints. Assignment values: `''`, `project-team`, `contractor`,
  `administrator`; omission retains the current value.
  A missing or switched draft owner returns `409 sessionChanged` before writes or
  idempotent replay, including when another administrator logged in in a second tab.
- Transitions: Submitted → In Review → In Progress → Resolved; In Review may
  also go directly to Resolved for an answered consultation. Same-status updates
  require a non-empty note or reply. Resolved needs a public result and is read-only
  afterwards in this phase. A version conflict returns 409 without overwriting.
- State update and audit insertion are one transaction. Exact action retries do not
  duplicate events; altered reuse of the action ID returns `409 actionConflict`.

Stable errors use `{ok:false,error,...}`: `validation` (optionally `errors`),
`unauthenticated`, `forbidden`, `csrf`, `unsupportedMediaType`, `invalidJson`,
`bodyTooLarge`, `notFound`, `requestConflict`, `actionConflict`, `versionConflict`,
`transition`, `replyRequired`, `closed`, `rateLimited`, `methodNotAllowed`,
`unavailable`. Infrastructure errors do not leak SQL, credentials or user content.

## Public accounts

- `GET /api/auth/session`: `{ok,configured,authenticated,authorized,user,providers,
  signInUrl,signOutUrl}`. User projection is `{id,email,displayName,role,locale,
  stakeholders,profileComplete}`. No provider tokens or Supabase UID is exposed.
  In recovery it returns `authenticated:false,authorized:false,user:null,
  recoveryRequired:true,next:'/login?step=password'`; an expired recovery session
  is destroyed and exposes only anonymous metadata with `recoveryExpired:true`.
- `POST /api/auth/signup`: `{email,password,locale,source,returnTo}`. Passwords
  have 12–128 Unicode codepoints. Returns `{ok,step:'verify',email,retryAfter:60}`;
  it does not sign in or create a D1 user before verification. A provider that
  unexpectedly returns an immediate session fails with `verificationRequired`.
- `POST /api/auth/login`: same fields; `{ok,user,next}` after provider verification.
- `POST /api/auth/verify`: `{email,token,type:'signup'|'recovery',locale,source,
  returnTo}`. Accepts 6–10 digits; Supabase determines validity, expiry and replay.
  Returns `{ok,user,step:'complete'|'password',next}`.
  Recovery returns `user:null,recoveryRequired:true`, never a normal user profile.
  The endpoint also respects `AUTH_EMAIL_ENABLED=false`.
- `POST /api/auth/resend`: `{email,type:'signup',locale,source,returnTo}`;
  `POST /api/auth/recovery`: `{email,locale,source,returnTo}`. Both return generic
  verify/retry information. Sending has a per-email 60-second cooldown in addition
  to hashed IP/email attempt counters and the provider's own limits.
- `POST /api/auth/password`: `{password}`. Requires a recovery-verified app
  session less than ten minutes old, then revokes all this user's app sessions
  and requests provider global logout. Returns `{ok,next:'/login?reset=complete'}`.
- `POST /api/auth/logout`: `{}`; returns `{ok,next:'/'}` after local revocation.
- `GET /api/account/profile` and POST `{displayName,locale,stakeholders}` return
  `{ok,user}`. Names are 1–80 codepoints; stakeholders can be empty or a distinct
  subset of resident/commuter/visitor/business/customer/project-team/contractor/other.
  Profile fields never determine authorization; no email/password editing here.
- `GET /api/account/feedback?page=1`: `{ok,records,total,page,pageSize:20}`;
  `GET /api/account/feedback/:id`: `{ok,record}`. Only owned records and the same
  public projection as anonymous credential lookup are returned.
- `POST /api/account/feedback/claim`: `{id,queryToken}`. Atomically claims an
  unowned remote record with its existing private key. It never matches by email,
  moves another user's record or uploads old local records. Same-owner retries
  succeed; incorrect keys/missing/already-claimed records share `claimUnavailable`.
  Existing private keys remain valid for public lookup after claiming.

Additional stable auth errors include `authNotConfigured`, `invalidCredentials`,
`emailNotVerified`, `invalidOtp`, `verificationRequired`, `recoveryRequired`,
`sessionExpired`, and `claimUnavailable`. Callback URL error values are
`invalidCallback` or `oauthCancelled`. Raw provider errors are never returned.

## Verification

Run `node --test tests/accounts-api.test.mjs tests/admin-api.test.mjs` from the website directory. The tests use
real in-memory Node SQLite through a small D1-shaped adapter and cover rollback,
concurrent requests, credentials, ownership, authorization, OTP/recovery delegation,
cookie revocation, public/private projection and state transitions. The injectable
SDK factory is a server-owned testing function, not an HTTP parameter.
`tests/accounts-sdk.test.mjs` additionally runs the real installed SDK with a fake
provider transport when `MUTIALINE_AUTH_SDK_MODULE` points at its module file URL.
It checks actual PKCE storage/exchange and request-local session behavior.
These tests do not verify actual email delivery, live Google login, provider-side
identity linking, deployed cookies/proxy behavior, real D1 connectivity, browsers,
physical devices or four-language UI. Those require separate deployment evidence.
