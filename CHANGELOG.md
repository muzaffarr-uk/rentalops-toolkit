# Changelog

All notable changes to RentalOps Toolkit are documented here.
Format follows Keep a Changelog; versions follow Semantic Versioning.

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
