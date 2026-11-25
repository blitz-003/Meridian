import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/server/data/prisma';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireUser } from '@/server/auth/guards';

const schema = z.object({ pin: z.string().min(4).max(8) });

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { pin } = await parseJson(request, schema);
    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    const valid = dbUser ? await bcrypt.compare(pin, dbUser.pinHash) : false;
    return NextResponse.json({ valid });
  } catch (error) {
    return handleApiError(error);
  }
}
