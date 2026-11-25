import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { createLoan, listLoans, loanApplicationSchema } from '@/server/domain/loans';

const querySchema = z.object({
  status: z.string().optional(),
  type: z.string().optional(),
  search: z.string().optional(),
  appliedFrom: z.string().refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid application date').optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10)
});

export async function GET(request: Request) {
  try {
    const user = await requireRole('CUSTOMER', 'STAFF', 'ADMIN');
    const { searchParams } = new URL(request.url);
    const query = querySchema.parse(Object.fromEntries(searchParams.entries()));
    return NextResponse.json(await listLoans(user, query));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole('CUSTOMER');
    const body = await parseJson(request, loanApplicationSchema);
    const loan = await createLoan(user, body);
    return NextResponse.json(loan, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
