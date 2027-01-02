/**
 * Tenancy deposit assessment: itemised deductions, refund due, shortfall.
 *
 * A deposit is the tenant's money held against specific, evidenced costs
 * at the end of a tenancy — not a general penalty fund. This module keeps
 * that honest: every deduction needs a known category, a description and
 * a positive amount; deductions without evidence are flagged as warnings
 * (they are the ones that get disputed); and when deductions exceed the
 * deposit, the excess is reported as a shortfall instead of quietly
 * producing a negative refund.
 *
 * Synthetic/demo data only — never pass real tenant/customer data to
 * examples or tests. This is bookkeeping help, not legal advice: deposit
 * protection schemes and caps differ by country (and within the UK), so
 * check the rules that apply to the tenancy.
 */

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export const DEPOSIT_DEDUCTION_CATEGORIES = [
  'rent-arrears',
  'cleaning',
  'damage',
  'repairs',
  'utilities',
  'keys',
  'other',
];

/**
 * Assess a deposit against itemised deductions.
 *
 * @param {object} options
 * @param {number} options.depositAmount Deposit held (must be >= 0).
 * @param {string} [options.currency] Display currency code, default 'GBP'.
 * @param {number} [options.arrears] Outstanding rent arrears to deduct
 *   first, e.g. `allocatePayments(...).arrears`. Default 0.
 * @param {object[]} [options.deductions] Rows:
 *   `{ category, description, amount, evidence? }` where `category` is one
 *   of DEPOSIT_DEDUCTION_CATEGORIES and `evidence` marks that an invoice,
 *   photo or meter reading backs the line.
 * @returns {{valid: boolean, errors: object[], warnings: object[],
 *   currency: string, depositAmount: number, deductions: object[],
 *   totalDeductions: number, refundDue: number, shortfall: number}}
 *   Invalid rows are reported and excluded, never guessed at.
 */
export function assessDeposit({ depositAmount, currency = 'GBP', arrears = 0, deductions = [] } = {}) {
  const errors = [];
  const warnings = [];

  if (!Number.isFinite(Number(depositAmount)) || Number(depositAmount) < 0) {
    errors.push({ field: 'depositAmount', message: 'depositAmount must be a number of 0 or more' });
  }
  if (!Number.isFinite(Number(arrears)) || Number(arrears) < 0) {
    errors.push({ field: 'arrears', message: 'arrears must be a number of 0 or more' });
  }
  if (!Array.isArray(deductions)) {
    errors.push({ field: 'deductions', message: 'deductions must be an array' });
  }
  if (errors.length) {
    return {
      valid: false, errors, warnings, currency,
      depositAmount: 0, deductions: [], totalDeductions: 0, refundDue: 0, shortfall: 0,
    };
  }

  const lines = [];
  if (Number(arrears) > 0) {
    lines.push({
      category: 'rent-arrears',
      description: 'Outstanding rent arrears',
      amount: round2(arrears),
      evidence: true,
    });
  }

  deductions.forEach((row, i) => {
    const amount = Number(row?.amount);
    if (!DEPOSIT_DEDUCTION_CATEGORIES.includes(row?.category)) {
      errors.push({
        row: i + 1, field: 'category',
        message: `category must be one of: ${DEPOSIT_DEDUCTION_CATEGORIES.join(', ')}`,
      });
      return;
    }
    if (!row.description || !String(row.description).trim()) {
      errors.push({ row: i + 1, field: 'description', message: 'description is required' });
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      errors.push({ row: i + 1, field: 'amount', message: 'amount must be a positive number' });
      return;
    }
    const line = {
      category: row.category,
      description: String(row.description).trim(),
      amount: round2(amount),
      evidence: row.evidence === true,
    };
    if (!line.evidence) {
      warnings.push({
        row: i + 1, field: 'evidence',
        message: `No evidence recorded for "${line.description}" — keep an invoice, photo or reading`,
      });
    }
    lines.push(line);
  });

  const held = round2(depositAmount);
  const totalDeductions = round2(lines.reduce((sum, line) => sum + line.amount, 0));
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    currency,
    depositAmount: held,
    deductions: lines,
    totalDeductions,
    refundDue: round2(Math.max(held - totalDeductions, 0)),
    shortfall: round2(Math.max(totalDeductions - held, 0)),
  };
}

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Render an assessDeposit result as CSV a tenant, agent or deposit
 * protection scheme can open in Sheets/Excel: one row per deduction,
 * then deposit / total deductions / refund due / shortfall summary rows.
 */
export function depositStatementCsv(assessment) {
  const rows = [['category', 'description', 'amount', 'evidence']];
  for (const line of assessment.deductions) {
    rows.push([line.category, line.description, line.amount.toFixed(2), line.evidence ? 'yes' : 'no']);
  }
  rows.push(['deposit-held', 'Deposit held', assessment.depositAmount.toFixed(2), '']);
  rows.push(['total-deductions', 'Total deductions', assessment.totalDeductions.toFixed(2), '']);
  rows.push(['refund-due', 'Refund due to tenant', assessment.refundDue.toFixed(2), '']);
  if (assessment.shortfall > 0) {
    rows.push(['shortfall', 'Shortfall beyond deposit', assessment.shortfall.toFixed(2), '']);
  }
  return rows.map((row) => row.map(csvCell).join(',')).join('\n');
}

/**
 * England only (Tenant Fees Act 2019): a tenancy deposit is capped at
 * 5 weeks' rent when annual rent is under £50,000, and 6 weeks' rent at
 * £50,000 or more. Other UK nations and other countries differ — this
 * helper returns the England cap so a landlord can sanity-check an
 * amount before taking it. Not legal advice.
 *
 * @param {number} monthlyRent Rent per month in GBP (must be positive).
 * @returns {{valid: boolean, errors: object[], annualRent: number,
 *   weeks: number, maxDeposit: number}}
 */
export function englandDepositCap(monthlyRent) {
  if (!(Number(monthlyRent) > 0)) {
    return {
      valid: false,
      errors: [{ field: 'monthlyRent', message: 'monthlyRent must be a positive number' }],
      annualRent: 0, weeks: 0, maxDeposit: 0,
    };
  }
  const annualRent = round2(monthlyRent * 12);
  const weeks = annualRent < 50000 ? 5 : 6;
  return {
    valid: true,
    errors: [],
    annualRent,
    weeks,
    maxDeposit: round2((annualRent / 52) * weeks),
  };
}
