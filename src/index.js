export function calculateArrears(charges, payments) {
  const charged = charges.reduce((sum, x) => sum + Number(x.amount || 0), 0);
  const paid = payments.reduce((sum, x) => sum + Number(x.amount || 0), 0);
  return { charged, paid, arrears: Math.max(charged - paid, 0), credit: Math.max(paid - charged, 0) };
}

export function leaseEndDate(startDate, months) {
  const d = new Date(`${startDate}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function validatePaymentRows(rows) {
  const errors = [];
  rows.forEach((row, i) => {
    if (!row.date || Number.isNaN(Date.parse(row.date))) errors.push({ row: i + 1, field: 'date', message: 'Invalid date' });
    if (!(Number(row.amount) > 0)) errors.push({ row: i + 1, field: 'amount', message: 'Amount must be positive' });
    if (!row.tenant) errors.push({ row: i + 1, field: 'tenant', message: 'Tenant is required' });
  });
  return { valid: errors.length === 0, errors };
}

export function parseCsv(text) {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const keys = header.split(',').map(x => x.trim());
  return lines.filter(Boolean).map(line => Object.fromEntries(line.split(',').map((v,i)=>[keys[i], v.trim()])));
}
export function validatePaymentCsv(text) { return validatePaymentRows(parseCsv(text)); }
