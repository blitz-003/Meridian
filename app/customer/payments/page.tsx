import type { Metadata } from 'next';
import PaymentsView from '@/components/features/customer/payments/PaymentsView';

export const metadata: Metadata = { title: 'Payments' };

export default function PaymentsPage() {
  return <PaymentsView />;
}
