import { supabase } from './client';

/** Sends JSON to one of the app's API routes as the signed-in user. */
export async function authorizedPost(
  path: string,
  body: unknown
): Promise<Response> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  return fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(session && { Authorization: `Bearer ${session.access_token}` }),
    },
    body: JSON.stringify(body),
  });
}
