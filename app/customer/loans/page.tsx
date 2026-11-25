import type { Metadata } from 'next';
import LoansView from '@/components/features/customer/loans/LoansView';

export const metadata: Metadata = { title: 'Loans' };

export default function LoansPage() {
  return <LoansView />;
}
