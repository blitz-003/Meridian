const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2
});

export function formatMoney(cents: number) {
  return currency.format(cents / 100);
}

export function formatCompactMoney(cents: number) {
  const dollars = cents / 100;
  if (Math.abs(dollars) >= 1_000_000) return `$${(dollars / 1_000_000).toFixed(1)}M`;
  if (Math.abs(dollars) >= 1_000) return `$${(dollars / 1_000).toFixed(0)}k`;
  return currency.format(dollars);
}

export function parseMoneyToCents(value: string | number) {
  const amount = typeof value === 'number' ? value : Number(value.replace(/[^0-9.-]/g, ''));
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

export function formatAccountNumber(number: string) {
  return number.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}
