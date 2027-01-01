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
