# QUORB Changelog

## 2026-11-30

### Phase 0 — Foundation hardening

- Added optional `Secure` attribute to session and CSRF cookies through `QUORB_SECURE_COOKIES=true`.
- Added in-memory rate limits for login, registration, and order creation endpoints.
- Added a login-abuse QA assertion and QA secure-cookie assertion.
- No production database migration or data modification was performed.
- Production database and backup fingerprints remain unchanged.
- Added npm scripts: `test:phase0`, `test:phase1`, `test:phase2`.

#### Phase 0 validation

- Phase 0: PASS, 12 assertions.
- Phase 1: PASS, 63 assertions.
- Phase 2: PASS, 38 assertions.
- Build: PASS.
- Lint: PASS with 23 warnings and 0 errors.

