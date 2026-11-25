import { z } from 'zod';
import { prisma } from '@/server/data/prisma';
import { apiError } from '@/server/api/errors';
import { nextAccountNumber } from '@/server/domain/ids';
import type { AccountDTO, CustomerDTO, TransactionDTO, UserDTO } from '@/src/lib/types';
import { mapTransaction } from '@/server/domain/loans';

export const customerQuerySchema = z.object({
  search: z.string().optional(),
  status: z.string().optional(),
  accountType: z.string().optional(),
  verification: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10)
});

export const createCustomerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(1),
  nationalId: z.string().min(1),
  firstAccountType: z.enum(['SAVINGS', 'CURRENT', 'BUSINESS']),
  note: z.string().max(500).optional()
});

export const customerStatusSchema = z.object({ status: z.enum(['ACTIVE', 'INACTIVE', 'BLOCKED']) });
export const customerVerifySchema = z.object({
  identityDocument: z.boolean(),
  addressProof: z.boolean(),
  phoneConfirmed: z.boolean()
});

function mapAccount(account: any): AccountDTO {
  return {
    id: String(account.id),
    number: String(account.number),
    type: account.type,
    status: account.status,
    balanceCents: Number(account.balanceCents ?? 0),
    availableCents: Math.max(0, Number(account.balanceCents ?? 0) - Number(account.minimumBalanceCents ?? 0)),
    customerId: String(account.customerId),
    customerName: String(account.customer?.name ?? account.customerName ?? ''),
    dailyLimitCents: Number(account.dailyLimitCents ?? 0),
    perTransferLimitCents: Number(account.perTransferLimitCents ?? 0),
    minimumBalanceCents: Number(account.minimumBalanceCents ?? 0)
  };
}

function customerDailyLimit(accounts: any[]) {
  if (!accounts.length) return 0;
  return Math.max(...accounts.map((a) => Number(a.dailyLimitCents ?? 0)));
}

export function mapCustomer(user: any, recentTransactions: TransactionDTO[] = []): CustomerDTO {
  const accounts = (user.accounts ?? []).map(mapAccount);
  return {
    id: String(user.id),
    name: String(user.name ?? ''),
    email: String(user.email ?? ''),
    phone: String(user.phone ?? ''),
    status: user.status,
    verificationStatus: user.verificationStatus ?? 'PENDING',
    registeredAt: (user.createdAt instanceof Date ? user.createdAt.toISOString() : new Date(user.createdAt ?? Date.now()).toISOString()),
    accounts,
    recentTransactions,
    dailyLimitCents: customerDailyLimit(user.accounts ?? [])
  };
}

export async function listCustomers(query: z.infer<typeof customerQuerySchema>) {
  const where: any = { role: 'CUSTOMER' };
  if (query.status) where.status = query.status;
  if (query.verification) where.verificationStatus = query.verification;
  if (query.accountType) where.accounts = { some: { type: query.accountType } };
  if (query.search) {
    const s = query.search;
    where.OR = [
      { name: { contains: s, mode: 'insensitive' } },
      { email: { contains: s, mode: 'insensitive' } },
      { accounts: { some: { number: { contains: s } } } }
    ];
  }
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      include: { accounts: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize
    })
  ]);
  const userIds = users.map((u: any) => u.id);
  const txs = userIds.length
    ? await prisma.transaction.findMany({
        where: { OR: [{ fromAccount: { customerId: { in: userIds } } }, { toAccount: { customerId: { in: userIds } } }] },
        include: { fromAccount: true, toAccount: true, initiatedBy: true },
        orderBy: { createdAt: 'desc' },
        take: 200
      })
    : [];
  const txByUser = new Map<string, TransactionDTO[]>();
  for (const tx of txs as any[]) {
    const ids = new Set<string>();
    if (tx.fromAccount?.customerId) ids.add(tx.fromAccount.customerId);
    if (tx.toAccount?.customerId) ids.add(tx.toAccount.customerId);
    for (const uid of ids) {
      const arr = txByUser.get(uid) ?? [];
      if (arr.length < 5) arr.push(mapTransaction(tx));
      txByUser.set(uid, arr);
    }
  }
  return {
    items: users.map((u: any) => mapCustomer(u, txByUser.get(u.id) ?? [])),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize))
  };
}

