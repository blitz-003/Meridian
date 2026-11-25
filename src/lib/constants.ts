export const DEMO_CREDENTIALS = [
  {
    role: 'CUSTOMER' as const,
    label: 'Customer',
    email: 'amina@demo.meridian.bank',
    password: 'Demo@1234',
    name: 'Amina Rahman'
  },
  {
    role: 'STAFF' as const,
    label: 'Bank staff',
    email: 'nadia@demo.meridian.bank',
    password: 'Demo@1234',
    name: 'Nadia Karim'
  },
  {
    role: 'ADMIN' as const,
    label: 'Admin',
    email: 'farid@demo.meridian.bank',
    password: 'Demo@1234',
    name: 'Farid Hossain'
  }
];

export const ROLE_HOME: Record<string, string> = {
  CUSTOMER: '/customer/overview',
  STAFF: '/staff/review',
  ADMIN: '/admin/overview'
};

export const ACCOUNT_TYPE_LABEL: Record<string, string> = {
  SAVINGS: 'Savings',
  CURRENT: 'Current',
  BUSINESS: 'Business'
};

export const TRANSACTION_TYPE_LABEL: Record<string, string> = {
  DEPOSIT: 'Deposit',
  WITHDRAWAL: 'Withdrawal',
  FUND_TRANSFER: 'Fund transfer',
  LOAN_DISBURSEMENT: 'Loan disbursement',
  LOAN_REPAYMENT: 'Loan repayment'
};
