import { NextResponse } from 'next/server';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { getBankSettings, patchBankSettings, settingsPatchSchema } from '@/server/domain/settings';
import { requireStepUp, twoFactorSchema } from '@/server/domain/twoFactor';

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
    const body = await parseJson(request, settingsPatchSchema.extend({ twoFactor: twoFactorSchema.optional() }));
    const { twoFactor, ...patch } = body;
    await requireStepUp(user, 'SETTINGS_UPDATE', patch, twoFactor);
    return NextResponse.json(await patchBankSettings(user, patch));
  } catch (error) {
    return handleApiError(error);
  }
}
