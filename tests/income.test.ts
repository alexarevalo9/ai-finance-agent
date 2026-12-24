import { describe, expect, it } from 'vitest';
import { toMonthlyAmount } from '@/lib/income';

describe('toMonthlyAmount', () => {
  it.each([
    [300, 'weekly', 1300],
    [1200, 'biweekly', 2600],
    [1200, 'Bi-weekly', 2600],
    [1200, 'semi-monthly', 2400],
    [1200, 'monthly', 1200],
    [1200, 'quarterly', 400],
    [60000, 'yearly', 5000],
    [60000, ' Annually ', 5000],
  ])('converts %i %s to %i a month', (amount, frequency, monthly) => {
    expect(toMonthlyAmount(amount, frequency)).toBe(monthly);
  });

  it('rounds to cents', () => {
    expect(toMonthlyAmount(1000, 'yearly')).toBe(83.33);
  });

  it.each([undefined, '', 'sometimes'])(
    'counts an unknown frequency (%s) as monthly',
    (frequency) => {
      expect(toMonthlyAmount(1000, frequency)).toBe(1000);
    }
  );
});
