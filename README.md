# RentalOps Toolkit

Open-source property-operations utilities for small landlords and rental operators, with EN/RU/UZ support.

[![CI](https://github.com/muzaffarr-uk/rentalops-toolkit/actions/workflows/ci.yml/badge.svg)](https://github.com/muzaffarr-uk/rentalops-toolkit/actions/workflows/ci.yml)

## Live demo

**Try it in your browser:** https://muzaffarr-uk.github.io/rentalops-toolkit/
— arrears calculator, lease end date, expense reconciliation, CSV
validation and multi-currency wallets (GBP/USD/EUR/UZS) with cross-wallet
transfers and bank-statement import, in English, Russian and Uzbek. Synthetic data only; everything
runs locally in the page.

## Features

- Rent arrears calculation, with arrears ageing buckets (current / 1–30 / 31–60 / 61+ days)
- Lease end-date calculation
- Payment-row and payment-CSV validation with row-level errors
- Expense / petty-cash reconciliation with per-category totals
  ([guide](docs/expense-reconciliation.md))
- CSV import templates for payments and expenses ([`templates/`](templates/)),
  ready for Google Sheets / Excel
- Multi-currency wallets (cash / bank / card / e-wallet in GBP, USD, EUR,
  UZS) with a movement ledger and cash / bank-transfer / card payment
  methods ([guide](docs/wallets-banking.md))
- Cross-wallet transfers with FX rate and fee, recording both movements
- Bank-statement CSV import into a wallet with de-duplication
  ([`templates/bank-statement.csv`](templates/bank-statement.csv));
  online-banking link is simulated in the demo — production uses Open
  Banking consent via a regulated provider, never bank passwords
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

```js
import { createWallet, transferBetweenWallets, summariseWallets } from './src/index.js';

const gbp = createWallet({ name: 'Demo GBP Bank', type: 'bank', currency: 'GBP', openingBalance: 1000 }).wallet;
const usd = createWallet({ name: 'Demo USD Cash', type: 'cash', currency: 'USD', openingBalance: 200 }).wallet;
const transfer = transferBetweenWallets({ fromWallet: gbp, toWallet: usd, amount: 100, fxRate: 1.27, fee: 2.5, method: 'bank_transfer' });
transfer.convertedAmount; // 127 (USD); both movements + fee in transfer.movements
summariseWallets([gbp, usd], transfer.movements, { baseCurrency: 'GBP', fxRates: { GBP: 1, USD: 1.27 } }).totalInBase;
```

Not yet published to npm — clone the repository to use it.

## Roadmap

- v0.5: live FX-rate provider hook, API docs, RU/UZ guides
- v1.0: stable schemas, migration guide, security review

See [CHANGELOG.md](CHANGELOG.md) for release history.

Maintained by Scale / Rental ERP. Commercial Rental ERP remains separate.
