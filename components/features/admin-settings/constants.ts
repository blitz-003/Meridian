import type { BankSettingsDTO } from '@/src/lib/types';

export type MoneyKey =
  | 'dailyTransferLimitCents'
  | 'maximumSingleTransactionCents'
  | 'minimumBalanceCents'
  | 'transferFeeCents'
  | 'staffApprovalLimitCents'
  | 'twoFactorTransferThresholdCents';

export type RuleKey = BankSettingsDTO['rules'][number]['key'];

export type MoneyFieldMeta = {
  key: MoneyKey;
  label: string;
  helper: string;
};

export const moneyFields: MoneyFieldMeta[] = [
  {
    key: 'dailyTransferLimitCents',
    label: 'Daily transfer limit',
    helper: 'The most one customer can send in a day.'
  },
  {
    key: 'maximumSingleTransactionCents',
    label: 'Maximum single transaction',
    helper: 'The most allowed in one transfer.'
  },
  {
    key: 'minimumBalanceCents',
    label: 'Minimum account balance',
    helper: 'Money that always stays in an account.'
  },
  {
    key: 'transferFeeCents',
    label: 'Transfer fee',
    helper: 'Charged to the sender for each transfer.'
  },
  {
    key: 'staffApprovalLimitCents',
    label: 'Staff approval limit',
    helper: 'The largest deposit or withdrawal staff can approve.'
  },
  {
    key: 'twoFactorTransferThresholdCents',
    label: 'Two-factor transfer threshold',
    helper: 'Transfers above this amount ask for a code emailed to the customer.'
  }
];

export type RuleMeta = {
  key: RuleKey;
  title: string;
  unit: 'money' | 'count';
  countKey: string;
  fallbackCount: number;
};

export const ruleMeta: RuleMeta[] = [
  { key: 'LARGE_TRANSACTION', title: 'Large transaction', unit: 'money', countKey: 'largeTransaction', fallbackCount: 14 },
  { key: 'RAPID_TRANSFERS', title: 'Rapid transfers', unit: 'count', countKey: 'rapidTransfers', fallbackCount: 6 },
  { key: 'NEW_RECIPIENT', title: 'New recipient, high amount', unit: 'money', countKey: 'newRecipient', fallbackCount: 9 },
  { key: 'FAILED_PIN', title: 'Failed PIN attempts', unit: 'count', countKey: 'failedPin', fallbackCount: 3 }
];

export const changeLabels: Record<string, string> = {
  dailyTransferLimitCents: 'Daily transfer limit',
  maximumSingleTransactionCents: 'Maximum single transaction',
  minimumBalanceCents: 'Minimum account balance',
  transferFeeCents: 'Transfer fee',
  staffApprovalLimitCents: 'Staff approval limit',
  twoFactorTransferThresholdCents: 'Two-factor transfer threshold',
  requirePin: 'Require transaction PIN',
  requireTwoFactor: 'Two-factor confirmation',
  sessionTimeoutMinutes: 'Session timeout',
  failedLoginLockCount: 'Lock account after failed sign-ins',
  rule_LARGE_TRANSACTION_enabled: 'Large transaction rule',
  rule_LARGE_TRANSACTION_threshold: 'Large transaction threshold',
  rule_RAPID_TRANSFERS_enabled: 'Rapid transfers rule',
  rule_RAPID_TRANSFERS_threshold: 'Rapid transfers threshold',
  rule_NEW_RECIPIENT_enabled: 'New recipient rule',
  rule_NEW_RECIPIENT_threshold: 'New recipient threshold',
  rule_FAILED_PIN_enabled: 'Failed PIN attempts rule',
  rule_FAILED_PIN_threshold: 'Failed PIN attempts threshold'
};

export const sessionTimeoutOptions = [
  { value: '15', label: '15 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '60', label: '1 hour' }
];

export const lockoutOptions = [
  { value: '3', label: '3 attempts' },
  { value: '5', label: '5 attempts' },
  { value: '10', label: '10 attempts' }
];

export const staffCanDo = [
  'Register and verify customers',
  'Create customer accounts',
  'Review and flag transactions',
  'Approve routine deposits and withdrawals',
  'Add notes and forward loan applications'
];

export const staffCannotDo = [
  'Approve or reject loans',
  'Approve their own requests',
  'Block or deactivate customers',
  'Change limits or anything on this page'
];
