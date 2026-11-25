import { NextResponse } from 'next/server';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { createCustomer, createCustomerSchema, customerQuerySchema, listCustomers } from '@/server/domain/customers';

export async function GET(request: Request) {
  try {
    await requireRole('STAFF', 'ADMIN');
    const { searchParams } = new URL(request.url);
    const query = customerQuerySchema.parse(Object.fromEntries(searchParams.entries()));
    return NextResponse.json(await listCustomers(query));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole('STAFF', 'ADMIN');
    const body = await parseJson(request, createCustomerSchema);
    const result = await createCustomer(user, body);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
