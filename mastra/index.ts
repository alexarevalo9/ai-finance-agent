import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';
import { LibSQLStore } from '@mastra/libsql';
import { financialProfileAgent } from './agents/financial-profile-agent';
import { financialHealthAgent } from './agents/financial-health-agent';
import { budgetGeneratorAgent } from './agents/budget-generator-agent';

export const mastra = new Mastra({
  agents: {
    financialProfileAgent,
    financialHealthAgent,
    budgetGeneratorAgent,
  },
  storage: new LibSQLStore({
    url: ':memory:',
  }),
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
});
