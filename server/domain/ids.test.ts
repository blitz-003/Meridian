import { describe, expect, it } from 'vitest';
import { nextAccountNumber, nextRequestReference, nextTransactionReference } from '@/server/domain/ids';

describe('reference generators', () => {
  it('generates dated transaction references', () => {
    const reference = nextTransactionReference(new Date('2026-11-22T14:32:00.000Z'));
    expect(reference).toMatch(/^MRD-20261122-\d{5}$/);
  });

  it('generates request references', () => {
    expect(nextRequestReference()).toMatch(/^REQ-\d{4}$/);
  });

  it('generates 12 digit account numbers', () => {
    expect(nextAccountNumber()).toMatch(/^\d{12}$/);
  });
});
