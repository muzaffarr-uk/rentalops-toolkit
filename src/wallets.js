/**
 * Multi-currency wallets, movements, cross-wallet transfers and
 * bank-statement CSV import.
 *
 * Synthetic/demo data only. This module never asks for, accepts or stores
 * real bank credentials, and never connects to a real bank. A production
 * online-banking link must go through a regulated Open Banking / aggregator
 * provider (e.g. TrueLayer, Plaid, GoCardless Bank Account Data) using
 * OAuth-style user consent at the bank — see docs/wallets-banking.md.
 */

export const CURRENCIES = ['GBP', 'USD', 'EUR', 'UZS'];
export const WALLET_TYPES = ['cash', 'bank', 'card', 'ewallet', 'other'];
export const PAYMENT_METHODS = ['cash', 'bank_transfer', 'card', 'direct_debit', 'other'];
export const MOVEMENT_TYPES = ['income', 'expense', 'transfer_in', 'transfer_out', 'fee', 'adjustment'];

const DECIMALS = { GBP: 2, USD: 2, EUR: 2, UZS: 0 };

export function roundMoney(amount, currency = 'GBP') {
  const places = DECIMALS[currency] ?? 2;
  const factor = 10 ** places;
  return Math.round((Number(amount) + Number.EPSILON) * factor) / factor;
}

let seq = 0;
function nextId(prefix) {
  seq += 1;
  return `${prefix}_${Date.now().toString(36)}${seq.toString(36)}`;
}

export function createWallet({ id, name, type = 'bank', currency = 'GBP', openingBalance = 0, institution = '' } = {}) {
  const errors = [];
  if (!name || !String(name).trim()) errors.push({ field: 'name', message: 'Wallet name is required' });
  if (!WALLET_TYPES.includes(type)) errors.push({ field: 'type', message: `Type must be one of: ${WALLET_TYPES.join(', ')}` });
  if (!CURRENCIES.includes(currency)) errors.push({ field: 'currency', message: `Currency must be one of: ${CURRENCIES.join(', ')}` });
  if (!Number.isFinite(Number(openingBalance))) errors.push({ field: 'openingBalance', message: 'Opening balance must be a number' });
  if (errors.length) return { valid: false, errors, wallet: null };
  return {
    valid: true,
    errors: [],
    wallet: {
      id: id || nextId('wallet'),
      name: String(name).trim(),
      type,
      currency,
      openingBalance: roundMoney(openingBalance, currency),
      institution: String(institution || '').trim(),
      // Simulated link state only; a real link is provider OAuth consent.
      bankLink: { status: 'not_linked', provider: null, consentedAt: null },
    },
  };
}

/** Signed amount: income/transfer_in positive, expense/transfer_out/fee negative. */
export function createMovement({
  id, walletId, date, type = 'expense', amount, currency,
  method = 'bank_transfer', category = '', description = '',
  counterpartyWalletId = null, fxRate = null, source = 'manual', externalId = null,
} = {}) {
  const errors = [];
  if (!walletId) errors.push({ field: 'walletId', message: 'Wallet is required' });
  if (!date || Number.isNaN(Date.parse(date))) errors.push({ field: 'date', message: 'Invalid date' });
  if (!MOVEMENT_TYPES.includes(type)) errors.push({ field: 'type', message: `Type must be one of: ${MOVEMENT_TYPES.join(', ')}` });
  if (!PAYMENT_METHODS.includes(method)) errors.push({ field: 'method', message: `Method must be one of: ${PAYMENT_METHODS.join(', ')}` });
  if (!CURRENCIES.includes(currency)) errors.push({ field: 'currency', message: `Currency must be one of: ${CURRENCIES.join(', ')}` });
  const abs = Math.abs(Number(amount));
  if (!Number.isFinite(abs) || abs === 0) errors.push({ field: 'amount', message: 'Amount must be a non-zero number' });
  if (errors.length) return { valid: false, errors, movement: null };
  const negative = ['expense', 'transfer_out', 'fee'].includes(type);
  const signed = type === 'adjustment' ? Number(amount) : (negative ? -abs : abs);
  return {
    valid: true,
    errors: [],
    movement: {
      id: id || nextId('mov'),
      walletId,
      date,
      type,
      amount: roundMoney(signed, currency),
      currency,
      method,
      category: String(category || '').trim(),
      description: String(description || '').trim(),
      counterpartyWalletId,
      fxRate,
      source,
      externalId,
    },
  };
}

