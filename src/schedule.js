/**
 * Recurring rent schedules and part-payment allocation.
 *
 * A schedule turns "£1,200 a month from 1 February, due on the 1st" into
 * dated charges that `calculateArrears`, `arrearsAgeing` and
 * `allocatePayments` can work with. Allocation applies payments to the
 * oldest unpaid charge first (the usual landlord convention), so a
 * part-payment visibly covers part of a specific month instead of
 * disappearing into a single balance.
 *
 * Synthetic/demo data only — never pass real tenant/customer data to
 * examples or tests. All dates are ISO `YYYY-MM-DD`, handled in UTC so
 * results do not depend on the host timezone.
 */

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function parseIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

function toIso(date) {
  return date.toISOString().slice(0, 10);
}

function daysInMonth(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/**
 * Generate monthly rent charges.
 *
 * @param {object} options
 * @param {string} options.startDate ISO date the tenancy/schedule starts.
 * @param {number} options.months Whole number of monthly charges (1–120).
 * @param {number} options.monthlyRent Rent per month, must be positive.
 * @param {number} [options.dueDay] Day of month rent is due (1–31, clamped
 *   to the last day of shorter months, e.g. 31 → 28 Feb). Defaults to the
 *   day of `startDate`.
 * @param {boolean} [options.prorateFirstMonth] When the start date is not
 *   the 1st, charge only the remaining days of the first month
 *   (rent × days remaining ÷ days in month, start day included).
 * @returns {{valid: boolean, errors: object[], charges: object[],
 *   totalCharged: number}} Each charge: `{ index, dueDate, periodStart,
 *   periodEnd, amount, prorated }`. Invalid input returns errors and no
 *   charges — values are never guessed.
 */
export function generateRentSchedule({
  startDate,
  months,
  monthlyRent,
  dueDay,
  prorateFirstMonth = false,
} = {}) {
  const errors = [];
  const start = parseIsoDate(startDate);
  if (!start) errors.push({ field: 'startDate', message: 'startDate must be a valid YYYY-MM-DD date' });
  if (!Number.isInteger(months) || months < 1 || months > 120) {
    errors.push({ field: 'months', message: 'months must be a whole number between 1 and 120' });
  }
  if (!(Number(monthlyRent) > 0)) {
    errors.push({ field: 'monthlyRent', message: 'monthlyRent must be a positive number' });
  }
  const effectiveDueDay = dueDay === undefined && start ? start.getUTCDate() : dueDay;
  if (!Number.isInteger(effectiveDueDay) || effectiveDueDay < 1 || effectiveDueDay > 31) {
    errors.push({ field: 'dueDay', message: 'dueDay must be a whole number between 1 and 31' });
  }
  if (errors.length) return { valid: false, errors, charges: [], totalCharged: 0 };

  const rent = round2(monthlyRent);
  const charges = [];
  for (let i = 0; i < months; i += 1) {
    const period = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1));
    const year = period.getUTCFullYear();
    const month = period.getUTCMonth();
    const monthLength = daysInMonth(year, month);
    const periodStart = i === 0 ? start : period;
    const periodEnd = new Date(Date.UTC(year, month, monthLength));
    const due = new Date(Date.UTC(year, month, Math.min(effectiveDueDay, monthLength)));
    // Rent is not due before the tenancy starts.
    const dueDate = due < start ? start : due;

    let amount = rent;
    let prorated = false;
    if (i === 0 && prorateFirstMonth && start.getUTCDate() > 1) {
      const daysRemaining = monthLength - start.getUTCDate() + 1;
      amount = round2((rent * daysRemaining) / monthLength);
      prorated = true;
    }

    charges.push({
      index: i + 1,
      dueDate: toIso(dueDate),
      periodStart: toIso(periodStart),
      periodEnd: toIso(periodEnd),
      amount,
      prorated,
    });
  }

  return {
    valid: true,
    errors: [],
    charges,
    totalCharged: round2(charges.reduce((sum, charge) => sum + charge.amount, 0)),
  };
}

/**
 * Allocate payments to charges, oldest due charge first.
 *
 * @param {object[]} charges Rows with `amount` and `dueDate`
 *   (e.g. from `generateRentSchedule`).
 * @param {object[]} payments Rows with `amount` (positive money received).
 * @returns {{allocations: object[], totalCharged: number,
 *   totalAllocated: number, arrears: number, credit: number}} Each
 *   allocation mirrors its charge plus `paid`, `outstanding` and
 *   `status`: `'paid' | 'part-paid' | 'unpaid'`. Overpayment is reported
 *   as `credit`, never silently dropped. Non-positive payment amounts
 *   are ignored rather than treated as charges.
 */
export function allocatePayments(charges, payments) {
  const ordered = [...charges].sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
  let available = round2(
    payments.reduce((sum, payment) => sum + Math.max(Number(payment?.amount) || 0, 0), 0),
  );
  const totalPaid = available;

  const allocations = ordered.map((charge) => {
    const amount = round2(charge.amount);
    const paid = round2(Math.min(available, amount));
    available = round2(available - paid);
    const outstanding = round2(amount - paid);
    return {
      ...charge,
      amount,
      paid,
      outstanding,
      status: outstanding === 0 ? 'paid' : paid > 0 ? 'part-paid' : 'unpaid',
    };
  });

  const totalCharged = round2(allocations.reduce((sum, a) => sum + a.amount, 0));
  const totalAllocated = round2(allocations.reduce((sum, a) => sum + a.paid, 0));
  return {
    allocations,
    totalCharged,
    totalAllocated,
    arrears: round2(totalCharged - totalAllocated),
    credit: round2(Math.max(totalPaid - totalAllocated, 0)),
  };
}
