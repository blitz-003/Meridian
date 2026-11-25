import { describe, expect, it } from 'vitest';
import { formatAccountNumber, formatMoney, parseMoneyToCents } from './money';

describe('money helpers', () => {
  it('formats cents as USD', () => {
    expect(formatMoney(2486050)).toBe('$24,860.50');
  });

  it('parses user input into integer cents', () => {
    expect(parseMoneyToCents('$1,250.75')).toBe(125075);
    expect(parseMoneyToCents(250)).toBe(25000);
  });

  it('groups account numbers in fours', () => {
    expect(formatAccountNumber('100244719083')).toBe('1002 4471 9083');
  });
});
