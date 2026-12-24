import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateText } from 'ai';
import { POST } from '@/app/api/financial-health/route';
import { generateFinancialHealthReport } from '@/app/api/tools';
import { supabase } from '@/lib/supabase/client';
import { profileWith } from './profile';

vi.mock('ai', async (importOriginal) => ({
  ...(await importOriginal<typeof import('ai')>()),
  generateText: vi.fn(),
}));

vi.mock('@/lib/supabase/client', () => ({
  supabase: { auth: { getUser: vi.fn() } },
}));

const profileData = profileWith({ debt: 6000 });

const post = (headers: HeadersInit = { Authorization: 'Bearer valid' }) =>
  POST(
    new Request('http://localhost/api/financial-health', {
      method: 'POST',
      headers,
      body: JSON.stringify({ sessionId: 'session-1', profileData }),
    })
  );

describe('POST /api/financial-health', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-01-01T00:00:00Z') });
    vi.mocked(supabase.auth.getUser)
      .mockReset()
      .mockImplementation(
        async (token) =>
          (token === 'valid'
            ? { data: { user: { id: 'user-1' } }, error: null }
            : { data: { user: null }, error: new Error('invalid') }) as Awaited<
            ReturnType<typeof supabase.auth.getUser>
          >
      );
    vi.mocked(generateText)
      .mockReset()
      .mockResolvedValue({ text: 'You owe 1 dollar.' } as Awaited<
        ReturnType<typeof generateText>
      >);

    return () => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    };
  });

  it.each([
    ['no token', {}],
    ['an invalid token', { Authorization: 'Bearer expired' }],
  ])(
    'rejects a request with %s before calling the model',
    async (_, headers) => {
      const response = await post(headers);

      expect(response.status).toBe(401);
      expect(generateText).not.toHaveBeenCalled();
    }
  );

  it('gives the model the numbers already calculated in code', async () => {
    await post();

    expect(generateText).toHaveBeenCalledOnce();
    expect(vi.mocked(generateText).mock.calls[0][0].prompt).toContain(
      JSON.stringify(generateFinancialHealthReport(profileData))
    );
  });

  it('returns the calculated report, whatever the model writes', async () => {
    const { message, sessionId } = await (await post()).json();
    const reportData = message.match(
      /<report-data>([\s\S]*?)<\/report-data>/
    )[1];

    expect(sessionId).toBe('session-1');
    expect(JSON.parse(reportData)).toEqual(
      generateFinancialHealthReport(profileData)
    );
    expect(message).toMatch(
      /<report-narrative>\s*You owe 1 dollar\.\s*<\/report-narrative>/
    );
  });
});
