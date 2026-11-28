import { z } from 'zod';
import { prisma } from '@/server/data/prisma';
import { apiError } from '@/server/api/errors';
import { getFlagCounts } from './fraud';
import type { AuditLogDTO, BankSettingsDTO, UserDTO } from '@/src/lib/types';

export const settingsPatchSchema = z.object({
  dailyTransferLimitCents: z.number().int().nonnegative().optional(),
  maximumSingleTransactionCents: z.number().int().nonnegative().optional(),
  minimumBalanceCents: z.number().int().nonnegative().optional(),
  transferFeeCents: z.number().int().nonnegative().optional(),
  staffApprovalLimitCents: z.number().int().nonnegative().optional(),
  requirePin: z.boolean().optional(),
  requireTwoFactor: z.boolean().optional(),
  sessionTimeoutMinutes: z.number().int().positive().optional(),
  failedLoginLockCount: z.number().int().positive().optional(),
  twoFactorTransferThresholdCents: z.number().int().nonnegative().optional(),
  rules: z.array(z.object({
    key: z.enum(['LARGE_TRANSACTION', 'RAPID_TRANSFERS', 'NEW_RECIPIENT', 'FAILED_PIN']),
    enabled: z.boolean(),
    threshold: z.number().int().nonnegative()
  })).optional()
});

const defaultRules: BankSettingsDTO['rules'] = [
  { key: 'LARGE_TRANSACTION', enabled: true, threshold: 1000000 },
  { key: 'RAPID_TRANSFERS', enabled: true, threshold: 5 },
  { key: 'NEW_RECIPIENT', enabled: true, threshold: 1 },
  { key: 'FAILED_PIN', enabled: true, threshold: 5 }
];

function toAudit(a: any): AuditLogDTO {
  return {
    id: String(a.id),
    actor: String(a.actor?.name ?? a.actorId ?? 'System'),
    action: String(a.action ?? ''),
    entityType: String(a.entityType ?? ''),
    entityId: String(a.entityId ?? ''),
    createdAt: (a.createdAt instanceof Date ? a.createdAt.toISOString() : new Date(a.createdAt).toISOString())
  };
}

function normalizeRules(value: unknown): BankSettingsDTO['rules'] {
  if (!Array.isArray(value)) return defaultRules;
  const byKey = new Map(defaultRules.map((r) => [r.key, r]));
  for (const item of value) {
    if (item && typeof item === 'object' && 'key' in item) {
      const key = String((item as any).key) as BankSettingsDTO['rules'][number]['key'];
      if (byKey.has(key)) {
        byKey.set(key, {
          key,
          enabled: Boolean((item as any).enabled),
          threshold: Number((item as any).threshold ?? 0)
        });
      }
    }
  }
  return Array.from(byKey.values());
}

export async function getBankSettings(): Promise<BankSettingsDTO> {
  let settings = await prisma.bankSettings.findFirst();
  if (!settings) {
    settings = await prisma.bankSettings.create({
      data: {
        dailyTransferLimitCents: 1000000,
        maximumSingleTransactionCents: 500000,
        minimumBalanceCents: 10000,
        transferFeeCents: 0,
        staffApprovalLimitCents: 500000,
        requirePin: true,
        requireTwoFactor: false,
        sessionTimeoutMinutes: 30,
        failedLoginLockCount: 5,
        twoFactorTransferThresholdCents: 10000000,
        rulesJson: defaultRules as any
      } as any
    });
  }
  const logs = await prisma.auditLog.findMany({ where: { entityType: 'BankSettings' }, include: { actor: true }, orderBy: { createdAt: 'desc' }, take: 20 });
  return {
    dailyTransferLimitCents: Number(settings.dailyTransferLimitCents ?? 0),
    maximumSingleTransactionCents: Number(settings.maximumSingleTransactionCents ?? 0),
    minimumBalanceCents: Number(settings.minimumBalanceCents ?? 0),
    transferFeeCents: Number(settings.transferFeeCents ?? 0),
    staffApprovalLimitCents: Number(settings.staffApprovalLimitCents ?? 0),
    requirePin: Boolean(settings.requirePin),
    requireTwoFactor: Boolean(settings.requireTwoFactor),
    sessionTimeoutMinutes: Number(settings.sessionTimeoutMinutes ?? 30),
    failedLoginLockCount: Number(settings.failedLoginLockCount ?? 5),
    twoFactorTransferThresholdCents: Number((settings as any).twoFactorTransferThresholdCents ?? 10000000),
    flagCounts: await getFlagCounts(),
    rules: normalizeRules(settings.rulesJson),
    lastChangedBy: String(logs[0]?.actor?.name ?? logs[0]?.actorId ?? 'System'),
    lastChangedAt: (settings.updatedAt instanceof Date ? settings.updatedAt.toISOString() : new Date(settings.updatedAt ?? Date.now()).toISOString()),
    activityLog: logs.map(toAudit)
  };
}

