import { describe, expect, it } from 'vitest';
import {
  FinancialHealthReportSchema,
  generateFinancialHealthReport,
} from '@/app/api/tools';
import { profileWith } from './profile';

const reportFor = (...args: Parameters<typeof profileWith>) =>
  generateFinancialHealthReport(profileWith(...args));

const recommendationIds = (...args: Parameters<typeof profileWith>) =>
  reportFor(...args).recommendations.map(({ id }) => id);

describe('totals', () => {
  it('adds up every income, expense, debt and savings entry', () => {
    const { breakdown } = reportFor(
      {},
      {
        incomes: [
          { source: 'Salary', amount: 3000, frequency: 'monthly' },
          { source: 'Freelance', amount: 1000, frequency: 'monthly' },
        ],
        expenses: [
          { category: 'Housing', amount: 1500 },
          { category: 'Food', amount: 500 },
        ],
        debts: [
          { type: 'Credit card', amount: 2000 },
          { type: 'Car loan', amount: 4000 },
        ],
        savings: [
          { type: 'Emergency fund', amount: 5000 },
          { type: 'Investments', amount: 7000 },
        ],
      }
    );

    expect(breakdown).toEqual({
      totalMonthlyIncome: 4000,
      totalMonthlyExpenses: 2000,
      totalDebt: 6000,
      totalSavings: 12000,
      netWorth: 6000,
      disposableIncome: 2000,
      expenseCategories: [
        { category: 'Housing', amount: 1500, percentage: 75 },
        { category: 'Food', amount: 500, percentage: 25 },
      ],
    });
  });

  it('counts yearly and weekly income by its monthly amount', () => {
    const { breakdown } = reportFor(
      {},
      {
        incomes: [
          { source: 'Salary', amount: 60000, frequency: 'yearly' },
          { source: 'Tutoring', amount: 300, frequency: 'weekly' },
        ],
      }
    );

    expect(breakdown.totalMonthlyIncome).toBe(6300);
  });
});

describe('metric thresholds', () => {
  it.each([
    [3000, 'excellent'],
    [3001, 'good'],
    [4320, 'good'],
    [4321, 'fair'],
    [6000, 'fair'],
    [6001, 'poor'],
  ])('rates a debt of %i against 12000 a year as %s', (debt, status) => {
    const { metrics } = reportFor({ income: 1000, debt });
    expect(metrics.debtToIncomeRatio.status).toBe(status);
  });

  it.each([
    [800, 'excellent'],
    [801, 'good'],
    [850, 'good'],
    [851, 'fair'],
    [900, 'fair'],
    [901, 'poor'],
    [1000, 'poor'],
    [1001, 'critical'],
  ])('rates spending %i out of 1000 as %s', (expenses, status) => {
    const { metrics } = reportFor({ income: 1000, expenses });
    expect(metrics.savingsRate.status).toBe(status);
  });

  it.each([
    [6000, 'excellent'],
    [5999, 'good'],
    [3000, 'good'],
    [2999, 'fair'],
    [1000, 'fair'],
    [999, 'poor'],
  ])('rates %i saved against 1000 a month as %s', (savings, status) => {
    const { metrics } = reportFor({ expenses: 1000, savings });
    expect(metrics.emergencyFund.status).toBe(status);
  });

  it('rounds percentages and months to two decimals', () => {
    const { metrics } = reportFor({
      income: 3000,
      expenses: 3200,
      debt: 20000,
      savings: 1000,
    });

    expect(metrics.debtToIncomeRatio.percentage).toBe(55.56);
    expect(metrics.savingsRate.percentage).toBe(-6.67);
    expect(metrics.emergencyFund.monthsCovered).toBe(0.31);
    expect(metrics.debtLoad).toEqual({
      totalDebt: 20000,
      status: 'concerning',
    });
  });
});

describe('health score', () => {
  it.each([
    ['A', 100, { income: 4000, expenses: 2000, savings: 12000 }],
    ['B', 80, { income: 4000, expenses: 3500, savings: 7000 }],
    ['C', 70, { income: 4000, expenses: 3700, savings: 7400 }],
    ['D', 60, { income: 4000, expenses: 3700, savings: 3000 }],
    ['F', 55, { income: 4000, expenses: 3500, savings: 7000, debt: 14400 }],
  ])('gives a %s with %i points', (overall, grade, totals) => {
    expect(reportFor(totals).healthScore).toMatchObject({ overall, grade });
  });

  it('never goes below zero', () => {
    const { healthScore } = reportFor({
      income: 3000,
      expenses: 3200,
      debt: 20000,
      savings: 1000,
    });
    expect(healthScore).toMatchObject({ overall: 'F', grade: 0 });
  });
});

describe('recommendations', () => {
  it('only suggests reviewing the largest expense when finances are healthy', () => {
    expect(recommendationIds()).toEqual(['optimize-expenses']);
  });

  it('puts the emergency fund and debt first when money is tight', () => {
    expect(
      recommendationIds({
        income: 3000,
        expenses: 3200,
        debt: 20000,
        savings: 1000,
      })
    ).toEqual([
      'emergency-fund',
      'debt-reduction',
      'increase-savings',
      'optimize-expenses',
      'increase-income',
    ]);
  });

  it('suggests delaying short-term goals only while there is debt', () => {
    const goals = [{ title: 'Buy a car', type: 'short-term' }];

    expect(recommendationIds({ debt: 1000 }, { goals })).toContain(
      'prioritize-goals'
    );
    expect(recommendationIds({ debt: 0 }, { goals })).not.toContain(
      'prioritize-goals'
    );
  });
});

describe('projections', () => {
  it('projects savings, debt and net worth at one and five years', () => {
    const { projections } = reportFor({
      income: 5000,
      expenses: 2000,
      debt: 6000,
      savings: 12000,
    });

    expect(projections).toEqual({
      oneYear: { netWorth: 45000, savings: 48000, debtReduction: 3000 },
      fiveYear: { netWorth: 198024, savings: 198024, debtReduction: 6000 },
    });
  });

  it('projects no progress when expenses are above income', () => {
    const { projections } = reportFor({
      income: 3000,
      expenses: 3200,
      debt: 20000,
      savings: 1000,
    });

    expect(projections.oneYear).toEqual({
      netWorth: -19000,
      savings: 1000,
      debtReduction: 0,
    });
  });
});

describe('report format', () => {
  it('matches the schema the interface reads', () => {
    expect(() =>
      FinancialHealthReportSchema.parse(reportFor({ debt: 6000 }))
    ).not.toThrow();
  });

  it('returns finite numbers for an empty profile', () => {
    const report = reportFor(
      {},
      { incomes: [], expenses: [], debts: [], savings: [] }
    );

    expect(FinancialHealthReportSchema.safeParse(report).success).toBe(true);
    expect(report.metrics.debtToIncomeRatio.percentage).toBe(0);
    expect(report.metrics.savingsRate.percentage).toBe(0);
    expect(report.metrics.emergencyFund.monthsCovered).toBe(0);
  });
});
