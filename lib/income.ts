const PAYMENTS_PER_YEAR: Record<string, number> = {
  weekly: 52,
  'per week': 52,
  biweekly: 26,
  'every two weeks': 26,
  'every 2 weeks': 26,
  fortnightly: 26,
  semimonthly: 24,
  'twice a month': 24,
  monthly: 12,
  'per month': 12,
  quarterly: 4,
  'per quarter': 4,
  yearly: 1,
  annual: 1,
  annually: 1,
  'per year': 1,
};

/**
 * Converts an income to its monthly amount, rounded to cents.
 * The frequency is written by the model, so an unknown one counts as monthly.
 */
export function toMonthlyAmount(amount: number, frequency?: string): number {
  const key = (frequency ?? '')
    .trim()
    .toLowerCase()
    .replace(/^(bi|semi)[\s-]+/, '$1');
  const paymentsPerYear = PAYMENTS_PER_YEAR[key] ?? 12;

  return Math.round(((amount * paymentsPerYear) / 12) * 100) / 100;
}
