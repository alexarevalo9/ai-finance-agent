import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateText } from 'ai';
import { POST } from '@/app/api/financial-profile/chat/route';
import { supabase } from '@/lib/supabase/client';

vi.mock('ai', async (importOriginal) => ({
  ...(await importOriginal<typeof import('ai')>()),
  generateText: vi.fn(),
}));

vi.mock('@/lib/supabase/client', () => ({
  supabase: { auth: { getUser: vi.fn() } },
}));

const conversationHistory = [{ role: 'user', content: 'Hello' }];

const post = (headers: HeadersInit = { Authorization: 'Bearer valid' }) =>
  POST(
    new Request('http://localhost/api/financial-profile/chat', {
      method: 'POST',
      headers,
      body: JSON.stringify({ sessionId: 'session-1', conversationHistory }),
    })
  );

describe('POST /api/financial-profile/chat', () => {
  beforeEach(() => {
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
      .mockResolvedValue({ text: 'Welcome' } as Awaited<
        ReturnType<typeof generateText>
      >);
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

  it('answers a signed-in user', async () => {
    const response = await post();

    expect(await response.json()).toEqual({
      message: 'Welcome',
      sessionId: 'session-1',
    });
    expect(vi.mocked(generateText).mock.calls[0][0].messages).toEqual(
      conversationHistory
    );
  });
});
