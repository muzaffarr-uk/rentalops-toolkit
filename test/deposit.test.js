import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEPOSIT_DEDUCTION_CATEGORIES,
  assessDeposit,
  depositStatementCsv,
  englandDepositCap,
} from '../src/deposit.js';

test('refund is deposit minus itemised deductions', () => {
  const result = assessDeposit({
    depositAmount: 1384.62,
    deductions: [
      { category: 'cleaning', description: 'End-of-tenancy clean', amount: 180, evidence: true },
      { category: 'keys', description: 'Replacement fob', amount: 45.5, evidence: true },
    ],
  });
  assert.equal(result.valid, true);
  assert.equal(result.totalDeductions, 225.5);
  assert.equal(result.refundDue, 1159.12);
  assert.equal(result.shortfall, 0);
  assert.equal(result.warnings.length, 0);
});

test('arrears are deducted first as their own line', () => {
  const result = assessDeposit({ depositAmount: 1200, arrears: 600, deductions: [] });
  assert.deepEqual(result.deductions[0].category, 'rent-arrears');
  assert.equal(result.refundDue, 600);
});

test('deductions beyond the deposit become a shortfall, not a negative refund', () => {
  const result = assessDeposit({
    depositAmount: 500,
    deductions: [{ category: 'damage', description: 'Broken door', amount: 750, evidence: true }],
  });
  assert.equal(result.refundDue, 0);
  assert.equal(result.shortfall, 250);
});

test('invalid rows are reported and excluded, never guessed', () => {
  const result = assessDeposit({
    depositAmount: 1000,
    deductions: [
      { category: 'penalty', description: 'Late fee', amount: 50 },
      { category: 'cleaning', description: '', amount: 50 },
      { category: 'cleaning', description: 'Clean', amount: -10 },
      { category: 'cleaning', description: 'Clean', amount: 100, evidence: true },
    ],
  });
  assert.equal(result.valid, false);
  assert.equal(result.errors.length, 3);
  assert.equal(result.deductions.length, 1);
  assert.equal(result.refundDue, 900);
});

test('deductions without evidence are warnings, still counted', () => {
  const result = assessDeposit({
    depositAmount: 1000,
    deductions: [{ category: 'repairs', description: 'Wall repaint', amount: 200 }],
  });
  assert.equal(result.valid, true);
  assert.equal(result.warnings.length, 1);
  assert.equal(result.refundDue, 800);
});

test('negative deposit or arrears is rejected outright', () => {
  assert.equal(assessDeposit({ depositAmount: -1 }).valid, false);
  assert.equal(assessDeposit({ depositAmount: 100, arrears: -5 }).valid, false);
});

test('statement CSV lists deductions and summary, escaping commas', () => {
  const csv = depositStatementCsv(assessDeposit({
    depositAmount: 1000,
    deductions: [{ category: 'utilities', description: 'Gas, final bill', amount: 80, evidence: true }],
  }));
  assert.match(csv, /utilities,"Gas, final bill",80\.00,yes/);
  assert.match(csv, /refund-due,Refund due to tenant,920\.00,/);
});

test('England cap: 5 weeks under £50k annual rent, 6 weeks at/above', () => {
  const standard = englandDepositCap(1200);
  assert.equal(standard.weeks, 5);
  assert.equal(standard.maxDeposit, 1384.62);
  const higher = englandDepositCap(5000);
  assert.equal(higher.weeks, 6);
  assert.equal(higher.maxDeposit, 6923.08);
  assert.equal(englandDepositCap(0).valid, false);
  assert.ok(DEPOSIT_DEDUCTION_CATEGORIES.includes('rent-arrears'));
});
