import type { Prisma } from '@prisma/client';
import { prisma } from '@/server/data/prisma';
import { apiError } from '@/server/api/errors';
import { createNotification } from './notifications';
import { sendNotificationEmail } from '@/server/mail/notify';
import type { FlagCounts, FlagReason, UserDTO } from '@/src/lib/types';

type RuleKey = 'LARGE_TRANSACTION' | 'RAPID_TRANSFERS' | 'NEW_RECIPIENT' | 'FAILED_PIN';
type Rule = { key: RuleKey; enabled: boolean; threshold: number };

const defaultRules: Rule[] = [
  { key: 'LARGE_TRANSACTION', enabled: true, threshold: 1000000 },
  { key: 'RAPID_TRANSFERS', enabled: true, threshold: 5 },
  { key: 'NEW_RECIPIENT', enabled: true, threshold: 1 },
  { key: 'FAILED_PIN', enabled: true, threshold: 5 }
];

function normalizeRules(value: unknown): Rule[] {
  if (!Array.isArray(value)) return defaultRules;
  const byKey = new Map(defaultRules.map((rule) => [rule.key, rule]));
  for (const item of value) {
    if (!item || typeof item !== 'object' || !('key' in item)) continue;
    const key = String((item as any).key) as RuleKey;
    if (!byKey.has(key)) continue;
    byKey.set(key, {
      key,
      enabled: Boolean((item as any).enabled),
      threshold: Number((item as any).threshold ?? 0)
    });
  }
  return Array.from(byKey.values());
}

function ruleValue(rules: Rule[], key: RuleKey): number | null {
  const rule = rules.find((item) => item.key === key);
  if (!rule?.enabled) return null;
  return Number.isFinite(rule.threshold) ? rule.threshold : null;
}

export function getFailedPinThreshold(rulesJson?: unknown): number {
  const threshold = ruleValue(normalizeRules(rulesJson), 'FAILED_PIN');
  return threshold && threshold > 0 ? Math.floor(threshold) : 5;
}

export interface TransactionRuleInput {
  tx?: Prisma.TransactionClient;
  transactionId: string;
  amountCents: number;
  fromAccountId?: string | null;
  toAccountId?: string | null;
  initiatedByUserId?: string | null;
  failedPinAttempts?: number;
}

export interface FlagRecord {
  id: string;
  transactionId: string;
  reason: FlagReason;
  note: string | null;
  source: 'STAFF' | 'AUTOMATIC';
  status: 'OPEN' | 'CLEARED';
}

const flagNotes: Record<FlagReason, string> = {
  LARGE_TRANSACTION: 'Transaction amount exceeds the configured large-transaction threshold.',
  RAPID_TRANSFERS: 'Multiple transfers were made from the same account in a short period.',
  NEW_RECIPIENT: 'Transfer was made to a recipient not seen in prior transfers.',
  FAILED_PIN: 'Repeated failed PIN attempts detected during transfer.',
  OTHER: 'Flagged for manual review.'
};

export async function evaluateTransactionRules(input: TransactionRuleInput): Promise<FlagRecord[]> {
  const db: any = input.tx ?? prisma;
  const settings = await prisma.bankSettings.findFirst();
  const rules = normalizeRules(settings?.rulesJson);
  const reasons: FlagReason[] = [];

  const largeThreshold = ruleValue(rules, 'LARGE_TRANSACTION');
  if (largeThreshold !== null && Number(input.amountCents) >= largeThreshold) {
    reasons.push('LARGE_TRANSACTION');
  }

  const rapidThreshold = ruleValue(rules, 'RAPID_TRANSFERS');
  if (rapidThreshold !== null && rapidThreshold > 0 && input.fromAccountId) {
    const since = new Date(Date.now() - 10 * 60 * 1000);
    const count = await db.transaction.count({
      where: { fromAccountId: input.fromAccountId, type: 'FUND_TRANSFER', status: 'COMPLETED', createdAt: { gte: since } }
    });
    if (count >= Math.floor(rapidThreshold)) reasons.push('RAPID_TRANSFERS');
  }

  const recipientThreshold = ruleValue(rules, 'NEW_RECIPIENT');
  if (recipientThreshold !== null && input.toAccountId && input.initiatedByUserId) {
    const prior = await db.transaction.count({
      where: {
        toAccountId: input.toAccountId,
        initiatedByUserId: input.initiatedByUserId,
        type: 'FUND_TRANSFER',
        status: 'COMPLETED',
        id: { not: input.transactionId }
      }
    });
    if (prior < Math.floor(recipientThreshold)) reasons.push('NEW_RECIPIENT');
  }

  const pinThreshold = ruleValue(rules, 'FAILED_PIN');
  if (pinThreshold !== null && pinThreshold > 0 && (input.failedPinAttempts ?? 0) >= Math.floor(pinThreshold)) {
    reasons.push('FAILED_PIN');
  }

  const created: FlagRecord[] = [];
  for (const reason of reasons) {
    const flags = (db as any).flag;
    const existing = await flags.findFirst({ where: { transactionId: input.transactionId, reason, status: 'OPEN' } });
    if (existing) continue;
    created.push(await flags.create({
      data: {
        transactionId: input.transactionId,
        reason,
        note: flagNotes[reason],
        flaggedByUserId: null,
        source: 'AUTOMATIC',
        status: 'OPEN'
      }
    }));
  }
  return created;
}

