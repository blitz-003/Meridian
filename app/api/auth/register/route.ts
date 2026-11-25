import { NextResponse } from 'next/server';
import { handleApiError, parseJson } from '@/server/api/errors';
import { getSelfRegistrationActorId, registerCustomer, registrationSchema } from '@/server/domain/registration';

export async function POST(request: Request) {
  try {
    const body = await parseJson(request, registrationSchema);
    const actorId = await getSelfRegistrationActorId();
    const result = await registerCustomer(body, actorId);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
