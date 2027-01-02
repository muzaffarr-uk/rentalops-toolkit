import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateArrears, leaseEndDate, validatePaymentRows } from '../src/index.js';

test('arrears', () => assert.deepEqual(calculateArrears([{amount:1000},{amount:1000}], [{amount:1500}]), {charged:2000,paid:1500,arrears:500,credit:0}));
test('lease end', () => assert.equal(leaseEndDate('2027-01-01', 12), '2027-12-31'));
test('payment validation', () => assert.equal(validatePaymentRows([{date:'bad',amount:0,tenant:''}]).valid, false));
import { validatePaymentCsv } from '../src/index.js';
test('payment csv', () => assert.equal(validatePaymentCsv('date,amount,tenant\n2027-01-01,1200,Synthetic Tenant').valid, true));
import { labels, arrearsAgeing } from '../src/index.js';
test('labels', () => assert.equal(labels.uz.tenant, 'Ijarachi'));
test('ageing', () => assert.deepEqual(arrearsAgeing([{amount:1000,dueDate:'2026-11-01'}], [], '2027-01-01'), {current:0,days1_30:0,days31_60:0,days61Plus:1000}));

import { reconcileExpenses, validateExpenseCsv, formatMoney } from '../src/index.js';

test('expense reconciliation totals and category split', () => {
  const result = reconcileExpenses([
    { date: '2027-01-02', category: 'Repairs', amount: 45.5 },
    { date: '2027-01-03', category: 'Repairs', amount: 12 },
    { date: '2027-01-04', category: 'Cleaning', amount: 30 },
    { date: '2027-01-05', category: 'Top-up', amount: -100 },
  ], { openingBalance: 50 });
  assert.deepEqual(result, {
    openingBalance: 50,
    totalOut: 87.5,
    totalIn: 100,
    closingBalance: 62.5,
    byCategory: { Repairs: 57.5, Cleaning: 30, 'Top-up': -100 },
    counted: 4,
    valid: true,
    errors: [],
  });
});

test('expense reconciliation reports and excludes invalid rows', () => {
  const result = reconcileExpenses([
    { date: 'not-a-date', category: 'Repairs', amount: 10 },
    { date: '2027-01-02', category: '', amount: 10 },
    { date: '2027-01-02', category: 'Repairs', amount: 0 },
    { date: '2027-01-02', category: 'Repairs', amount: 10 },
  ]);
  assert.equal(result.valid, false);
  assert.equal(result.counted, 1);
  assert.equal(result.totalOut, 10);
  assert.deepEqual(result.errors.map(e => e.field), ['date', 'category', 'amount']);
});

test('expense csv template validates', () => {
  const csv = 'date,category,description,amount\n2027-01-02,Repairs,Synthetic tap washer,4.99\n2027-01-03,Top-up,Synthetic float,-50';
  const result = validateExpenseCsv(csv);
  assert.equal(result.valid, true);
  assert.equal(result.closingBalance, 45.01);
});

test('formatMoney uses currency and locale', () => {
  assert.equal(formatMoney(1200, 'GBP', 'en-GB'), '£1,200.00');
  assert.match(formatMoney(1200, 'USD', 'en-US'), /\$1,200\.00/);
});

import { leaseRenewalReminders } from '../src/index.js';

test('leaseRenewalReminders returns sorted reminder dates', () => {
  const result = leaseRenewalReminders('2027-12-31');
  assert.deepEqual(result, {
    valid: true,
    expired: false,
    endDate: '2027-12-31',
    reminders: [
      { daysBefore: 60, date: '2027-11-01' },
      { daysBefore: 30, date: '2027-12-01' },
      { daysBefore: 7, date: '2027-12-24' },
    ],
  });
});

test('leaseRenewalReminders handles already-expired and invalid dates', () => {
  const expired = leaseRenewalReminders('2027-01-01', { asOf: '2027-02-01' });
  assert.equal(expired.valid, true);
  assert.equal(expired.expired, true);
  assert.deepEqual(expired.reminders, []);

  const invalid = leaseRenewalReminders('2027-02-30');
  assert.equal(invalid.valid, false);
  assert.equal(invalid.expired, false);
  assert.deepEqual(invalid.reminders, []);
});
