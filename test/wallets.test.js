import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createWallet, createMovement, walletBalance, convertAmount,
  summariseWallets, transferBetweenWallets, filterMovements,
  parseBankStatementCsv, importMovements, simulateBankConnection,
} from '../src/wallets.js';

const gbpBank = createWallet({ id: 'w_gbp', name: 'Demo GBP Bank', type: 'bank', currency: 'GBP', openingBalance: 1000 }).wallet;
const usdCash = createWallet({ id: 'w_usd', name: 'Demo USD Cash', type: 'cash', currency: 'USD', openingBalance: 200 }).wallet;
const uzsCash = createWallet({ id: 'w_uzs', name: 'Demo UZS Cash', type: 'cash', currency: 'UZS', openingBalance: 0 }).wallet;

test('createWallet validates type and currency', () => {
  assert.equal(createWallet({ name: 'X', type: 'vault', currency: 'GBP' }).valid, false);
  assert.equal(createWallet({ name: 'X', type: 'cash', currency: 'JPY' }).valid, false);
  assert.equal(createWallet({ name: '', type: 'cash', currency: 'GBP' }).valid, false);
  assert.equal(gbpBank.bankLink.status, 'not_linked');
});

test('movements sign income/expense and drive balance, method kept', () => {
  const rent = createMovement({ walletId: 'w_gbp', date: '2027-01-03', type: 'income', amount: 1200, currency: 'GBP', method: 'bank_transfer', category: 'Rent' }).movement;
  const repair = createMovement({ walletId: 'w_gbp', date: '2027-01-05', type: 'expense', amount: 150.5, currency: 'GBP', method: 'card', category: 'Repairs' }).movement;
  const cashOut = createMovement({ walletId: 'w_gbp', date: '2027-01-06', type: 'expense', amount: 40, currency: 'GBP', method: 'cash' }).movement;
  assert.equal(rent.amount, 1200);
  assert.equal(repair.amount, -150.5);
  assert.equal(repair.method, 'card');
  assert.equal(walletBalance(gbpBank, [rent, repair, cashOut]), 2009.5);
  assert.equal(createMovement({ walletId: 'w_gbp', date: '2027-01-03', type: 'income', amount: 0, currency: 'GBP' }).valid, false);
  assert.equal(createMovement({ walletId: 'w_gbp', date: '2027-01-03', type: 'income', amount: 10, currency: 'GBP', method: 'cheque' }).valid, false);
});

test('convertAmount uses units-per-base rates and rounds UZS to whole som', () => {
  const rates = { GBP: 1, USD: 1.27, EUR: 1.17, UZS: 16200 };
  assert.equal(convertAmount(100, 'GBP', 'USD', rates), 127);
  assert.equal(convertAmount(127, 'USD', 'GBP', rates), 100);
  assert.equal(convertAmount(100, 'GBP', 'UZS', rates), 1620000);
  assert.equal(convertAmount(50, 'EUR', 'EUR', rates), 50);
  assert.throws(() => convertAmount(10, 'GBP', 'USD', { GBP: 1 }));
});

test('summariseWallets totals converted to base currency', () => {
  const rates = { GBP: 1, USD: 1.25, EUR: 1.2, UZS: 16000 };
  const summary = summariseWallets([gbpBank, usdCash], [], { baseCurrency: 'GBP', fxRates: rates });
  assert.equal(summary.byCurrency.GBP, 1000);
  assert.equal(summary.byCurrency.USD, 200);
  assert.equal(summary.totalInBase, 1160); // 1000 + 200/1.25
});

test('cross-wallet transfer records both movements plus fee', () => {
  const result = transferBetweenWallets({
    fromWallet: gbpBank, toWallet: usdCash, amount: 100, fxRate: 1.27, fee: 2.5,
    date: '2027-01-10', method: 'bank_transfer',
  });
  assert.equal(result.valid, true);
  assert.equal(result.convertedAmount, 127);
  assert.equal(result.totalDebit, 102.5);
  assert.deepEqual(result.movements.map(m => [m.walletId, m.type, m.amount]), [
    ['w_gbp', 'transfer_out', -100],
    ['w_gbp', 'fee', -2.5],
    ['w_usd', 'transfer_in', 127],
  ]);
  assert.equal(walletBalance(gbpBank, result.movements), 897.5);
  assert.equal(walletBalance(usdCash, result.movements), 327);
});

