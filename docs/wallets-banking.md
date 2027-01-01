# Wallets, multi-currency and online banking

RentalOps Toolkit v0.4 adds wallets: separate balances for cash, bank
accounts, cards and e-wallets, in GBP, USD, EUR and UZS, with a movement
ledger, cross-wallet transfers and bank-statement import.

**Synthetic data only.** The demo never asks for bank credentials, never
logs in to a bank and never moves real money. Everything runs locally.

## Concepts

- **Wallet** — `createWallet({ name, type, currency, openingBalance })`
  where `type` is `cash | bank | card | ewallet | other`.
- **Movement** — one signed ledger entry on a wallet:
  `income`, `expense`, `transfer_in`, `transfer_out`, `fee`, `adjustment`.
  Each movement records its **payment method**:
  `cash | bank_transfer | card | direct_debit | other`, plus category,
  description, date and source (`manual`, `bank_statement_csv`, …).
- **Balance** — `walletBalance(wallet, movements)` = opening balance +
  signed movements. Balances are always derived from the ledger, never
  stored separately, so the movement history explains every number.
- **FX conversion** — rates are quoted as units per 1 unit of base
  currency, e.g. base GBP `{ GBP: 1, USD: 1.27, EUR: 1.17, UZS: 16200 }`.
  `convertAmount(amount, from, to, rates)` and
  `summariseWallets(wallets, movements, { baseCurrency, fxRates })` give
  per-wallet balances and a total converted to the base currency.
  Demo rates are illustrative — a production build should fetch live rates
  from a rates provider and record the rate used on each transfer.
- **Cross-wallet transfer** —
  `transferBetweenWallets({ fromWallet, toWallet, amount, fxRate, fee, method })`
  records both sides: `transfer_out` (+ optional `fee`) on the source
  wallet and `transfer_in` of `amount × fxRate` on the destination wallet,
  each pointing at the counterparty wallet. Same-currency transfers force
  FX = 1; cross-currency transfers require an explicit positive rate.

## Linking online banking (production architecture)

There is **no safe way** for an app to log in to a user's bank with their
username/password, and RentalOps will never do that. A real link uses
**Open Banking / account-aggregation providers** — e.g. TrueLayer, Plaid,
GoCardless Bank Account Data or Yapily:

1. User chooses their bank in the app and is redirected to the bank's (or
   provider's) consent screen.
2. User authenticates **with their bank directly** (OAuth-style consent).
   The app never sees or stores bank credentials.
3. The provider returns a scoped, revocable access token for read-only
   account and transaction data. Tokens live server-side, encrypted.
4. The app syncs balances and transactions into the chosen wallet,
   de-duplicating by provider transaction id (`importMovements` does the
   same job for CSV imports) and reconciling against manual movements.
5. Consent expires under provider/bank rules; the user re-consents or
   disconnects at any time, which revokes the token.

Requirements before shipping this for real: a regulated provider account,
API keys held server-side (never in a static page), a recorded consent and
revocation flow, encrypted token storage, and a privacy notice covering
financial data. `simulateBankConnection()` in `src/wallets.js` models this
flow for the demo and returns `status: 'demo_only'` — it performs no
network call and links nothing.

## Bank-statement CSV import (works today, no bank login)

Until a provider integration exists, users can export a statement CSV from
their own online banking and import it into a wallet:

```js
import { parseBankStatementCsv, importMovements } from './src/index.js';

const parsed = parseBankStatementCsv(csvText, { walletId, currency: 'GBP' });
const { movements, added, skipped } = importMovements(existing, parsed.movements);
```

Accepted headers (case-insensitive): `date`, `description`, and either a
signed `amount` or `money_in` / `money_out` (also `credit`/`debit`).
UK `DD/MM/YYYY` and ISO dates both parse; quoted commas in descriptions
are handled. Bad rows are reported by row number and excluded.
Re-importing the same statement is safe: rows de-duplicate by reference /
fingerprint and are reported as `skipped`.

See [`templates/bank-statement.csv`](../templates/bank-statement.csv) for
the shape. Only import statements you exported yourself, and treat the
file as sensitive financial data.