export async function patchBankSettings(viewer: UserDTO, patch: z.infer<typeof settingsPatchSchema>): Promise<BankSettingsDTO> {
  const current = await getBankSettings();
  const next = { ...current, ...patch, rules: patch.rules ?? current.rules };
  if (next.maximumSingleTransactionCents > next.dailyTransferLimitCents) {
    throw apiError(422, 'INVALID_SETTINGS', 'Per-transaction maximum cannot exceed daily transfer limit.', undefined, { maximumSingleTransactionCents: 'Must be less than or equal to daily transfer limit.' });
  }
  if (next.minimumBalanceCents > next.maximumSingleTransactionCents) {
    throw apiError(422, 'INVALID_SETTINGS', 'Minimum balance cannot exceed per-transaction maximum.', undefined, { minimumBalanceCents: 'Must be less than or equal to per-transaction maximum.' });
  }

  const changes: Record<string, { before: unknown; after: unknown }> = {};
  for (const key of ['dailyTransferLimitCents', 'maximumSingleTransactionCents', 'minimumBalanceCents', 'transferFeeCents', 'staffApprovalLimitCents', 'requirePin', 'requireTwoFactor', 'sessionTimeoutMinutes', 'failedLoginLockCount', 'twoFactorTransferThresholdCents'] as const) {
    if ((patch as any)[key] !== undefined && (current as any)[key] !== (next as any)[key]) {
      changes[key] = { before: (current as any)[key], after: (next as any)[key] };
    }
  }
  if (patch.rules && JSON.stringify(current.rules) !== JSON.stringify(next.rules)) {
    changes.rules = { before: current.rules, after: next.rules };
  }
  if (!Object.keys(changes).length) return current;

  await prisma.$transaction(async (tx: any) => {
    const existing = await tx.bankSettings.findFirst();
    const data = {
      dailyTransferLimitCents: next.dailyTransferLimitCents,
      maximumSingleTransactionCents: next.maximumSingleTransactionCents,
      minimumBalanceCents: next.minimumBalanceCents,
      transferFeeCents: next.transferFeeCents,
      staffApprovalLimitCents: next.staffApprovalLimitCents,
      requirePin: next.requirePin,
      requireTwoFactor: next.requireTwoFactor,
      sessionTimeoutMinutes: next.sessionTimeoutMinutes,
      failedLoginLockCount: next.failedLoginLockCount,
      twoFactorTransferThresholdCents: next.twoFactorTransferThresholdCents,
      rulesJson: next.rules as any
    };
    const saved = existing ? await tx.bankSettings.update({ where: { id: existing.id }, data }) : await tx.bankSettings.create({ data });
    if (patch.minimumBalanceCents !== undefined) {
      await tx.bankAccount.updateMany({ data: { minimumBalanceCents: next.minimumBalanceCents } });
    }
    await tx.auditLog.create({ data: { actorId: viewer.id, action: 'BANK_SETTINGS_UPDATED', entityType: 'BankSettings', entityId: saved.id, beforeJson: Object.fromEntries(Object.entries(changes).map(([k, v]) => [k, v.before])) as any, afterJson: Object.fromEntries(Object.entries(changes).map(([k, v]) => [k, v.after])) as any } });
  });

  return getBankSettings();
}
