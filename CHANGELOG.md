# Changelog

All notable changes to RentalOps Toolkit are documented here.
Format follows Keep a Changelog; versions follow Semantic Versioning.

## [0.8.0] - 2027-01-02
### Added
- Deposit assessment (`src/deposit.js`): `assessDeposit` itemises
  deductions by fixed category (rent arrears deducted first), reports
  invalid rows instead of guessing, warns on deductions with no
  evidence recorded, and splits the outcome into refund due vs
  shortfall beyond the deposit — the refund never goes negative.
- `depositStatementCsv` statement export and
  `templates/deposit-deductions.csv` input template (synthetic rows).
- `englandDepositCap` helper: 5 weeks' rent under £50,000 annual rent,
  6 weeks at/above (England only, not legal advice).
- Guide `docs/deposit-guide.md` (EN with RU/UZ summaries).
- Tests: 35 (was 27).

## [0.7.0] - 2027-01-02
### Added
- Rent schedules (`src/schedule.js`): `generateRentSchedule` turns a
  start date, term and monthly rent into dated charges — due-day
  clamping for short months (31st → 28 Feb), optional pro-rated first
  month, invalid input reported instead of guessed.
- Part-payment allocation: `allocatePayments` applies payments to the
  oldest charge first with per-charge paid / part-paid / unpaid status,
  arrears and overpayment credit.
- Security automation: Dependabot (weekly GitHub Actions updates) and
  a CodeQL workflow (push, pull request, weekly scan).
- Russian and Uzbek quickstart guides (`docs/guide-ru.md`,
  `docs/guide-uz.md`) and an honest metrics snapshot
  (`docs/metrics.md`) — real counts only, no manufactured activity.
- Tests: 27 (was 21).

## [0.6.0] - 2027-01-01
### Added
- Community growth kit: `docs/community-growth.md` (legitimate-only
  plan, audit, cadence, seeded issues/discussions) and
  `docs/launch-copy.md` (ready-to-post drafts; nothing posted without
  owner approval). No fake followers/stars/comments, no spam.
- SEO/OG/Twitter meta, canonical, JSON-LD, `sitemap.xml`, `robots.txt`,
  social-preview asset (SVG + 1280x640 PNG) for GitHub/demo sharing.
- Issue templates (good first issue/feature/bug), discussion template,
  expanded CONTRIBUTING, README community CTAs.

## [0.5.0] - 2027-01-01
### Added
- Professional marketing landing page in the live demo: hero, capability
  grid with **Live now / In development / Coming soon** badges, six-step
  workflow, pricing (open source £0, hosted TBA), roadmap and FAQ.
  Unshipped capabilities are labelled, never claimed as live; no fake
  users, testimonials, ratings or revenue numbers.
- Screenshot-style product-preview assets in `docs/assets/`
  (dashboard, wallets, arrears, workflow) using synthetic data and
  labelled "Product preview".
- README marketing copy, capability/status tables, workflow, pricing
  and expanded roadmap.

## [0.4.0] - 2027-01-01
### Added
- Multi-currency wallets (`src/wallets.js`): cash / bank / card / e-wallet
  wallets in GBP, USD, EUR and UZS, movement ledger with cash /
  bank-transfer / card / direct-debit payment methods, balances derived
  from the ledger, totals converted to a base currency.
- Cross-wallet transfers with FX rate and fee, recording transfer-out,
  fee and transfer-in movements on both wallets.
- Bank-statement CSV import (`parseBankStatementCsv`, `importMovements`)
  with UK/ISO dates, money-in/out columns, row-level errors and
  de-duplication on re-import. Template: `templates/bank-statement.csv`.
- Simulated online-banking connection (`simulateBankConnection`) and
  production architecture notes (`docs/wallets-banking.md`): Open Banking
  consent via a regulated provider (TrueLayer/Plaid/GoCardless), never
  bank credentials. Demo links nothing and asks for no login.
- Live demo: wallets section with add-wallet, income/expense, transfer,
  ledger filters, simulated bank connect and statement import, EN/RU/UZ.

## [0.3.0] - 2027-01-01
### Added
- Live browser demo (`docs/index.html`, GitHub Pages): arrears calculator
  with ageing, lease end date, expense reconciliation and payment-CSV
  validation, with EN/RU/UZ language toggle. Synthetic data only.
- `reconcileExpenses(rows, { openingBalance })` — petty-cash/expense
  reconciliation with per-category totals, money in/out and closing balance.
  Invalid rows are reported by row number and excluded, never guessed.
- `validateExpenseCsv(csvText)` for CSV expense imports.
- `formatMoney(amount, currency, locale)` display helper (GBP/USD/UZS-ready).
- CSV import templates in `templates/` (payments, expenses) with synthetic
  example rows, usable in Google Sheets / Excel.
- Guide: `docs/expense-reconciliation.md`.
- npm packaging metadata (`exports`, `files`, `keywords`, `repository`).
  Package is not yet published to npm.

## [0.2.0] - 2027-01-01
### Added
- EN/RU/UZ labels.
- Arrears ageing report (current / 1-30 / 31-60 / 61+ day buckets).

## [0.1.0] - 2027-01-01
### Added
- Rent arrears calculation.
- Lease end-date calculation.
- Payment-row and payment-CSV validation.
- GitHub Actions CI running `npm test` on Node 20.
