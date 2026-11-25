export interface CustomerCsvFilters {
  search?: string | null;
  status?: string | null;
  accountType?: string | null;
  verification?: string | null;
}

export async function downloadCustomerCsv(filters: CustomerCsvFilters) {
  const params = new URLSearchParams();
  const entries: Array<[string, string | null | undefined]> = [
    ['search', filters.search],
    ['status', filters.status],
    ['accountType', filters.accountType],
    ['verification', filters.verification]
  ];
  entries.forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const query = params.toString();
  const response = await fetch(`/api/customers/export${query ? `?${query}` : ''}`, { credentials: 'same-origin' });
  if (!response.ok) throw new Error('Customer export failed.');
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'customers.csv';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
