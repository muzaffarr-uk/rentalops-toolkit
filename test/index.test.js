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
