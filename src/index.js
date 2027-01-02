export function calculateArrears(charges, payments) {
  const charged = charges.reduce((sum, x) => sum + Number(x.amount || 0), 0);
  const paid = payments.reduce((sum, x) => sum + Number(x.amount || 0), 0);
  return { charged, paid, arrears: Math.max(charged - paid, 0), credit: Math.max(paid - charged, 0) };
}

export function leaseEndDate(startDate, months) {
  const d = new Date(`${startDate}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Compute renewal reminder dates before a lease end date.
 * Returns { valid, expired, endDate, reminders, error? }.
 * Each reminder is { daysBefore, date } sorted from earliest to latest.
 */
export function leaseRenewalReminders(endDate, { daysBefore = [60, 30, 7], asOf } = {}) {
  const endMs = typeof endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(endDate)
    ? Date.parse(`${endDate}T00:00:00Z`)
    : Number.NaN;
  if (Number.isNaN(endMs) || new Date(endMs).toISOString().slice(0, 10) !== endDate) {
    return { valid: false, expired: false, endDate, reminders: [], error: 'Invalid end date' };
  }
  const asOfMs = asOf === undefined
    ? null
    : (typeof asOf === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(asOf) ? Date.parse(`${asOf}T00:00:00Z`) : Number.NaN);
  if (asOf !== undefined && (Number.isNaN(asOfMs) || new Date(asOfMs).toISOString().slice(0, 10) !== asOf)) {
    return { valid: false, expired: false, endDate, reminders: [], error: 'Invalid asOf date' };
  }
  if (asOfMs !== null && endMs < asOfMs) {
    return { valid: true, expired: true, endDate, reminders: [] };
  }
  const offsets = [...new Set(daysBefore.map(Number).filter(n => Number.isInteger(n) && n >= 0))].sort((a, b) => b - a);
  const reminders = offsets
    .map(days => {
      const dateMs = endMs - days * 86400000;
      return { daysBefore: days, date: new Date(dateMs).toISOString().slice(0, 10), _ms: dateMs };
    })
    .filter(r => asOfMs === null || r._ms >= asOfMs)
    .map(({ daysBefore: days, date }) => ({ daysBefore: days, date }));
  return { valid: true, expired: false, endDate, reminders };
}

export function validatePaymentRows(rows) {
  const errors = [];
  rows.forEach((row, i) => {
    if (!row.date || Number.isNaN(Date.parse(row.date))) errors.push({ row: i + 1, field: 'date', message: 'Invalid date' });
    if (!(Number(row.amount) > 0)) errors.push({ row: i + 1, field: 'amount', message: 'Amount must be positive' });
    if (!row.tenant) errors.push({ row: i + 1, field: 'tenant', message: 'Tenant is required' });
  });
  return { valid: errors.length === 0, errors };
}

export function parseCsv(text) {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const keys = header.split(',').map(x => x.trim());
  return lines.filter(Boolean).map(line => Object.fromEntries(line.split(',').map((v,i)=>[keys[i], v.trim()])));
}
export function validatePaymentCsv(text) { return validatePaymentRows(parseCsv(text)); }

export const labels = {
  en: { arrears: 'Arrears', tenant: 'Tenant', leaseEnd: 'Lease end' },
  ru: { arrears: 'Задолженность', tenant: 'Арендатор', leaseEnd: 'Окончание аренды' },
  uz: { arrears: 'Qarz', tenant: 'Ijarachi', leaseEnd: 'Ijara tugashi' }
};
export function arrearsAgeing(charges, payments, asOf) {
  let remainingPayments = payments.reduce((s,x)=>s+Number(x.amount||0),0);
  const buckets = { current:0, days1_30:0, days31_60:0, days61Plus:0 };
  for (const charge of [...charges].sort((a,b)=>a.dueDate.localeCompare(b.dueDate))) {
    const covered = Math.min(remainingPayments, charge.amount);
    remainingPayments -= covered;
    const unpaid = charge.amount - covered;
    if (!unpaid) continue;
    const days = Math.floor((Date.parse(asOf)-Date.parse(charge.dueDate))/86400000);
    if (days <= 0) buckets.current += unpaid;
    else if (days <= 30) buckets.days1_30 += unpaid;
    else if (days <= 60) buckets.days31_60 += unpaid;
    else buckets.days61Plus += unpaid;
  }
  return buckets;
}

/**
 * Reconcile petty-cash / expense rows against an opening balance.
 * Rows: { date, category, description?, amount } where a positive amount is
 * money out (an expense) and a negative amount is a top-up / refund in.
 * Invalid rows are reported and excluded from the totals, never guessed at.
 * All example data must be synthetic — never pass real tenant/customer data.
 */
export function reconcileExpenses(rows, { openingBalance = 0 } = {}) {
  const errors = [];
  const byCategory = {};
  let totalOut = 0;
  let totalIn = 0;
  let counted = 0;

  rows.forEach((row, i) => {
    const amount = Number(row?.amount);
    if (!row?.date || Number.isNaN(Date.parse(row.date))) {
      errors.push({ row: i + 1, field: 'date', message: 'Invalid date' });
      return;
    }
    if (!row.category || !String(row.category).trim()) {
      errors.push({ row: i + 1, field: 'category', message: 'Category is required' });
      return;
    }
    if (!Number.isFinite(amount) || amount === 0) {
      errors.push({ row: i + 1, field: 'amount', message: 'Amount must be a non-zero number' });
      return;
    }
    counted += 1;
    const category = String(row.category).trim();
    byCategory[category] = round2((byCategory[category] || 0) + amount);
    if (amount > 0) totalOut = round2(totalOut + amount);
    else totalIn = round2(totalIn - amount);
  });

  return {
    openingBalance: round2(openingBalance),
    totalOut,
    totalIn,
    closingBalance: round2(openingBalance + totalIn - totalOut),
    byCategory,
    counted,
    valid: errors.length === 0,
    errors,
  };
}

export function validateExpenseCsv(text) {
  return reconcileExpenses(parseCsv(text));
}

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/** Format an amount for display, e.g. formatMoney(1200, 'GBP', 'en-GB'). */
export function formatMoney(amount, currency = 'GBP', locale = 'en-GB') {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(Number(amount) || 0);
}

export {
  CURRENCIES, WALLET_TYPES, PAYMENT_METHODS, MOVEMENT_TYPES,
  roundMoney, createWallet, createMovement, walletBalance,
  convertAmount, summariseWallets, transferBetweenWallets,
  filterMovements, parseBankStatementCsv, importMovements,
  simulateBankConnection,
} from './wallets.js';

export { generateRentSchedule, allocatePayments } from './schedule.js';

export {
  DEPOSIT_DEDUCTION_CATEGORIES, assessDeposit,
  depositStatementCsv, englandDepositCap,
} from './deposit.js';
