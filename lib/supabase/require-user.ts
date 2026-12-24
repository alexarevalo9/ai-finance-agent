import { NextResponse } from 'next/server';
import { supabase } from './client';

/**
 * Checks the Supabase access token sent with an API request.
 * Returns a 401 response when it is missing or invalid, and null otherwise.
 */
export async function rejectUnauthenticated(
  request: Request
): Promise<NextResponse | null> {
  const token = request.headers
    .get('authorization')
    ?.match(/^Bearer (.+)$/i)?.[1];

  if (token) {
    const { data, error } = await supabase.auth.getUser(token);
    if (!error && data.user) return null;
  }

  return NextResponse.json({ error: 'Please sign in first' }, { status: 401 });
}
