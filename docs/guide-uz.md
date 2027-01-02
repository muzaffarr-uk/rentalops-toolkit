# RentalOps Toolkit — qisqa qo'llanma (UZ)

Ijara beruvchilar uchun ochiq kodli vositalar to'plami: ijara qarzi,
to'lov jadvali, ko'p valyutali hamyonlar (GBP/USD/EUR/UZS), hamyonlar
aro o'tkazmalar va xarajatlarni solishtirish. Litsenziya Apache-2.0,
bog'liqliklar yo'q. Barcha misollar — sintetik ma'lumotlar; haqiqiy
ijarachi ma'lumotlari misol va testlarga kirmaydi.

▶ **Jonli demo:** https://muzaffarr-uk.github.io/rentalops-toolkit/
(hammasi brauzerda mahalliy hisoblanadi, ma'lumot hech qayerga
yuborilmaydi).

## Tez boshlash

```bash
npm test       # testlar, Node 20+
npm run demo   # sintetik misol
```

Paket hali npm'da e'lon qilinmagan — repozitoriyni klonlang.

## Hozir ishlaydigan imkoniyatlar

- **Qarzdorlik** — `calculateArrears(charges, payments)` va qarz
  yoshi bo'yicha guruhlar: joriy / 1–30 / 31–60 / 61+ kun
  (`arrearsAgeing`).
- **Ijara jadvali** — `generateRentSchedule({ startDate, months,
  monthlyRent, dueDay, prorateFirstMonth })`: sanalari bilan oylik
  hisoblar, to'lov kuni 31 bo'lsa qisqa oylarda oxirgi kunga
  suriladi, birinchi oyni kunlarga mutanosib hisoblash mumkin.
- **Qisman to'lovlar** — `allocatePayments(charges, payments)`:
  to'lovlar eng eski hisoblarni birinchi yopadi; qaysi oy to'langan,
  qaysi biri qisman to'langani ko'rinadi, ortiqcha to'lov kreditga
  o'tadi.
- **Hamyonlar** — naqd / bank / karta / elektron hamyon GBP, USD,
  EUR va UZS'da, harakatlar jurnali, kurs va komissiya bilan
  hamyonlar aro o'tkazmalar, bank ko'chirmasini CSV'dan dublikatlarsiz
  import qilish. Demodagi bank ulanishi — simulyatsiya: haqiqiy
  versiya Open Banking orqali, bankingizdagi rozilik bilan ishlaydi,
  bank parollari hech qachon so'ralmaydi.
- **Mayda xarajatlar** — `reconcileExpenses` va Google Sheets / Excel
  uchun [`templates/`](../templates/) dagi CSV shablonlar.
- **Ijara tugash sanasi** — `leaseEndDate('2027-01-01', 12)` →
  `'2027-12-31'`.

## Halol holat

Imkoniyatlar [README](../README.md) da **Live now / In development /
Coming soon** deb belgilangan. Tayyor bo'lmagan narsa tayyor deb
ko'rsatilmaydi: o'ylab topilgan foydalanuvchilar, sharhlar va raqamlar
yo'q.

## Loyihaga yordam

O'zbek va rus tillari ona tili bo'lganlar matnlarni tekshirishda
ayniqsa kerak — `good first issue` yorlig'idagi issue'lar va
[CONTRIBUTING.md](../CONTRIBUTING.md) ga qarang. Savollar — GitHub
Discussions'da.
