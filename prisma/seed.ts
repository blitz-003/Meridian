import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

function cents(n: number) { return Math.round(n); }
function d(iso: string) { return new Date(iso); }
const hash = (s: string) => bcrypt.hash(s, 10);

async function reset() {
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await (prisma as any).verificationChallenge.deleteMany();
  await prisma.flag.deleteMany();
  await prisma.repaymentScheduleItem.deleteMany();
  await prisma.loanNote.deleteMany();
  await prisma.loan.deleteMany();
  await prisma.moneyRequest.deleteMany();
  await prisma.ledgerEntry.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.bankSettings.deleteMany();
  await prisma.session.deleteMany();
  await prisma.nextAuthAccount.deleteMany();
  await prisma.verificationToken.deleteMany();
  await prisma.bankAccount.deleteMany();
  await prisma.user.deleteMany();
}

async function main() {
  await reset();
  const [pw, pin, systemPasswordHash, systemPinHash] = await Promise.all([
    hash('Demo@1234'),
    hash('1234'),
    hash(randomBytes(32).toString('hex')),
    hash(randomBytes(32).toString('hex'))
  ]);

  await prisma.user.upsert({
    where: { email: 'system@meridian.internal' },
    update: { role: 'STAFF', status: 'INACTIVE' },
    create: {
      id: 'usr_system',
      name: 'Meridian System',
      email: 'system@meridian.internal',
      phone: '+8801700000000',
      passwordHash: systemPasswordHash,
      pinHash: systemPinHash,
      role: 'STAFF',
      status: 'INACTIVE',
      verificationStatus: 'VERIFIED',
      mustChangePin: false
    }
  });

  const amina = await prisma.user.create({ data: { id: 'usr_amina', name: 'Amina Rahman', email: 'amina@demo.meridian.bank', phone: '+8801700000001', passwordHash: pw, pinHash: pin, role: 'CUSTOMER', status: 'ACTIVE', verificationStatus: 'VERIFIED', mustChangePin: false } });
  const nadia = await prisma.user.create({ data: { id: 'usr_nadia', name: 'Nadia Karim', email: 'nadia@demo.meridian.bank', phone: '+8801700000002', passwordHash: pw, pinHash: pin, role: 'STAFF', status: 'ACTIVE', verificationStatus: 'VERIFIED', mustChangePin: false } });
  const farid = await prisma.user.create({ data: { id: 'usr_farid', name: 'Farid Hossain', email: 'farid@demo.meridian.bank', phone: '+8801700000003', passwordHash: pw, pinHash: pin, role: 'ADMIN', status: 'ACTIVE', verificationStatus: 'VERIFIED', mustChangePin: false } });

  const rahim = await prisma.user.create({ data: { id: 'usr_rahim', name: 'Rahim Traders', email: 'rahim@demo.meridian.bank', phone: '+8801700000004', passwordHash: pw, pinHash: pin, role: 'CUSTOMER', status: 'ACTIVE', verificationStatus: 'VERIFIED' } });
  const lamia = await prisma.user.create({ data: { id: 'usr_lamia', name: 'Lamia Chowdhury', email: 'lamia@demo.meridian.bank', phone: '+8801700000005', passwordHash: pw, pinHash: pin, role: 'CUSTOMER', status: 'ACTIVE', verificationStatus: 'VERIFIED' } });
  const nusrat = await prisma.user.create({ data: { id: 'usr_nusrat', name: 'Nusrat Jahan', email: 'nusrat@demo.meridian.bank', phone: '+8801700000006', passwordHash: pw, pinHash: pin, role: 'CUSTOMER', status: 'ACTIVE', verificationStatus: 'PENDING' } });
  const karim = await prisma.user.create({ data: { id: 'usr_karim', name: 'Karim Uddin', email: 'karim@demo.meridian.bank', phone: '+8801700000007', passwordHash: pw, pinHash: pin, role: 'CUSTOMER', status: 'ACTIVE', verificationStatus: 'VERIFIED' } });

  const settings = await prisma.bankSettings.create({
    data: {
      id: 'default',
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
      rulesJson: [
        { key: 'LARGE_TRANSACTION', enabled: true, threshold: 500000 },
        { key: 'RAPID_TRANSFERS', enabled: true, threshold: 3 },
        { key: 'NEW_RECIPIENT', enabled: true, threshold: 1 },
        { key: 'FAILED_PIN', enabled: true, threshold: 5 }
      ] as any
    } as any
  });

  const mkAcc = async (id: string, number: string, customerId: string, type: any, balanceCents: number) => prisma.bankAccount.create({ data: { id, number, customerId, type, status: 'ACTIVE', balanceCents, dailyLimitCents: settings.dailyTransferLimitCents, perTransferLimitCents: settings.maximumSingleTransactionCents, minimumBalanceCents: settings.minimumBalanceCents, openedAt: d('2025-01-15T00:00:00.000Z') } });

  const aSavings = await mkAcc('acc_savings_amina', '100244719083', amina.id, 'SAVINGS', 0);
  const aCurrent = await mkAcc('acc_current_amina', '100255201174', amina.id, 'CURRENT', 0);
  const aBusiness = await mkAcc('acc_business_amina', '100288305561', amina.id, 'BUSINESS', 0);
  const rahimAcc = await mkAcc('acc_rahim_business', '100277810042', rahim.id, 'BUSINESS', 850000);
  const lamiaAcc = await mkAcc('acc_lamia_savings', '100290142276', lamia.id, 'SAVINGS', 420000);
  const nusratAcc = await mkAcc('acc_nusrat_current', '100266438830', nusrat.id, 'CURRENT', 265000);
  const karimAcc = await mkAcc('acc_karim_savings', '100233344455', karim.id, 'SAVINGS', 390000);

  const balances = new Map<string, number>([[aSavings.id,0],[aCurrent.id,0],[aBusiness.id,0],[rahimAcc.id,850000],[lamiaAcc.id,420000],[nusratAcc.id,265000],[karimAcc.id,390000]]);
  let txSeq = 48000;
  const mkRef = (dt: Date) => `MRD-${dt.getUTCFullYear()}${String(dt.getUTCMonth()+1).padStart(2,'0')}${String(dt.getUTCDate()).padStart(2,'0')}-${txSeq++}`;

  async function createTx(data: any) {
    const tx = await prisma.transaction.create({ data });
    if (data.status === 'COMPLETED') {
      if (data.fromAccountId) {
        const b = (balances.get(data.fromAccountId) ?? 0) - data.amountCents - (data.feeCents ?? 0);
        balances.set(data.fromAccountId, b);
        await prisma.ledgerEntry.create({ data: { transactionId: tx.id, accountId: data.fromAccountId, direction: 'DEBIT', amountCents: data.amountCents + (data.feeCents ?? 0), balanceAfterCents: b, createdAt: data.createdAt } });
      }
      if (data.toAccountId) {
        const b = (balances.get(data.toAccountId) ?? 0) + data.amountCents;
        balances.set(data.toAccountId, b);
        await prisma.ledgerEntry.create({ data: { transactionId: tx.id, accountId: data.toAccountId, direction: 'CREDIT', amountCents: data.amountCents, balanceAfterCents: b, createdAt: data.createdAt } });
      }
    }
    return tx;
  }

  const baseMonths = [
    '2026-06-05','2026-07-05','2026-08-05','2026-09-05','2026-10-05','2026-11-05'
  ];
  for (let i = 0; i < baseMonths.length; i++) {
    const m = baseMonths[i];
    await createTx({ reference: mkRef(new Date(m)), type: 'DEPOSIT', status: 'COMPLETED', amountCents: 450000 + i*15000, feeCents: 0, description: 'Salary deposit', toAccountId: aSavings.id, initiatedByUserId: amina.id, createdAt: d(`${m}T09:00:00.000Z`), updatedAt: d(`${m}T09:00:00.000Z`) });
    await createTx({ reference: mkRef(new Date(m)), type: 'WITHDRAWAL', status: 'COMPLETED', amountCents: 120000 + i*5000, feeCents: 0, description: 'ATM withdrawal', fromAccountId: aSavings.id, initiatedByUserId: amina.id, createdAt: d(`${m.slice(0,8)}12T12:00:00.000Z`), updatedAt: d(`${m.slice(0,8)}12T12:00:00.000Z`) });
    const outRef = mkRef(new Date(m));
    await createTx({ reference: outRef, type: 'FUND_TRANSFER', status: 'COMPLETED', amountCents: 25000 + i*2000, feeCents: 0, description: 'Transfer to Rahim Traders', fromAccountId: aSavings.id, toAccountId: rahimAcc.id, initiatedByUserId: amina.id, createdAt: d(`${m.slice(0,8)}20T14:30:00.000Z`), updatedAt: d(`${m.slice(0,8)}20T14:30:00.000Z`) });
    await createTx({ reference: `${outRef}-IN`, type: 'FUND_TRANSFER', status: 'COMPLETED', amountCents: 25000 + i*2000, feeCents: 0, description: 'Transfer to Rahim Traders', fromAccountId: aSavings.id, toAccountId: rahimAcc.id, initiatedByUserId: amina.id, createdAt: d(`${m.slice(0,8)}20T14:30:00.000Z`), updatedAt: d(`${m.slice(0,8)}20T14:30:00.000Z`) });
  }

  await createTx({ reference: mkRef(d('2026-10-10T10:00:00Z')), type: 'DEPOSIT', status: 'COMPLETED', amountCents: 600000, feeCents: 0, description: 'Business invoice payment', toAccountId: aBusiness.id, initiatedByUserId: amina.id, createdAt: d('2026-10-10T10:00:00.000Z'), updatedAt: d('2026-10-10T10:00:00.000Z') });
  await createTx({ reference: mkRef(d('2026-11-02T10:00:00Z')), type: 'DEPOSIT', status: 'COMPLETED', amountCents: 500000, feeCents: 0, description: 'Client settlement', toAccountId: aBusiness.id, initiatedByUserId: amina.id, createdAt: d('2026-11-02T10:00:00.000Z'), updatedAt: d('2026-11-02T10:00:00.000Z') });
  await createTx({ reference: mkRef(d('2026-11-10T10:00:00Z')), type: 'WITHDRAWAL', status: 'COMPLETED', amountCents: 80000, feeCents: 0, description: 'Office supplies', fromAccountId: aBusiness.id, initiatedByUserId: amina.id, createdAt: d('2026-11-10T10:00:00.000Z'), updatedAt: d('2026-11-10T10:00:00.000Z') });
  await createTx({ reference: mkRef(d('2026-09-15T10:00:00Z')), type: 'DEPOSIT', status: 'COMPLETED', amountCents: 350000, feeCents: 0, description: 'Freelance income', toAccountId: aCurrent.id, initiatedByUserId: amina.id, createdAt: d('2026-09-15T10:00:00.000Z'), updatedAt: d('2026-09-15T10:00:00.000Z') });
  await createTx({ reference: mkRef(d('2026-11-18T10:00:00Z')), type: 'WITHDRAWAL', status: 'COMPLETED', amountCents: 38000, feeCents: 0, description: 'Utility payment', fromAccountId: aCurrent.id, initiatedByUserId: amina.id, createdAt: d('2026-11-18T10:00:00.000Z'), updatedAt: d('2026-11-18T10:00:00.000Z') });

  const targetAmina = new Map([[aSavings.id, 2486050], [aCurrent.id, 312000], [aBusiness.id, 1248025]]);
  for (const [accId, target] of targetAmina.entries()) {
    const current = balances.get(accId) ?? 0;
    const diff = target - current;
    if (diff !== 0) {
      const type = diff > 0 ? 'DEPOSIT' : 'WITHDRAWAL';
      const amt = Math.abs(diff);
      const dt = d('2026-05-20T08:00:00.000Z');
      await createTx({ reference: mkRef(dt), type, status: 'COMPLETED', amountCents: amt, feeCents: 0, description: 'Opening balance adjustment', toAccountId: diff > 0 ? accId : null, fromAccountId: diff < 0 ? accId : null, initiatedByUserId: amina.id, createdAt: dt, updatedAt: dt });
    }
  }

  await createTx({ reference: mkRef(d('2026-11-21T09:00:00Z')), type: 'DEPOSIT', status: 'COMPLETED', amountCents: 150000, feeCents: 0, description: 'Cash deposit', toAccountId: lamiaAcc.id, initiatedByUserId: lamia.id, createdAt: d('2026-11-21T09:00:00.000Z'), updatedAt: d('2026-11-21T09:00:00.000Z') });
  await createTx({ reference: mkRef(d('2026-11-20T09:00:00Z')), type: 'WITHDRAWAL', status: 'COMPLETED', amountCents: 50000, feeCents: 0, description: 'Cash withdrawal', fromAccountId: nusratAcc.id, initiatedByUserId: nusrat.id, createdAt: d('2026-11-20T09:00:00.000Z'), updatedAt: d('2026-11-20T09:00:00.000Z') });

  for (const [id, bal] of balances.entries()) {
    await prisma.bankAccount.update({ where: { id }, data: { balanceCents: bal } });
  }

  const loanDisb = await prisma.transaction.create({ data: { id: 'txn_loan_disb_amina', reference: 'MRD-20260601-40001', type: 'LOAN_DISBURSEMENT', status: 'COMPLETED', amountCents: 500000, feeCents: 0, description: 'Personal loan disbursement LN-2041', toAccountId: aSavings.id, initiatedByUserId: farid.id, createdAt: d('2026-06-01T08:00:00.000Z'), updatedAt: d('2026-06-01T08:00:00.000Z') } });
  await prisma.ledgerEntry.create({ data: { transactionId: loanDisb.id, accountId: aSavings.id, direction: 'CREDIT', amountCents: 500000, balanceAfterCents: (await prisma.bankAccount.findUnique({ where: { id: aSavings.id } }))!.balanceCents + 500000 } });
  await prisma.bankAccount.update({ where: { id: aSavings.id }, data: { balanceCents: { increment: 500000 } } });

  const loan = await prisma.loan.create({ data: { id: 'loan_amina_2041', customerId: amina.id, accountId: aSavings.id, type: 'PERSONAL', status: 'ACTIVE', requestedAmountCents: 500000, approvedAmountCents: 500000, months: 12, interestRateBps: 900, monthlyIncomeCents: 1200000, employmentStatus: 'EMPLOYED', description: 'Home renovation', decidedByUserId: farid.id, decidedAt: d('2026-05-30T10:00:00.000Z'), disbursementTransactionId: loanDisb.id, createdAt: d('2026-05-25T10:00:00.000Z'), updatedAt: d('2026-11-20T10:00:00.000Z') } });
  await prisma.loanNote.create({ data: { loanId: loan.id, authorId: nadia.id, body: 'Verified income documents and forwarded for approval.', createdAt: d('2026-05-28T10:00:00.000Z') } });

  let remaining = 500000;
  for (let i = 1; i <= 12; i++) {
    const amt = i === 12 ? remaining : 43000;
    remaining = Math.max(0, remaining - amt);
    const due = new Date(Date.UTC(2026, 5 + i, 1));
    const paid = i <= 5;
    let txId: string | null = null;
    if (paid) {
      const payTx = await prisma.transaction.create({ data: { reference: `MRD-2026${String(6+i).padStart(2,'0')}01-41${String(i).padStart(3,'0')}`, type: 'LOAN_REPAYMENT', status: 'COMPLETED', amountCents: amt, feeCents: 0, description: `Loan repayment ${loan.id} installment ${i}`, fromAccountId: aSavings.id, initiatedByUserId: amina.id, createdAt: due, updatedAt: due } });
      await prisma.ledgerEntry.create({ data: { transactionId: payTx.id, accountId: aSavings.id, direction: 'DEBIT', amountCents: amt, balanceAfterCents: (await prisma.bankAccount.findUnique({ where: { id: aSavings.id } }))!.balanceCents - amt } });
      await prisma.bankAccount.update({ where: { id: aSavings.id }, data: { balanceCents: { decrement: amt } } });
      txId = payTx.id;
    }
    await prisma.repaymentScheduleItem.create({ data: { loanId: loan.id, sequence: i, dueDate: due, amountCents: amt, principalCents: amt, interestCents: 0, balanceAfterCents: remaining, status: paid ? 'PAID' : (i === 6 ? 'UPCOMING' : 'SCHEDULED'), transactionId: txId, paidAt: paid ? due : null } });
  }

  await prisma.moneyRequest.createMany({ data: [
    { id: 'req_dep_1', reference: 'REQ-1001', type: 'DEPOSIT', status: 'PENDING', customerId: amina.id, accountId: aSavings.id, amountCents: 75000, requestDate: d('2026-11-24T00:00:00.000Z'), description: 'Cheque deposit' },
    { id: 'req_wd_1', reference: 'REQ-1002', type: 'WITHDRAWAL', status: 'PENDING', customerId: lamia.id, accountId: lamiaAcc.id, amountCents: 30000, requestDate: d('2026-11-24T00:00:00.000Z'), description: 'Cash withdrawal' }
  ] });

  await prisma.loan.create({ data: { id: 'loan_pending_1', customerId: nusrat.id, accountId: nusratAcc.id, type: 'BUSINESS', status: 'PENDING', requestedAmountCents: 1200000, months: 24, interestRateBps: 1100, monthlyIncomeCents: 900000, employmentStatus: 'SELF_EMPLOYED', description: 'Inventory expansion', createdAt: d('2026-11-20T09:00:00.000Z'), updatedAt: d('2026-11-20T09:00:00.000Z') } });

  const flaggedTx = await prisma.transaction.findFirst({ where: { fromAccountId: aSavings.id, type: 'FUND_TRANSFER', status: 'COMPLETED' }, orderBy: { amountCents: 'desc' } });
  if (flaggedTx) await prisma.flag.create({ data: { transactionId: flaggedTx.id, reason: 'LARGE_TRANSACTION', note: 'Amount above normal pattern', flaggedByUserId: nadia.id, source: 'STAFF', status: 'OPEN' } });

  await (prisma.notification as any).createMany({ data: [
    { userId: amina.id, type: 'TRANSFER_COMPLETED', title: 'Transfer completed', body: 'Your recent transfer completed successfully.', relatedTransactionId: flaggedTx?.id ?? null, eventKey: `transfer-completed:${flaggedTx?.id ?? 'seed'}`, createdAt: d('2026-11-22T14:32:00.000Z') },
    { userId: amina.id, type: 'LOAN_APPROVED', title: 'Loan approved', body: 'Your personal loan was approved.', relatedLoanId: loan.id, eventKey: `loan:${loan.id}:approved`, createdAt: d('2026-05-30T10:00:00.000Z') },
    { userId: lamia.id, type: 'REQUEST_PENDING', title: 'Request submitted', body: 'Your withdrawal request is pending review.', eventKey: 'request:req_wd_1:pending', createdAt: d('2026-11-24T08:00:00.000Z') }
  ] });

  await prisma.auditLog.createMany({ data: [
    { actorId: farid.id, action: 'SETTINGS_UPDATED', entityType: 'BankSettings', entityId: 'default', afterJson: { staffApprovalLimitCents: settings.staffApprovalLimitCents } as any, createdAt: d('2026-11-01T09:00:00.000Z') },
    { actorId: nadia.id, action: 'FLAG_CREATED', entityType: 'Flag', entityId: flaggedTx?.id ?? 'unknown', afterJson: { reason: 'LARGE_TRANSACTION' } as any, createdAt: d('2026-11-22T15:00:00.000Z') },
    { actorId: farid.id, action: 'LOAN_APPROVED', entityType: 'Loan', entityId: loan.id, afterJson: { status: 'ACTIVE' } as any, createdAt: d('2026-05-30T10:00:00.000Z') }
  ] });

  console.log('Seed complete');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
