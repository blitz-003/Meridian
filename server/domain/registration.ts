import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/server/data/prisma';
import { apiError } from '@/server/api/errors';
import { nextAccountNumber } from '@/server/domain/ids';
import type { AccountDTO, UserDTO } from '@/src/lib/types';

export const SELF_REGISTRATION_ACTOR_EMAIL = 'system@meridian.internal';

const BCRYPT_COST = 10;
const DEFAULT_PIN = '1234';
const DEFAULT_ACCOUNT_TYPE = 'SAVINGS';
const DEFAULT_DAILY_LIMIT_CENTS = 1000000;
const DEFAULT_PER_TRANSFER_LIMIT_CENTS = 500000;
const DEFAULT_MINIMUM_BALANCE_CENTS = 10000;

export const registrationSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
    username: z.string().trim().min(1, 'Enter your username.').max(120, 'Username is too long.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string()
  })
  .superRefine((value, ctx) => {
    if (value.password !== value.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['confirmPassword'],
        message: 'Passwords do not match.'
      });
    }
  });

export type RegisterInput = z.infer<typeof registrationSchema>;

export interface RegisterResult {
  customer: UserDTO;
  account: AccountDTO;
}

export async function getSelfRegistrationActorId() {
  const actor = await prisma.user.findUnique({
    where: { email: SELF_REGISTRATION_ACTOR_EMAIL },
    select: { id: true }
  });
  if (!actor) throw apiError(500, 'REGISTRATION_UNAVAILABLE', 'Registration is temporarily unavailable.');
  return actor.id;
}

function toCustomerDto(user: any): UserDTO {
  return {
    id: String(user.id),
    name: String(user.name ?? ''),
    email: String(user.email ?? ''),
    role: user.role,
    status: user.status,
    verificationStatus: user.verificationStatus,
    mustChangePin: Boolean(user.mustChangePin)
  };
}

function toAccountDto(account: any, customerName: string): AccountDTO {
  const balanceCents = Number(account.balanceCents ?? 0);
  const minimumBalanceCents = Number(account.minimumBalanceCents ?? 0);
  return {
    id: String(account.id),
    number: String(account.number),
    type: account.type,
    status: account.status,
    balanceCents,
    availableCents: Math.max(0, balanceCents - minimumBalanceCents),
    customerId: String(account.customerId),
    customerName,
    dailyLimitCents: Number(account.dailyLimitCents ?? 0),
    perTransferLimitCents: Number(account.perTransferLimitCents ?? 0),
    minimumBalanceCents
  };
}

export async function registerCustomer(input: RegisterInput, actorId: string): Promise<RegisterResult> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw apiError(409, 'EMAIL_EXISTS', 'A user with this email already exists.');

  const [passwordHash, pinHash, settings] = await Promise.all([
    bcrypt.hash(input.password, BCRYPT_COST),
    bcrypt.hash(DEFAULT_PIN, BCRYPT_COST),
    prisma.bankSettings.findFirst()
  ]);

  const result = await prisma.$transaction(async (tx: any) => {
    const user = await tx.user.create({
      data: {
        name: input.username,
        email: input.email,
        phone: null,
        nationalIdHash: null,
        passwordHash,
        pinHash,
        role: 'CUSTOMER',
        status: 'ACTIVE',
        verificationStatus: 'PENDING',
        mustChangePin: true
      }
    });
    const account = await tx.bankAccount.create({
      data: {
        number: nextAccountNumber(),
        customerId: user.id,
        type: DEFAULT_ACCOUNT_TYPE,
        status: 'ACTIVE',
        balanceCents: 0,
        dailyLimitCents: settings?.dailyTransferLimitCents ?? DEFAULT_DAILY_LIMIT_CENTS,
        perTransferLimitCents: settings?.maximumSingleTransactionCents ?? DEFAULT_PER_TRANSFER_LIMIT_CENTS,
        minimumBalanceCents: settings?.minimumBalanceCents ?? DEFAULT_MINIMUM_BALANCE_CENTS
      }
    });
    await tx.auditLog.create({
      data: {
        actorId,
        action: 'CUSTOMER_SELF_REGISTERED',
        entityType: 'User',
        entityId: user.id,
        afterJson: { email: user.email, accountId: account.id }
      }
    });
    return { user, account };
  });

  return {
    customer: toCustomerDto(result.user),
    account: toAccountDto(result.account, String(result.user.name ?? ''))
  };
}
