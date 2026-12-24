import type { generateFinancialHealthReport } from '@/app/api/tools';

export type Profile = Parameters<typeof generateFinancialHealthReport>[0];

interface Totals {
  income?: number;
  expenses?: number;
  debt?: number;
  savings?: number;
}

/** Builds a profile from its totals, so each test shows only what matters. */
export function profileWith(
  { income = 4000, expenses = 2000, debt = 0, savings = 12000 }: Totals = {},
  overrides: Partial<Profile> = {}
): Profile {
  return {
    personalInfo: {
      name: 'Test User',
      age: 30,
      location: 'Quito',
      familyStatus: 'Single',
    },
    incomes: [{ source: 'Salary', amount: income, frequency: 'monthly' }],
    expenses: [{ category: 'Housing', amount: expenses }],
    debts: debt > 0 ? [{ type: 'Loan', amount: debt }] : [],
    savings: [{ type: 'Savings account', amount: savings }],
    goals: [],
    ...overrides,
  };
}