export function walletBalance(wallet, movements = []) {
  const total = movements
    .filter(m => m.walletId === wallet.id)
    .reduce((sum, m) => sum + Number(m.amount || 0), Number(wallet.openingBalance || 0));
  return roundMoney(total, wallet.currency);
}

/**
 * fxRates are quoted as units per 1 unit of base currency,
 * e.g. base GBP: { GBP: 1, USD: 1.27, EUR: 1.17, UZS: 16200 }
 * means £1 = $1.27 = €1.17 = 16,200 so'm. Demo rates are illustrative.
 */
export function convertAmount(amount, from, to, fxRates = {}) {
  if (from === to) return roundMoney(amount, to);
  const fromRate = Number(fxRates[from]);
  const toRate = Number(fxRates[to]);
  if (!(fromRate > 0) || !(toRate > 0)) {
    throw new Error(`Missing FX rate for ${from} or ${to}`);
  }
  return roundMoney((Number(amount) / fromRate) * toRate, to);
}

export function summariseWallets(wallets = [], movements = [], { baseCurrency = 'GBP', fxRates = { GBP: 1 } } = {}) {
  const rows = wallets.map(wallet => {
    const balance = walletBalance(wallet, movements);
    let balanceInBase = null;
    try { balanceInBase = convertAmount(balance, wallet.currency, baseCurrency, fxRates); } catch { /* rate missing */ }
    return { wallet, balance, balanceInBase };
  });
  const byCurrency = {};
  for (const row of rows) {
    byCurrency[row.wallet.currency] = roundMoney((byCurrency[row.wallet.currency] || 0) + row.balance, row.wallet.currency);
  }
  const totalInBase = rows.every(r => r.balanceInBase !== null)
    ? roundMoney(rows.reduce((s, r) => s + r.balanceInBase, 0), baseCurrency)
    : null;
  return { baseCurrency, wallets: rows, byCurrency, totalInBase };
}

/**
 * Cross-wallet transfer. `amount` is in the source wallet currency.
 * `fxRate` = units of destination currency per 1 unit of source currency
 * (required when currencies differ; forced to 1 when they match).
 * `fee` is charged in the source currency on top of `amount`.
 * Returns both movements (plus a fee movement when fee > 0) so the ledger
 * shows the money leaving one wallet and arriving in the other.
 */
