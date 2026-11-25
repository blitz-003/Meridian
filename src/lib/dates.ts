import { format } from 'date-fns';

export function formatDate(value: string | Date, pattern = 'dd MMM yyyy') {
  return format(new Date(value), pattern);
}

export function monthKey(value: string | Date) {
  return format(new Date(value), 'MMM');
}
