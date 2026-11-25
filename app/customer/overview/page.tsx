import type { Metadata } from 'next';
import OverviewView from '@/components/features/customer/overview/OverviewView';

export const metadata: Metadata = { title: 'Overview' };

export default function OverviewPage() {
  return <OverviewView />;
}
