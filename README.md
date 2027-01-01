# RentalOps Toolkit

Open-source property-operations utilities for small landlords and rental operators, with EN/RU/UZ support.

[![CI](https://github.com/muzaffarr-uk/rentalops-toolkit/actions/workflows/ci.yml/badge.svg)](https://github.com/muzaffarr-uk/rentalops-toolkit/actions/workflows/ci.yml)

## Live demo

**Try it in your browser:** https://muzaffarr-uk.github.io/rentalops-toolkit/
— arrears calculator, lease end date, expense reconciliation and CSV
validation, in English, Russian and Uzbek. Synthetic data only; everything
runs locally in the page.

## Features

- Rent arrears calculation, with arrears ageing buckets (current / 1–30 / 31–60 / 61+ days)
- Lease end-date calculation
- Payment-row and payment-CSV validation with row-level errors
- Expense / petty-cash reconciliation with per-category totals
  ([guide](docs/expense-reconciliation.md))
- CSV import templates for payments and expenses ([`templates/`](templates/)),
  ready for Google Sheets / Excel
- EN/RU/UZ labels and locale-aware money formatting
- Synthetic examples only; no customer data, no network calls, no dependencies

## Quickstart

```bash
npm test       # run the test suite (Node 20+)
npm run demo   # synthetic worked example
```

```js
import { calculateArrears, leaseEndDate, reconcileExpenses } from './src/index.js';

calculateArrears([{ amount: 1200 }, { amount: 1200 }], [{ amount: 1800 }]);
// { charged: 2400, paid: 1800, arrears: 600, credit: 0 }

leaseEndDate('2027-01-01', 12); // '2027-12-31'

reconcileExpenses(
  [{ date: '2027-01-02', category: 'Repairs', amount: 45.50 }],
  { openingBalance: 50 },
).closingBalance; // 4.5
```

Not yet published to npm — clone the repository to use it.

## Roadmap

- v0.4: more spreadsheet import templates, API docs, RU/UZ guides
- v1.0: stable schemas, migration guide, security review

See [CHANGELOG.md](CHANGELOG.md) for release history.

Maintained by Scale / Rental ERP. Commercial Rental ERP remains separate.
