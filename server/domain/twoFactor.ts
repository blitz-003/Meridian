import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { prisma } from '@/server/data/prisma';
import { apiError } from '@/server/api/errors';
import { getBankSettings } from './settings';
import { isMailConfigured } from '@/server/mail/mailer';
import { sendNotificationEmail } from '@/server/mail/notify';
import type { UserDTO } from '@/src/lib/types';

export const TWO_FACTOR_ACTIONS = [
  'SETTINGS_UPDATE',
  'PIN_CHANGE',
  'TRANSACTION_REVERSAL',
  'LOAN_DECISION',
  'ACCOUNT_FREEZE',
  'ACCOUNT_LIMITS',
  'TRANSFER'
] as const;

const SENSITIVE_ACTIONS = new Set<string>([
  'SETTINGS_UPDATE',
  'PIN_CHANGE',
  'TRANSACTION_REVERSAL',
  'LOAN_DECISION',
  'ACCOUNT_FREEZE',
  'ACCOUNT_LIMITS'
]);

const MAX_ATTEMPTS = 5;
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

export const twoFactorSchema = z.object({
  challengeId: z.string().min(1),
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit verification code.')
});

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value ?? null);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, item]) => item !== undefined)
    .sort(([left], [right]) => left.localeCompare(right));
  return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`).join(',')}}`;
}

export function hashPayload(payload: unknown): string {
  return createHash('sha256').update(stableStringify(payload ?? null)).digest('hex');
}

export async function requiresTwoFactor(user: UserDTO, action: string, payload?: unknown): Promise<boolean> {
  const settings = await getBankSettings();
  const normalized = String(action ?? '').toUpperCase();
  if (SENSITIVE_ACTIONS.has(normalized)) return true;
  if (normalized === 'TRANSFER') {
    const amountCents = Number((payload as { amountCents?: unknown } | null)?.amountCents ?? 0);
    return amountCents > settings.twoFactorTransferThresholdCents;
  }
  return Boolean(settings.requireTwoFactor);
}

export interface CreateChallengeResult {
  challengeId: string;
  previewCodeOnlyWhenUnconfigured?: string;
}

export async function createChallenge(user: UserDTO, action: string, payload?: unknown): Promise<CreateChallengeResult> {
  const code = String(randomInt(0, 1000000)).padStart(6, '0');
  const codeHash = createHash('sha256').update(code).digest('hex');
  const record = await (prisma as any).verificationChallenge.create({
    data: {
      userId: user.id,
      action: String(action),
      payloadHash: hashPayload(payload),
      codeHash,
      expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS)
    }
  });

  await sendNotificationEmail({
    to: user.email,
    template: 'twoFactorCode',
    data: { code, action: String(action) },
    eventKey: `two-factor:${record.id}`
  });

  const preview = !isMailConfigured() && process.env.NODE_ENV !== 'production' ? code : undefined;
  return {
    challengeId: String(record.id),
    ...(preview ? { previewCodeOnlyWhenUnconfigured: preview } : {})
  };
}

export async function verifyChallenge(
  userId: string,
  challengeId: string,
  code: string,
  action: string,
  payload?: unknown
): Promise<boolean> {
  const record = challengeId
    ? await (prisma as any).verificationChallenge.findUnique({ where: { id: challengeId } })
    : null;
  if (!record || String(record.userId) !== userId) {
    throw apiError(400, 'INVALID_CHALLENGE', 'Verification challenge not found.');
  }
  if (String(record.action) !== String(action) || String(record.payloadHash) !== hashPayload(payload)) {
    throw apiError(400, 'INVALID_CHALLENGE', 'This challenge does not match the requested action.');
  }
  if (record.usedAt) throw apiError(400, 'CHALLENGE_USED', 'This verification code has already been used.');
  if (new Date(record.expiresAt).getTime() <= Date.now()) {
    throw apiError(400, 'CHALLENGE_EXPIRED', 'This verification code has expired.');
  }
  if (Number(record.attempts) >= MAX_ATTEMPTS) {
    throw apiError(401, 'TOO_MANY_ATTEMPTS', 'Too many verification attempts. Request a new code.');
  }

  const expected = Buffer.from(String(record.codeHash), 'hex');
  const actual = createHash('sha256').update(String(code ?? '')).digest();
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    await (prisma as any).verificationChallenge.update({
      where: { id: challengeId },
      data: { attempts: { increment: 1 } }
    });
    throw apiError(401, 'INVALID_CODE', 'The verification code is incorrect.');
  }

  await (prisma as any).verificationChallenge.update({
    where: { id: challengeId },
    data: { usedAt: new Date() }
  });
  return true;
}

export async function requireStepUp(
  user: UserDTO,
  action: string,
  payload: unknown,
  value: unknown
): Promise<void> {
  if (!(await requiresTwoFactor(user, action, payload))) return;
  const parsed = twoFactorSchema.safeParse(value);
  if (!parsed.success) {
    throw apiError(401, 'TWO_FACTOR_REQUIRED', 'Email verification is required for this action.');
  }
  await verifyChallenge(user.id, parsed.data.challengeId, parsed.data.code, action, payload);
}