export async function createCustomer(viewer: UserDTO, input: z.infer<typeof createCustomerSchema>) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw apiError(409, 'EMAIL_EXISTS', 'A user with this email already exists.');
  const tempPin = String(Math.floor(1000 + Math.random() * 9000));
  const bcrypt = await import('bcryptjs');
  const passwordHash = await bcrypt.hash(tempPin, 10);
  const pinHash = await bcrypt.hash(tempPin, 10);
  const nationalIdHash = await bcrypt.hash(input.nationalId, 10);
  const result = await prisma.$transaction(async (tx: any) => {
    const user = await tx.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        nationalIdHash,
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
        type: input.firstAccountType,
        status: 'ACTIVE',
        balanceCents: 0,

        dailyLimitCents: 1000000,
        perTransferLimitCents: 500000,
        minimumBalanceCents: 10000
      }
    });
    await tx.auditLog.create({ data: { actorId: viewer.id, action: 'CUSTOMER_CREATED', entityType: 'User', entityId: user.id, afterJson: { email: user.email, accountId: account.id } as any } });
    return { user, account };
  });
  const user = await prisma.user.findUnique({ where: { id: result.user.id }, include: { accounts: true } });
  return { customer: mapCustomer(user), account: mapAccount({ ...result.account, customer: user }), temporaryPin: tempPin };
}

export async function getCustomerById(id: string) {
  const user = await prisma.user.findUnique({ where: { id }, include: { accounts: { orderBy: { createdAt: 'asc' } } } });
  if (!user || user.role !== 'CUSTOMER') throw apiError(404, 'NOT_FOUND', 'Customer not found.');
  const accountIds = (user.accounts ?? []).map((a: any) => a.id);
  const txs = accountIds.length ? await prisma.transaction.findMany({
    where: { OR: [{ fromAccountId: { in: accountIds } }, { toAccountId: { in: accountIds } }] },
    include: { fromAccount: true, toAccount: true, initiatedBy: true },
    orderBy: { createdAt: 'desc' },
    take: 10
  }) : [];
  return mapCustomer(user, (txs as any[]).map((t) => mapTransaction(t)));
}

export async function updateCustomerStatus(id: string, viewer: UserDTO, status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED') {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role !== 'CUSTOMER') throw apiError(404, 'NOT_FOUND', 'Customer not found.');
  await prisma.$transaction(async (tx: any) => {
    await tx.user.update({ where: { id }, data: { status } });
    await tx.auditLog.create({ data: { actorId: viewer.id, action: 'CUSTOMER_STATUS_UPDATED', entityType: 'User', entityId: id, beforeJson: { status: user.status } as any, afterJson: { status } as any } });
  });
  return getCustomerById(id);
}

export async function verifyCustomer(id: string, viewer: UserDTO, input: z.infer<typeof customerVerifySchema>) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role !== 'CUSTOMER') throw apiError(404, 'NOT_FOUND', 'Customer not found.');
  const all = input.identityDocument && input.addressProof && input.phoneConfirmed;
  if (!all) throw apiError(422, 'VERIFICATION_INCOMPLETE', 'All verification checks must be completed.');
  await prisma.$transaction(async (tx: any) => {
    await tx.user.update({ where: { id }, data: { verificationStatus: 'VERIFIED' } });
    await tx.auditLog.create({ data: { actorId: viewer.id, action: 'CUSTOMER_VERIFIED', entityType: 'User', entityId: id, afterJson: input as any } });
  });
  return getCustomerById(id);
}
