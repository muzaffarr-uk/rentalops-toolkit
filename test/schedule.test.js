import test from 'node:test';
import assert from 'node:assert/strict';
import { generateRentSchedule, allocatePayments } from '../src/index.js';

test('rent schedule generates monthly charges with due dates', () => {
  const result = generateRentSchedule({ startDate: '2027-02-01', months: 3, monthlyRent: 1200 });
  assert.equal(result.valid, true);
  assert.equal(result.totalCharged, 3600);
  assert.deepEqual(
    result.charges.map((c) => [c.dueDate, c.periodStart, c.periodEnd, c.amount]),
    [
      ['2027-02-01', '2027-02-01', '2027-02-28', 1200],
      ['2027-03-01', '2027-03-01', '2027-03-31', 1200],
      ['2027-04-01', '2027-04-01', '2027-04-30', 1200],
    ],
  );
});

test('due day 31 clamps to the last day of shorter months', () => {
  const result = generateRentSchedule({ startDate: '2027-01-31', months: 3, monthlyRent: 900, dueDay: 31 });
  assert.deepEqual(result.charges.map((c) => c.dueDate), ['2027-01-31', '2027-02-28', '2027-03-31']);
});

test('first month can be pro-rated from a mid-month start', () => {
  // 15–28 Feb 2027 inclusive = 14 of 28 days, so half of £1,200.
  const result = generateRentSchedule({
    startDate: '2027-02-15', months: 2, monthlyRent: 1200, prorateFirstMonth: true,
  });
  assert.equal(result.charges[0].amount, 600);
  assert.equal(result.charges[0].prorated, true);
  assert.equal(result.charges[0].dueDate, '2027-02-15');
  assert.equal(result.charges[1].amount, 1200);
  assert.equal(result.totalCharged, 1800);
});

test('rent schedule rejects invalid input instead of guessing', () => {
  const result = generateRentSchedule({ startDate: '15/02/2027', months: 0, monthlyRent: -5, dueDay: 32 });
  assert.equal(result.valid, false);
  assert.deepEqual(result.charges, []);
  assert.deepEqual(
    result.errors.map((e) => e.field),
    ['startDate', 'months', 'monthlyRent', 'dueDay'],
  );
});

test('payments allocate oldest charge first, part-payment visible', () => {
  const { charges } = generateRentSchedule({ startDate: '2027-02-01', months: 3, monthlyRent: 1200 });
  const result = allocatePayments(charges, [{ amount: 1200 }, { amount: 500 }]);
  assert.deepEqual(result.allocations.map((a) => a.status), ['paid', 'part-paid', 'unpaid']);
  assert.equal(result.allocations[1].outstanding, 700);
  assert.equal(result.arrears, 1900);
  assert.equal(result.credit, 0);
});

test('overpayment becomes credit, non-positive payments ignored', () => {
  const { charges } = generateRentSchedule({ startDate: '2027-02-01', months: 1, monthlyRent: 1200 });
  const result = allocatePayments(charges, [{ amount: 1500 }, { amount: -50 }, { amount: 0 }]);
  assert.equal(result.allocations[0].status, 'paid');
  assert.equal(result.arrears, 0);
  assert.equal(result.credit, 300);
});
