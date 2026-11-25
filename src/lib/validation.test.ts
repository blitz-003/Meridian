import { describe, expect, it } from 'vitest';
import { loanApplicationSchema, loanDecisionSchema } from '@/server/domain/loans';
import { settingsPatchSchema } from '@/server/domain/settings';

describe('banking validation schemas', () => {
  it('accepts a valid loan application', () => {
    const result = loanApplicationSchema.safeParse({
      type: 'Education',
      amountCents: 350000,
      months: 24,
      monthlyIncomeCents: 300000,
      employmentStatus: 'Employed',
      description: 'I need this loan to pay for my postgraduate course fees.',
      payIntoAccountId: 'acc_savings_amina'
    });
    expect(result.success).toBe(true);
  });

  it('rejects a loan application outside the amount range', () => {
    const result = loanApplicationSchema.safeParse({
      type: 'Personal',
      amountCents: 10000,
      months: 12,
      monthlyIncomeCents: 300000,
      employmentStatus: 'Employed',
      description: 'A sufficiently long reason for this loan application.',
      payIntoAccountId: 'acc_savings_amina'
    });
    expect(result.success).toBe(false);
  });

  it('requires a meaningful rejection reason', () => {
    expect(loanDecisionSchema.safeParse({ decision: 'REJECT', reason: 'no' }).success).toBe(false);
    expect(loanDecisionSchema.safeParse({ decision: 'REJECT', reason: 'Income documents incomplete.' }).success).toBe(true);
  });

  it('validates bank settings values', () => {
    expect(settingsPatchSchema.safeParse({ dailyTransferLimitCents: -1 }).success).toBe(false);
    expect(settingsPatchSchema.safeParse({ dailyTransferLimitCents: 1000000, requirePin: true }).success).toBe(true);
  });
});
