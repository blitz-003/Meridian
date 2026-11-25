import { NextResponse } from 'next/server';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { getBankSettings, patchBankSettings, settingsPatchSchema } from '@/server/domain/settings';

export async function GET() {
  try {
    await requireRole('ADMIN');
    return NextResponse.json(await getBankSettings());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireRole('ADMIN');
    const body = await parseJson(request, settingsPatchSchema);
    return NextResponse.json(await patchBankSettings(user, body));
  } catch (error) {
    return handleApiError(error);
  }
}
