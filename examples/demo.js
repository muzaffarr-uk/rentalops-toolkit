import { calculateArrears, leaseEndDate } from '../src/index.js';
console.log(calculateArrears([{amount:1200},{amount:1200}], [{amount:1800}]));
console.log('Lease ends:', leaseEndDate('2027-01-01', 12));

import { reconcileExpenses, formatMoney } from '../src/index.js';
const pettyCash = reconcileExpenses([
  { date: '2027-01-02', category: 'Repairs', amount: 45.50 },
  { date: '2027-01-03', category: 'Cleaning', amount: 30 },
  { date: '2027-01-04', category: 'Top-up', amount: -100 },
], { openingBalance: 50 });
console.log('Petty cash:', pettyCash);
console.log('Closing balance:', formatMoney(pettyCash.closingBalance, 'GBP', 'en-GB'));

import { createWallet, transferBetweenWallets, summariseWallets, parseBankStatementCsv } from '../src/index.js';
const gbpBank = createWallet({ name: 'Demo GBP Bank', type: 'bank', currency: 'GBP', openingBalance: 1000 }).wallet;
const usdCash = createWallet({ name: 'Demo USD Cash', type: 'cash', currency: 'USD', openingBalance: 200 }).wallet;
const transfer = transferBetweenWallets({ fromWallet: gbpBank, toWallet: usdCash, amount: 100, fxRate: 1.27, fee: 2.5, method: 'bank_transfer', date: '2027-01-10' });
console.log('Transfer converted:', transfer.convertedAmount, 'USD; movements:', transfer.movements.length);
console.log('Total in GBP:', summariseWallets([gbpBank, usdCash], transfer.movements, { baseCurrency: 'GBP', fxRates: { GBP: 1, USD: 1.27 } }).totalInBase);
console.log('Statement import:', parseBankStatementCsv('date,description,amount\n2027-01-03,Demo rent,1200', { walletId: gbpBank.id, currency: 'GBP' }).movements.length, 'movement(s)');

import { generateRentSchedule, allocatePayments } from '../src/index.js';
const schedule = generateRentSchedule({ startDate: '2027-02-15', months: 3, monthlyRent: 1200, prorateFirstMonth: true });
console.log('Rent schedule total:', schedule.totalCharged, 'first charge:', schedule.charges[0]);
console.log('Allocation:', allocatePayments(schedule.charges, [{ amount: 1000 }]).allocations.map((a) => a.status));

import { assessDeposit, englandDepositCap } from '../src/index.js';
const cap = englandDepositCap(1200);
const deposit = assessDeposit({
  depositAmount: cap.maxDeposit,
  arrears: 600,
  deductions: [
    { category: 'cleaning', description: 'End-of-tenancy clean', amount: 180, evidence: true },
    { category: 'keys', description: 'Replacement fob', amount: 45.50, evidence: true },
  ],
});
console.log('England deposit cap (GBP 1,200/mo):', cap.maxDeposit, 'refund due:', deposit.refundDue);
