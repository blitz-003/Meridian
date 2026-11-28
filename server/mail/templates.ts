export type MailTemplateName =
  | 'twoFactorCode'
  | 'moneyReceived'
  | 'transferCompleted'
  | 'depositApproved'
  | 'depositRejected'
  | 'withdrawalApproved'
  | 'withdrawalRejected'
  | 'loanApproved'
  | 'loanRejected'
  | 'suspiciousFlagRaised';

export interface MailTemplateData {
  code?: string;
  action?: string;
  amountCents?: number;
  accountNumber?: string;
  counterparty?: string;
  reference?: string;
  reason?: string;
  note?: string;
  loanType?: string;
}

export interface RenderedMail {
  subject: string;
  text: string;
}

export function formatMailMoney(amountCents?: number): string {
  if (typeof amountCents !== 'number' || !Number.isFinite(amountCents)) return '';
  return `$${(Number(amountCents) / 100).toFixed(2)}`;
}

function suffix(value?: string | null): string {
  return value ? ` ${value}` : '';
}

const templates: Record<MailTemplateName, (data: MailTemplateData) => RenderedMail> = {
  twoFactorCode: (data) => ({
    subject: 'Your Meridian verification code',
    text: `Your verification code is ${data.code ?? ''}. Use it to complete ${data.action ?? 'this request'}. The code expires in 5 minutes. If you did not request this, you can ignore this email.`
  }),
  moneyReceived: (data) => ({
    subject: 'Money received',
    text: `You received ${formatMailMoney(data.amountCents)} into account ${data.accountNumber ?? 'your account'}.${suffix(data.counterparty ? `From ${data.counterparty}.` : '')}${suffix(data.reference ? `Reference ${data.reference}.` : '')}`
  }),
  transferCompleted: (data) => ({
    subject: 'Transfer completed',
    text: `Your transfer of ${formatMailMoney(data.amountCents)}${suffix(data.counterparty ? ` to ${data.counterparty}` : '')} completed successfully.${suffix(data.reference ? ` Reference ${data.reference}.` : '')}`
  }),
  depositApproved: (data) => ({
    subject: 'Deposit approved',
    text: `Your deposit${suffix(data.reference ? ` ${data.reference}` : '')} of ${formatMailMoney(data.amountCents)} was approved and credited.`
  }),
  depositRejected: (data) => ({
    subject: 'Deposit rejected',
    text: `Your deposit${suffix(data.reference ? ` ${data.reference}` : '')} of ${formatMailMoney(data.amountCents)} was rejected.${suffix(data.reason)}`
  }),
  withdrawalApproved: (data) => ({
    subject: 'Withdrawal approved',
    text: `Your withdrawal${suffix(data.reference ? ` ${data.reference}` : '')} of ${formatMailMoney(data.amountCents)} was approved.`
  }),
  withdrawalRejected: (data) => ({
    subject: 'Withdrawal rejected',
    text: `Your withdrawal${suffix(data.reference ? ` ${data.reference}` : '')} of ${formatMailMoney(data.amountCents)} was rejected.${suffix(data.reason)}`
  }),
  loanApproved: (data) => ({
    subject: 'Loan approved',
    text: `Your ${data.loanType ?? 'loan'} application was approved and disbursed.${suffix(data.amountCents !== undefined ? ` Amount: ${formatMailMoney(data.amountCents)}.` : '')}${suffix(data.reference ? ` Reference ${data.reference}.` : '')}`
  }),
  loanRejected: (data) => ({
    subject: 'Loan application rejected',
    text: `Your ${data.loanType ?? 'loan'} application was rejected.${suffix(data.reason)}`
  }),
  suspiciousFlagRaised: (data) => ({
    subject: 'Suspicious transaction flagged',
    text: `A suspicious transaction was flagged for ${data.reason ?? 'review'}.${suffix(data.reference ? ` Transaction ${data.reference}.` : '')}${suffix(data.note)}`
  })
};

export function renderMailTemplate(template: MailTemplateName, data: MailTemplateData): RenderedMail {
  const render = templates[template] ?? templates.suspiciousFlagRaised;
  return render(data);
}
