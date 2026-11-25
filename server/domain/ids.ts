export function nextTransactionReference(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const suffix = String(Math.floor(Math.random() * 100000)).padStart(5, '0');
  return `MRD-${y}${m}${d}-${suffix}`;
}

export function nextRequestReference() {
  return `REQ-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
}

export function nextAccountNumber() {
  let value = '10';
  for (let i = 0; i < 10; i += 1) value += Math.floor(Math.random() * 10);
  return value;
}
