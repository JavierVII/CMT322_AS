# GitHub source synchronization

Target: `https://github.com/JavierVII/CMT322_AS.git`, branch `main`.

This synchronization combines the editable website source, tests and documentation with the complete hosted Worker project at `cmt322ass1/hosting/`. Hosted source baseline: `208007245d32a1b16ad8f54af3ad6df4e7db7c49` (public version 54). The copied sync script now defaults to its sibling `../website/` directory. Root, website and hosting READMEs describe the unified application.

Validation performed for this synchronization:

- Full Node test suite: **431 passed, 0 failed, 0 skipped**, including the copied deployment migration chain and the actual installed Supabase SDK with mocked provider transport. This is not a new live OAuth or email test.
- `node scripts/sync-portal.mjs` completed from the copied hosting directory, followed by a successful production build. Build validation reused the existing locked dependency installation through an ignored local junction; a fresh remote `npm ci` was not executed.
- Source scan found no production passwords, private keys, OAuth client secrets, GitHub tokens, Supabase secret keys or raw JWTs. The three long credential-pattern matches are explicit SDK test fixtures, not production accounts.
- Environment files, local D1 databases, dependency directories, build output and tool caches are excluded. Only an environment example with placeholders is included. Original requirement documents and historical acceptance results remain available with their original scope.

The pre-sync remote `main` was `2c6461e3c0207d6c1a0b2d3649f49851e758fdd2`. A verified local Git bundle containing that history was saved outside the repository at `E:/web/CMT322_AS-before-sync.bundle` before preparing the overwrite.

The requested commit message is **Complete Part B enhancements for the assignment**. Remote push completion must be verified against the resulting local commit; this file records preparation and validation, not a preemptive claim that the push succeeded. This GitHub source update does not redeploy the live website or modify production data.