export function transferBetweenWallets({
  fromWallet, toWallet, amount, fxRate, fee = 0,
  date = new Date().toISOString().slice(0, 10),
  method = 'bank_transfer', description = '',
} = {}) {
  const errors = [];
  if (!fromWallet || !toWallet) errors.push({ field: 'wallet', message: 'Both wallets are required' });
  else if (fromWallet.id === toWallet.id) errors.push({ field: 'wallet', message: 'Source and destination wallets must differ' });
  const abs = Math.abs(Number(amount));
  if (!Number.isFinite(abs) || abs === 0) errors.push({ field: 'amount', message: 'Amount must be a non-zero number' });
  const feeAbs = Math.abs(Number(fee) || 0);
  let rate = Number(fxRate);
  if (fromWallet && toWallet) {
    if (fromWallet.currency === toWallet.currency) rate = 1;
    else if (!(rate > 0)) errors.push({ field: 'fxRate', message: 'A positive FX rate is required for cross-currency transfers' });
  }
  if (!PAYMENT_METHODS.includes(method)) errors.push({ field: 'method', message: `Method must be one of: ${PAYMENT_METHODS.join(', ')}` });
  if (errors.length) return { valid: false, errors, movements: [], convertedAmount: null };

  const convertedAmount = roundMoney(abs * rate, toWallet.currency);
  const note = description || `Transfer ${fromWallet.name} → ${toWallet.name}`;
  const movements = [
    createMovement({
      walletId: fromWallet.id, date, type: 'transfer_out', amount: abs,
      currency: fromWallet.currency, method, category: 'Transfer', description: note,
      counterpartyWalletId: toWallet.id, fxRate: rate,
    }).movement,
  ];
  if (feeAbs > 0) {
    movements.push(createMovement({
      walletId: fromWallet.id, date, type: 'fee', amount: feeAbs,
      currency: fromWallet.currency, method, category: 'Transfer fee', description: note,
      counterpartyWalletId: toWallet.id, fxRate: rate,
    }).movement);
  }
  movements.push(createMovement({
    walletId: toWallet.id, date, type: 'transfer_in', amount: convertedAmount,
    currency: toWallet.currency, method, category: 'Transfer', description: note,
    counterpartyWalletId: fromWallet.id, fxRate: rate,
  }).movement);

  return {
    valid: true,
    errors: [],
    movements,
    convertedAmount,
    totalDebit: roundMoney(abs + feeAbs, fromWallet.currency),
    fxRate: rate,
  };
}

