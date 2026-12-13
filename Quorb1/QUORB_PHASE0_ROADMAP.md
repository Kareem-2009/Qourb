# QUORB Phase 0 Roadmap

## Baseline

- Authentication, account, cart, order, invoice, store, reel, notification, and delivery APIs exist.
- Phase 0/1/2 QA suites pass in isolated SQLite databases.
- Build passes.
- Lint passes with warnings.
- Production and backup fingerprints are unchanged.

## Phase 0 findings

1. Secure cookies need to be enabled explicitly behind HTTPS.
2. Authentication and order mutation routes need rate limiting.
3. Password-reset workflow is not implementable without an approved email/SMS provider.
4. Session revocation and password change exist, but reset recovery is missing.
5. Legacy and sample interfaces must not be presented as verified production functionality.

## Implemented in Phase 0 baseline

- Optional Secure cookie mode.
- Login/register/order rate limiting.
- QA assertions for Secure cookies and login abuse.

## Deferred dependencies

- Password reset: blocked by missing mail/SMS provider and credentials.
- Real-time GPS: blocked by browser/GPS and privacy-policy requirements.
- Real-money wallet: blocked by licensed provider and legal approval.
- Automatic PDF: optional enhancement; printable invoice is implemented.

## Next implementation priority

1. Complete account password reset when an approved provider is available.
2. Complete seller earnings and low-stock notification workflows.
3. Implement Q Coin ledger and reward rules.
4. Implement coupons and loyalty tiers.
5. Implement directory and business verification.
