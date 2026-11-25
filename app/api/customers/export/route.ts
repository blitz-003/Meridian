import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { customerQuerySchema, listCustomers } from '@/server/domain/customers';

function escapeCell(value: string | number | null | undefined) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

function statusLabel(verificationStatus: string, status: string) {
  if (verificationStatus !== 'VERIFIED') return 'Under review';
  if (status === 'ACTIVE') return 'Active';
  if (status === 'BLOCKED') return 'Blocked';
  return 'Inactive';
}

export async function GET(request: Request) {
  try {
    await requireRole('ADMIN');
    const { searchParams } = new URL(request.url);
    const raw = Object.fromEntries(searchParams.entries());
    const query = customerQuerySchema.parse({
      ...raw,
      status: raw.status === 'UNDER_REVIEW' ? undefined : raw.status,
      verification: raw.status === 'UNDER_REVIEW' ? 'PENDING' : raw.verification,
      page: 1,
      pageSize: 100
    });
    const first = await listCustomers(query);
    const items = [...first.items];
    for (let page = 2; page <= first.totalPages; page += 1) {
      const batch = await listCustomers({ ...query, page });
      items.push(...batch.items);
    }
    const headers = ['Name', 'Email', 'Phone', 'Account type', 'Account number', 'Balance', 'Joined', 'Status', 'Verification'];
    const rows = items.map((customer) => {
      const account = customer.accounts[0];
      const balance = customer.accounts.reduce((sum, item) => sum + item.balanceCents, 0);
      return [
        customer.name,
        customer.email,
        customer.phone,
        account?.type ?? '',
        account?.number ?? '',
        (balance / 100).toFixed(2),
        customer.registeredAt,
        statusLabel(customer.verificationStatus, customer.status),
        customer.verificationStatus
      ];
    });
    const csv = `\uFEFF${[headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n')}`;
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="customers.csv"'
      }
    });
  } catch (error) {
    return handleApiError(error);
  }
}