async function notifyStaff(flags: FlagRecord[]): Promise<void> {
  if (!flags.length) return;
  try {
    const staff = await prisma.user.findMany({
      where: { role: { in: ['STAFF', 'ADMIN'] }, status: 'ACTIVE' },
      select: { id: true, email: true }
    });
    if (!staff.length) return;
    const transaction = await prisma.transaction.findUnique({
      where: { id: flags[0].transactionId },
      select: { reference: true }
    });
    await prisma.$transaction(async (tx: any) => {
      for (const flag of flags) {
        for (const member of staff) {
          await createNotification(
            tx,
            member.id,
            'FLAG_RAISED',
            'Suspicious transaction flagged',
            `${flag.reason} on transaction ${transaction?.reference ?? flag.transactionId}.`,
            { transactionId: flag.transactionId },
            { eventKey: `flag:${flag.id}:user:${member.id}` }
          );
        }
      }
    });
    await Promise.all(staff.map((member) => sendNotificationEmail({
      to: member.email,
      template: 'suspiciousFlagRaised',
      data: { reason: flags[0].reason, reference: transaction?.reference, note: flags[0].note ?? undefined },
      eventKey: `flag:${flags[0].id}:email`
    })));
  } catch {
    return;
  }
}

export async function notifyFlagsRaised(flags: FlagRecord[]): Promise<void> {
  await notifyStaff(flags);
}

export interface StaffFlagInput {
  transactionId: string;
  reason: FlagReason;
  note: string;
  actor: UserDTO;
}

export async function createStaffFlag(input: StaffFlagInput): Promise<FlagRecord> {
  const transaction = await prisma.transaction.findUnique({ where: { id: input.transactionId } });
  if (!transaction) throw apiError(404, 'NOT_FOUND', 'Transaction not found.');

  const flag = await prisma.$transaction(async (tx: any) => {
    const created = await tx.flag.create({
      data: {
        transactionId: input.transactionId,
        reason: input.reason,
        note: input.note,
        flaggedByUserId: input.actor.id,
        source: 'STAFF',
        status: 'OPEN'
      }
    });
    await tx.auditLog.create({
      data: {
        actorId: input.actor.id,
        action: 'FLAG_CREATED',
        entityType: 'Flag',
        entityId: created.id,
        afterJson: { transactionId: input.transactionId, reason: input.reason, note: input.note } as any
      }
    });
    const staff = await tx.user.findMany({ where: { role: { in: ['STAFF', 'ADMIN'] }, status: 'ACTIVE' }, select: { id: true } });
    for (const member of staff) {
      await createNotification(
        tx,
        member.id,
        'FLAG_RAISED',
        'Suspicious transaction flagged',
        `${input.reason} on transaction ${transaction.reference}. ${input.note}`,
        { transactionId: input.transactionId },
        { eventKey: `flag:${created.id}:user:${member.id}` }
      );
    }
    return created as FlagRecord;
  });

  await notifyStaff([flag]);
  return flag;
}

export async function getFlagCounts(): Promise<FlagCounts> {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const byReason: FlagCounts['byReason'] = {
    LARGE_TRANSACTION: 0,
    RAPID_TRANSFERS: 0,
    NEW_RECIPIENT: 0,
    FAILED_PIN: 0,
    OTHER: 0
  };
  const grouped = await prisma.flag.groupBy({
    by: ['reason'],
    where: { createdAt: { gte: monthStart } },
    _count: { _all: true }
  });
  let total = 0;
  for (const row of grouped) {
    const count = Number(row._count._all ?? 0);
    byReason[row.reason] = count;
    total += count;
  }
  return { total, monthStart: monthStart.toISOString(), byReason };
}
