# RentalOps Toolkit

## Every rent payment. Every wallet. Every currency. One clear picture.

**The rental operations command centre for landlords who are done with
spreadsheet chaos.** Arrears intelligence, multi-currency wallets,
cross-border transfers and reconciliation — live in your browser today,
with a full property platform in development. Open source (Apache-2.0),
zero dependencies, EN/RU/UZ.

[![CI](https://github.com/muzaffarr-uk/rentalops-toolkit/actions/workflows/ci.yml/badge.svg)](https://github.com/muzaffarr-uk/rentalops-toolkit/actions/workflows/ci.yml)

> **▶ Live demo:** https://muzaffarr-uk.github.io/rentalops-toolkit/
> Synthetic data only; everything runs locally in the page.

![RentalOps dashboard product preview](docs/assets/dashboard-preview.svg)
*Product preview with synthetic data — full dashboard in development.*

![Multi-currency wallets preview](docs/assets/wallets-preview.svg)
*Multi-currency wallets — live in the demo.*

![Arrears intelligence preview](docs/assets/arrears-preview.svg)
*Arrears ageing — live in the demo.*

![RentalOps workflow preview](docs/assets/workflow-preview.svg)
*Charge → collect → allocate → transfer → reconcile → report.*

## Why RentalOps?

Small landlords juggle part-payments, cash in one currency, bank transfers
in another, petty cash, repairs and lease dates across five different
places. RentalOps brings the money picture together: what was charged,
what actually arrived, which wallet it landed in, what it is worth in
your base currency, and who still owes what.

We oversell the vision and under-claim the present: **Live now** works
today, **In development** is being built, **Coming soon** is roadmap —
never presented as shipped. No invented customer counts, ratings,
testimonials or revenue claims.

## Capabilities

### ✅ Live now


- Rent arrears calculation, with arrears ageing buckets (current / 1–30 / 31–60 / 61+ days)
- Recurring rent schedules: dated monthly charges, due-day clamping
  for short months, optional pro-rated first month
- Part-payment allocation: payments cover the oldest charge first,
  with paid / part-paid / unpaid status per month and overpayment credit
- Lease end-date calculation
- Deposit assessment: itemised deductions (arrears first), evidence
  warnings, refund due / shortfall, statement CSV and an England
  deposit-cap check ([guide](docs/deposit-guide.md))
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


### 🚧 In development
- Properties, units, tenancies and tenant records
- Fees and invoicing on top of the live rent schedules and deposits
- Live Open Banking sync via a regulated provider (consent at your
  bank; never bank passwords) — demo connection today is simulated
- Live FX-rate feeds for wallet totals and transfers
- Arrears / income / expense / tax-ready reports with CSV, Sheets and
  Excel export
- Accounts, encrypted cloud sync and multi-device access
- Full command dashboard (preview above)

### 🔜 Coming soon
- Mobile app and tenant portal (balances, history, receipts)
- Smart rent, arrears, renewal and compliance reminders
- Maintenance tickets, contractor tracking and document vault
- E-sign tenancy agreements, notices and statements
- AI cash-flow forecasting, late-payment risk flags and EN/RU/UZ
  monthly summaries
- Google Sheets / accounting / payment-link integrations, webhooks,
  public API
- Teams, roles/permissions and white-label deployment

## Workflow

1. **Charge** — rent schedules with pro-rating *(live)*
2. **Collect** — cash / bank transfer / card into the right wallet *(live)*
3. **Allocate** — part-payments, arrears ageing, credit *(live)*
4. **Transfer** — cross-wallet/currency with FX and fees *(live)*
5. **Reconcile** — statement CSV import *(live)*; Open Banking sync
   *(in development)*
6. **Report** — base-currency totals *(live)*; accountant-ready reports
   *(in development)*

## Pricing

- **Open-source toolkit: £0** — Apache-2.0, live today.
- **Hosted RentalOps: TBA** — announced before launch, no commitment today.
- **Commercial Rental ERP:** separate Scale product; this toolkit is its
  open-source companion.

## Quickstart

```bash
npm test       # run the test suite (Node 20+)
npm run demo   # synthetic worked example
```

```js
import { calculateArrears, formatMoney, leaseEndDate, reconcileExpenses } from './src/index.js';

calculateArrears([{ amount: 1200 }, { amount: 1200 }], [{ amount: 1800 }]);
// { charged: 2400, paid: 1800, arrears: 600, credit: 0 }

leaseEndDate('2027-01-01', 12); // '2027-12-31'

formatMoney(1200, 'GBP', 'en-GB');    // '£1,200.00'
formatMoney(1200, 'EUR', 'en-GB');    // '€1,200.00'
formatMoney(1500000, 'UZS', 'en-GB'); // 'UZS\u00a01,500,000.00'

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

- **v0.8 (live):** deposit assessment — itemised deductions, evidence
  warnings, refund/shortfall, statement CSV, England cap check
- **v0.7:** rent schedules + part-payment allocation,
  Dependabot/CodeQL security automation, RU/UZ guides, metrics page
- **v0.6:** community/discoverability — SEO/OG, social preview, issue/discussion templates, launch kit
- **v0.5:** money core — arrears, wallets, transfers,
  reconciliation, CSV import, EN/RU/UZ marketing demo with previews
- **In development:** platform layer — properties/tenants, rent
  schedules, accounts & sync, live FX, Open Banking, reports/exports,
  dashboard, API docs
- **Coming soon:** operator suite — mobile/tenant portal, reminders,
  maintenance, e-sign, AI insights, integrations, teams, white label
- **v1.0:** stable schemas, migration guide, security review

See [CHANGELOG.md](CHANGELOG.md) for release history.

## Community

⭐ **Star the repo** if this helps you — it genuinely helps other
landlords find it. 💬 **Join Discussions** (once enabled): how do you
track cash vs bank rent today? 🐛 **Good first issues** are labelled
and scoped for first-time contributors, RU/UZ reviewers especially
welcome. See [community growth plan](docs/community-growth.md) and
[launch copy](docs/launch-copy.md).

Guides: [Русский](docs/guide-ru.md) · [O'zbekcha](docs/guide-uz.md) ·
[Metrics](docs/metrics.md) (real counts only).

Maintained by Scale / Rental ERP. Commercial Rental ERP remains separate.
