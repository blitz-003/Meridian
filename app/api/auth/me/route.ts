import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireUser } from '@/server/auth/guards';

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json(user);
  } catch (error) {
    return handleApiError(error);
  }
}
