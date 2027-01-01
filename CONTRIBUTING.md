# Contributing to RentalOps Toolkit

Welcome — small contributions are genuinely valued, especially RU/UZ
native-speaker reviews and landlord workflow feedback.

## Quick start
```bash
npm test       # Node 20+, zero dependencies
npm run demo
```
Demo is `docs/index.html` (static, synthetic data, runs locally).

## Good first issues
Look for the `good first issue` label. Examples: add a currency
(KZT/KGS/TJS) with tests, review RU/UZ labels, CSV export button,
dark-mode toggle, semicolon-delimited statement import, lease-renewal
helper. Comment on the issue before starting so work isn't duplicated.

## Rules
- Synthetic data only. Never submit customer, tenant, credential,
  bank or payment data.
- Honest status: label capabilities Live now / In development /
  Coming soon. Never claim unshipped features as live.
- No fake users, testimonials, stars or metrics in docs/PRs.
- Add/adjust tests for logic changes; run `npm test`.
- Keep zero runtime dependencies unless discussed in an issue first.

## Discussions
Questions and ideas: GitHub Discussions. Landlords: tell us how you
track cash vs bank rent today — that shapes the roadmap.
