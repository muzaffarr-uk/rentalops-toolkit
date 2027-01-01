# Expense and petty-cash reconciliation

Track small property expenses against a cash float without a spreadsheet.
All examples use synthetic data only — never commit real tenant, customer or
payment data to this repository.

## Convention

- A **positive** `amount` is money out (an expense).
- A **negative** `amount` is money in (a top-up or refund).
- Invalid rows (bad date, missing category, zero/non-numeric amount) are
  reported with their row number and excluded from the totals.

## CSV template

See [`templates/expenses.csv`](../templates/expenses.csv):

```csv
date,category,description,amount
2027-01-02,Repairs,Synthetic tap washer,4.99
2027-01-04,Top-up,Synthetic petty-cash float,-100.00
```

The same shape works in Google Sheets / Excel: keep the header row exactly as
shown, one expense per row, dates as `YYYY-MM-DD`.

## JavaScript

```js
import { reconcileExpenses, formatMoney } from 'rentalops-toolkit';

const result = reconcileExpenses([
  { date: '2027-01-02', category: 'Repairs', amount: 45.50 },
  { date: '2027-01-04', category: 'Top-up', amount: -100 },
], { openingBalance: 50 });

console.log(result.closingBalance); // 104.5
console.log(formatMoney(result.closingBalance, 'GBP', 'en-GB')); // £104.50
```

`validateExpenseCsv(csvText)` parses and reconciles CSV text in one call.