test('same-currency transfer forces FX 1; cross-currency needs a rate; same wallet rejected', () => {
  const gbpCash = createWallet({ id: 'w_cash', name: 'Demo GBP Cash', type: 'cash', currency: 'GBP', openingBalance: 0 }).wallet;
  const same = transferBetweenWallets({ fromWallet: gbpBank, toWallet: gbpCash, amount: 80, fxRate: 99, method: 'cash' });
  assert.equal(same.fxRate, 1);
  assert.equal(same.convertedAmount, 80);
  assert.equal(transferBetweenWallets({ fromWallet: gbpBank, toWallet: uzsCash, amount: 10 }).valid, false);
  assert.equal(transferBetweenWallets({ fromWallet: gbpBank, toWallet: gbpBank, amount: 10 }).valid, false);
});

test('filterMovements by wallet, method, type and search', () => {
  const rows = [
    createMovement({ walletId: 'w_gbp', date: '2027-01-03', type: 'income', amount: 1200, currency: 'GBP', method: 'bank_transfer', description: 'Demo rent' }).movement,
    createMovement({ walletId: 'w_gbp', date: '2027-01-05', type: 'expense', amount: 60, currency: 'GBP', method: 'cash', description: 'Demo cleaning' }).movement,
    createMovement({ walletId: 'w_usd', date: '2027-01-07', type: 'expense', amount: 25, currency: 'USD', method: 'card', description: 'Demo tools' }).movement,
  ];
  assert.equal(filterMovements(rows, { walletId: 'w_gbp' }).length, 2);
  assert.equal(filterMovements(rows, { method: 'cash' }).length, 1);
  assert.equal(filterMovements(rows, { type: 'income' }).length, 1);
  assert.equal(filterMovements(rows, { search: 'clean' }).length, 1);
  assert.equal(filterMovements(rows, { from: '2027-01-06' }).length, 1);
});

test('bank statement CSV: signed amount, UK dates, quoted commas, errors by row', () => {
  const csv = [
    'date,description,amount,balance',
    '03/01/2027,"Demo rent, January",1200.00,2200.00',
    '05/01/2027,Demo repair,-150.50,2049.50',
    'not-a-date,Demo broken,10,2059.50',
    '06/01/2027,Demo zero,0,2049.50',
  ].join('\n');
  const result = parseBankStatementCsv(csv, { walletId: 'w_gbp', currency: 'GBP' });
  assert.equal(result.movements.length, 2);
  assert.deepEqual(result.movements.map(m => [m.date, m.type, m.amount, m.source]), [
    ['2027-01-03', 'income', 1200, 'bank_statement_csv'],
    ['2027-01-05', 'expense', -150.5, 'bank_statement_csv'],
  ]);
  assert.equal(result.movements[0].description, 'Demo rent, January');
  assert.deepEqual(result.errors.map(e => e.row), [4, 5]);
});

test('bank statement CSV: semicolons preserve quoted separators and escaped quotes', () => {
  const csv = 'date;description;amount\n2027-01-03;"Rent, flat; ""A""";1200\n2027-01-04;Fee;-4.99';
  const result = parseBankStatementCsv(csv, { walletId: 'w_gbp', currency: 'GBP' });
  assert.equal(result.valid, true);
  assert.deepEqual(result.movements.map(m => [m.description, m.amount]), [
    ['Rent, flat; "A"', 1200], ['Fee', -4.99],
  ]);
});

test('bank statement CSV: money_in / money_out columns', () => {
  const csv = 'date,description,money_in,money_out\n2027-01-03,Demo rent,1200,\n2027-01-04,Demo fee,,4.99';
  const result = parseBankStatementCsv(csv, { walletId: 'w_gbp', currency: 'GBP' });
  assert.equal(result.valid, true);
  assert.deepEqual(result.movements.map(m => m.amount), [1200, -4.99]);
});

test('importMovements de-duplicates re-imported statement rows', () => {
  const csv = 'date,description,amount\n2027-01-03,Demo rent,1200\n2027-01-04,Demo fee,-4.99';
  const first = parseBankStatementCsv(csv, { walletId: 'w_gbp', currency: 'GBP' }).movements;
  const merged = importMovements([], first);
  assert.equal(merged.added.length, 2);
  const again = importMovements(merged.movements, parseBankStatementCsv(csv, { walletId: 'w_gbp', currency: 'GBP' }).movements);
  assert.equal(again.added.length, 0);
  assert.equal(again.skipped.length, 2);
  assert.equal(walletBalance(gbpBank, again.movements), 2195.01);
});

test('simulateBankConnection is demo-only and never asks for credentials', () => {
  const sim = simulateBankConnection({ institution: 'Demo Bank', walletId: 'w_gbp' });
  assert.equal(sim.simulated, true);
  assert.equal(sim.status, 'demo_only');
  assert.match(sim.warning, /no real bank login/i);
  assert.ok(sim.providerOptions.includes('TrueLayer'));
  assert.ok(sim.productionFlow.some(step => /consent/i.test(step)));
});