export function filterMovements(movements = [], { walletId, type, method, currency, from, to, search } = {}) {
  const q = search ? String(search).toLowerCase() : null;
  return movements.filter(m => {
    if (walletId && m.walletId !== walletId) return false;
    if (type && m.type !== type) return false;
    if (method && m.method !== method) return false;
    if (currency && m.currency !== currency) return false;
    if (from && m.date < from) return false;
    if (to && m.date > to) return false;
    if (q && !`${m.description} ${m.category}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function splitCsvLine(line, delimiter) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map(v => v.trim());
}

function parseStatementDate(value) {
  const v = String(value || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  const uk = v.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (uk) return `${uk[3]}-${uk[2].padStart(2, '0')}-${uk[1].padStart(2, '0')}`;
  return null;
}

function parseStatementAmount(value) {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const cleaned = String(value).replace(/[£$€,\s]/g, '').replace(/^\((.*)\)$/, '-$1');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/**
 * Parse a user-supplied bank-statement CSV into wallet movements.
 * Accepted headers (case-insensitive): date, description, and either a
 * signed `amount`, or `money_in` / `money_out` (also in/out, credit/debit).
 * Optional: balance, category, reference. The user exports this file from
 * their own bank and supplies it — no bank login is involved.
 */
export function parseBankStatementCsv(text, { walletId, currency = 'GBP', method = 'bank_transfer' } = {}) {
  const errors = [];
  const movements = [];
  const lines = String(text || '').trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) {
    return { valid: false, errors: [{ row: 0, field: 'csv', message: 'Statement CSV needs a header row and at least one data row' }], movements };
  }
  // Count separators outside quoted fields in the header. Prefer commas on ties.
  const commaHeaders = splitCsvLine(lines[0], ',');
  const semicolonHeaders = splitCsvLine(lines[0], ';');
  const delimiter = semicolonHeaders.length > commaHeaders.length ? ';' : ',';
  const headers = (delimiter === ';' ? semicolonHeaders : commaHeaders)
    .map(h => h.toLowerCase().replace(/\s+/g, '_'));
  const col = (...names) => headers.findIndex(h => names.includes(h));
  const iDate = col('date', 'transaction_date', 'posted_date');
  const iDesc = col('description', 'details', 'narrative', 'memo');
  const iAmount = col('amount', 'value');
  const iIn = col('money_in', 'in', 'credit', 'paid_in');
  const iOut = col('money_out', 'out', 'debit', 'paid_out');
  const iCat = col('category');
  const iRef = col('reference', 'ref', 'id', 'transaction_id');
  if (iDate < 0) errors.push({ row: 0, field: 'date', message: 'Missing date column' });
  if (iAmount < 0 && iIn < 0 && iOut < 0) errors.push({ row: 0, field: 'amount', message: 'Missing amount (or money_in/money_out) column' });
  if (errors.length) return { valid: false, errors, movements };

  lines.slice(1).forEach((line, idx) => {
    const rowNo = idx + 2;
    const cells = splitCsvLine(line, delimiter);
    const date = parseStatementDate(cells[iDate]);
    if (!date) { errors.push({ row: rowNo, field: 'date', message: 'Invalid date' }); return; }
    let signed = null;
    if (iAmount >= 0) signed = parseStatementAmount(cells[iAmount]);
    if (signed === null && (iIn >= 0 || iOut >= 0)) {
      const inn = iIn >= 0 ? parseStatementAmount(cells[iIn]) : null;
      const out = iOut >= 0 ? parseStatementAmount(cells[iOut]) : null;
      if (inn !== null || out !== null) signed = (inn || 0) - Math.abs(out || 0);
    }
    if (signed === null || signed === 0) { errors.push({ row: rowNo, field: 'amount', message: 'Invalid or zero amount' }); return; }
    const description = iDesc >= 0 ? cells[iDesc] : '';
    const externalId = iRef >= 0 && cells[iRef]
      ? cells[iRef]
      : `stmt:${walletId}:${date}:${signed}:${description}`;
    const made = createMovement({
      walletId, date,
      type: signed > 0 ? 'income' : 'expense',
      amount: Math.abs(signed),
      currency, method,
      category: iCat >= 0 ? cells[iCat] : 'Bank statement',
      description,
      source: 'bank_statement_csv',
      externalId,
    });
    if (made.valid) movements.push(made.movement);
    else errors.push(...made.errors.map(e => ({ row: rowNo, ...e })));
  });

  return { valid: errors.length === 0, errors, movements };
}

/** Merge imported movements, skipping ones already present (by externalId). */
export function importMovements(existing = [], imported = []) {
  const seen = new Set(existing.map(m => m.externalId).filter(Boolean));
  const added = [];
  const skipped = [];
  for (const m of imported) {
    if (m.externalId && seen.has(m.externalId)) { skipped.push(m); continue; }
    if (m.externalId) seen.add(m.externalId);
    added.push(m);
  }
  return { movements: [...existing, ...added], added, skipped };
}

/**
 * Simulated online-banking connection. This is a DEMO stub: it performs no
 * network call, asks for no credentials and links nothing. It describes the
 * real flow a production build must use: user consent at their bank via a
 * regulated Open Banking / aggregator provider (OAuth), then read-only
 * account + transaction sync into a wallet.
 */
export function simulateBankConnection({ institution = 'Demo Bank', walletId = null } = {}) {
  return {
    simulated: true,
    status: 'demo_only',
    institution,
    walletId,
    warning: 'Demo only — no real bank login, no credentials requested, nothing is linked.',
    productionFlow: [
      'User picks their bank and is redirected to the bank / provider consent screen (OAuth).',
      'User authenticates with their bank directly; the app never sees bank credentials.',
      'Provider returns a scoped, revocable access token (read-only accounts/transactions).',
      'App syncs balances and movements into the chosen wallet and de-duplicates by transaction id.',
      'Consent expires per provider/bank rules; user re-consents or disconnects at any time.',
    ],
    providerOptions: ['TrueLayer', 'Plaid', 'GoCardless Bank Account Data', 'Yapily'],
    requiredForProduction: [
      'Regulated provider account and API keys held server-side',
      'Explicit user consent record and revocation handling',
      'Encrypted token storage; never store bank passwords',
      'Transaction de-duplication and reconciliation against manual movements',
    ],
  };
}
