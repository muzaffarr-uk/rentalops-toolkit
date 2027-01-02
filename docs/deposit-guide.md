# Deposit deductions and refunds

At the end of a tenancy the deposit question is always the same: what is
being deducted, why, what backs it up, and how much comes back? RentalOps
Toolkit answers it with itemised lines instead of a single unexplained
balance.

> Bookkeeping help, not legal advice. Deposit protection and caps differ
> by country — and within the UK. Check the rules for your tenancy.

## Assess a deposit

```js
import { assessDeposit, depositStatementCsv } from '../src/index.js';

const assessment = assessDeposit({
  depositAmount: 1384.62,
  arrears: 600, // e.g. allocatePayments(...).arrears — deducted first
  deductions: [
    { category: 'cleaning', description: 'End-of-tenancy clean', amount: 180, evidence: true },
    { category: 'keys', description: 'Replacement fob', amount: 45.50, evidence: true },
  ],
});

assessment.refundDue;       // 559.12
assessment.shortfall;       // 0 — deductions beyond the deposit land here
assessment.warnings;        // deductions with no evidence recorded
console.log(depositStatementCsv(assessment));
```

Rules the module enforces:

- Categories are fixed: `rent-arrears`, `cleaning`, `damage`, `repairs`,
  `utilities`, `keys`, `other`. Anything else is an error, not a guess.
- Every line needs a description and a positive amount; invalid rows are
  reported by row number and excluded from the totals.
- A deduction with `evidence: false` (or omitted) still counts, but is
  flagged in `warnings` — unevidenced lines are the ones that get
  disputed, so keep the invoice, photo or meter reading.
- If deductions exceed the deposit, `refundDue` is `0` and the excess is
  `shortfall`. The refund never goes negative.

## Statement CSV

`depositStatementCsv(assessment)` produces a Sheets/Excel-ready statement:
one row per deduction (`category,description,amount,evidence`), then
deposit held, total deductions, refund due and — only when there is one —
the shortfall. `templates/deposit-deductions.csv` is the matching input
template with synthetic example rows.

## England deposit cap check

For tenancies in England (Tenant Fees Act 2019), the deposit is capped at
5 weeks' rent when annual rent is under £50,000, and 6 weeks' rent at
£50,000 or more:

```js
import { englandDepositCap } from '../src/index.js';

englandDepositCap(1200);
// { valid: true, annualRent: 14400, weeks: 5, maxDeposit: 1384.62 }
```

Scotland, Wales, Northern Ireland and other countries have different
rules — do not apply this helper outside England.

## Кратко (RU)

`assessDeposit` считает возврат депозита по статьям: задолженность по
аренде списывается первой, каждая статья требует категорию, описание и
сумму, статьи без подтверждения помечаются предупреждением, а превышение
вычетов над депозитом показывается как `shortfall`, а не отрицательный
возврат. `depositStatementCsv` даёт ведомость для Sheets/Excel.

## Qisqacha (UZ)

`assessDeposit` depozit qaytarilishini moddalar bo'yicha hisoblaydi: ijara
qarzi birinchi yechiladi, har bir modda kategoriya, tavsif va summa talab
qiladi, dalilsiz moddalar ogohlantirish bilan belgilanadi, chegirmalar
depozitdan oshsa ortiqchasi `shortfall` bo'lib chiqadi — qaytarish manfiy
bo'lmaydi. `depositStatementCsv` Sheets/Excel uchun vedomost beradi.
