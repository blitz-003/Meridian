import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleApiError } from '@/server/api/errors';
import { getSelfRegistrationActorId, registerCustomer, registrationSchema } from '@/server/domain/registration';

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  findFirst: vi.fn(),
  transaction: vi.fn(),
  userCreate: vi.fn(),
  accountCreate: vi.fn(),
  auditCreate: vi.fn()
}));

vi.mock('@/server/data/prisma', () => ({
  prisma: {
    user: { findUnique: mocks.findUnique },
    bankSettings: { findFirst: mocks.findFirst },
    $transaction: mocks.transaction
  }
}));

const tx = {
  user: { create: mocks.userCreate },
  bankAccount: { create: mocks.accountCreate },
  auditLog: { create: mocks.auditCreate }
};

const validInput = {
  email: '  Jane@Example.COM ',
  username: '  janedoe  ',
  password: 'StrongPass123',
  confirmPassword: 'StrongPass123'
};

describe('self registration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findUnique.mockResolvedValue(null);
    mocks.findFirst.mockResolvedValue(null);
    mocks.transaction.mockImplementation(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx));
    mocks.userCreate.mockImplementation(async ({ data }: any) => ({ id: 'usr_new', ...data }));
    mocks.accountCreate.mockImplementation(async ({ data }: any) => ({ id: 'acc_new', ...data }));
    mocks.auditCreate.mockResolvedValue({ id: 'audit_new' });
  });

  it('accepts valid input and canonicalizes the email and username', () => {
    const result = registrationSchema.safeParse(validInput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('jane@example.com');
      expect(result.data.username).toBe('janedoe');
    }
  });

  it('rejects weak passwords, invalid emails and empty usernames', () => {
    expect(registrationSchema.safeParse({ ...validInput, password: 'short' }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...validInput, email: 'not-an-email' }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...validInput, username: '   ' }).success).toBe(false);
  });

  it('reports password confirmation mismatches on their own field', () => {
    const result = registrationSchema.safeParse({
      ...validInput,
      confirmPassword: 'Different123'
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join('.'));
      expect(paths).toContain('confirmPassword');
    }
  });

  it('rejects a duplicate email before writing anything', async () => {
    mocks.findUnique.mockResolvedValue({ id: 'usr_existing' });
    await expect(registerCustomer(registrationSchema.parse(validInput), 'usr_system')).rejects.toMatchObject({
      status: 409,
      code: 'EMAIL_EXISTS'
    });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('maps a Prisma unique violation to a 409 response', async () => {
    const error = new Prisma.PrismaClientKnownRequestError('Unique constraint failed on email', {
      code: 'P2002',
      clientVersion: '6.2.1',
      meta: { target: ['User_email_key'] }
    });
    const response = handleApiError(error);
    expect(response.status).toBe(409);
    const body: any = await response.json();
    expect(body.error.code).toBe('EMAIL_EXISTS');
  });

  it('stores bcrypt hashes and returns DTOs without hashes or credentials', async () => {
    mocks.findFirst.mockResolvedValue({
      dailyTransferLimitCents: 900000,
      maximumSingleTransactionCents: 400000,
      minimumBalanceCents: 20000
    });
    const result = await registerCustomer(registrationSchema.parse(validInput), 'usr_system');
    const userData = mocks.userCreate.mock.calls[0][0].data;

    expect(await bcrypt.compare(validInput.password, userData.passwordHash)).toBe(true);
    expect(await bcrypt.compare('1234', userData.pinHash)).toBe(true);

    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain('passwordHash');
    expect(serialized).not.toContain('pinHash');
    expect(serialized).not.toContain('nationalIdHash');
    expect(serialized).not.toContain(validInput.password);

    expect(mocks.accountCreate.mock.calls[0][0].data).toMatchObject({
      dailyLimitCents: 900000,
      perTransferLimitCents: 400000,
      minimumBalanceCents: 20000
    });
  });

  it('creates default customer, account and audit values', async () => {
    const result = await registerCustomer(registrationSchema.parse(validInput), 'usr_system');
    const userData = mocks.userCreate.mock.calls[0][0].data;
    const accountData = mocks.accountCreate.mock.calls[0][0].data;

    expect(userData).toMatchObject({
      name: 'janedoe',
      email: 'jane@example.com',
      phone: null,
      nationalIdHash: null,
      role: 'CUSTOMER',
      status: 'ACTIVE',
      verificationStatus: 'PENDING',
      mustChangePin: true
    });
    expect(accountData).toMatchObject({
      customerId: 'usr_new',
      type: 'SAVINGS',
      status: 'ACTIVE',
      balanceCents: 0,
      dailyLimitCents: 1000000,
      perTransferLimitCents: 500000,
      minimumBalanceCents: 10000
    });
    expect(accountData.number).toMatch(/^\d{12}$/);
    expect(mocks.auditCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: 'usr_system',
        action: 'CUSTOMER_SELF_REGISTERED',
        entityType: 'User',
        entityId: 'usr_new'
      })
    });
    expect(result.customer).toMatchObject({
      role: 'CUSTOMER',
      status: 'ACTIVE',
      verificationStatus: 'PENDING',
      mustChangePin: true
    });
    expect(result.account).toMatchObject({ customerName: 'janedoe', balanceCents: 0, availableCents: 0 });
  });

  it('finds the seeded system actor for audit entries', async () => {
    mocks.findUnique.mockResolvedValue({ id: 'usr_system' });
    await expect(getSelfRegistrationActorId()).resolves.toBe('usr_system');
    mocks.findUnique.mockResolvedValue(null);
    await expect(getSelfRegistrationActorId()).rejects.toMatchObject({
      status: 500,
      code: 'REGISTRATION_UNAVAILABLE'
    });
  });
});
