// Admin panel. Body: { action, ...args }.
//
// Two gates, as on the website:
//   1. The signed-in account must have profiles.is_admin = true.
//   2. The panel must be unlocked with the shared admin username/password, stored as the secrets
//      ADMIN_PANEL_USERNAME and ADMIN_PANEL_PASSWORD. An unlock lasts UNLOCK_HOURS or until "Lock".
//
// Actions: status, unlock { username, password }, lock — need gate 1 only.
//          stats, users, setAdmin { userId, isAdmin },
//          sendPush { audience: 'me' | 'everyone', title, body } — need both gates.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { withSupabase } from 'npm:@supabase/server@1';

import { json, readBody, text } from '../_shared/http.ts';
import { sendPush } from '../_shared/push.ts';

const UNLOCK_HOURS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

type AdminSession = {
  unlocked_until: string | null;
  failed_attempts: number;
  first_failed_at: string | null;
};

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const userId = ctx.userClaims!.id;
    const db = ctx.supabaseAdmin;
    const body = await readBody(req);
    if (!body) return json({ message: 'Invalid request data' }, 400);

    try {
      const { data: profile, error: profileError } = await db
        .from('profiles')
        .select('is_admin')
        .eq('id', userId)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile?.is_admin) return json({ message: 'Admin access required' }, 403);

      const { data: session, error: sessionError } = await db
        .from('admin_sessions')
        .select('unlocked_until, failed_attempts, first_failed_at')
        .eq('user_id', userId)
        .maybeSingle<AdminSession>();
      if (sessionError) throw sessionError;
      const unlocked = !!session?.unlocked_until && new Date(session.unlocked_until) > new Date();

      switch (body.action) {
        case 'status':
          return json({ unlocked });

        case 'unlock':
          return await unlock(db, userId, session, body);

        case 'lock': {
          const { error } = await db.from('admin_sessions').update({ unlocked_until: null }).eq('user_id', userId);
          if (error) throw error;
          return json({ unlocked: false });
        }
      }

      if (!unlocked) return json({ message: 'The admin panel is locked.', code: 'ADMIN_LOCKED' }, 403);

      switch (body.action) {
        case 'stats': {
          const { data, error } = await db.rpc('admin_stats');
          if (error) throw error;
          return json(data);
        }

        case 'users': {
          const { data, error } = await db.rpc('admin_list_users');
          if (error) throw error;
          return json(data);
        }

        case 'setAdmin': {
          const targetId = body.userId;
          const makeAdmin = body.isAdmin;
          if (typeof targetId !== 'string' || typeof makeAdmin !== 'boolean') {
            return json({ message: 'Invalid request data' }, 400);
          }
          if (!makeAdmin && targetId === userId) {
            const { count, error } = await db
              .from('profiles')
              .select('id', { count: 'exact', head: true })
              .eq('is_admin', true);
            if (error) throw error;
            if ((count ?? 0) <= 1) {
              return json({ message: 'You cannot remove your own admin access — you are the only admin.' }, 400);
            }
          }
          const { data, error } = await db
            .from('profiles')
            .update({ is_admin: makeAdmin })
            .eq('id', targetId)
            .select('id, is_admin')
            .maybeSingle();
          if (error) throw error;
          if (!data) return json({ message: 'User not found' }, 404);
          return json({ id: data.id, isAdmin: data.is_admin });
        }

        // Push notification to the admin's own phones (a test) or to every user (an announcement).
        case 'sendPush': {
          const title = text(body, 'title', 65);
          const message = text(body, 'body', 240);
          const audience = body.audience;
          if (!title || !message || (audience !== 'me' && audience !== 'everyone')) {
            return json({ message: 'Invalid request data' }, 400);
          }
          const sent = await sendPush(db, audience === 'me' ? [userId] : null, {
            title,
            body: message,
            channelId: 'announcements',
          });
          return json({ sent });
        }

        default:
          return json({ message: 'Unknown action' }, 400);
      }
    } catch (error) {
      console.error('admin failed:', error);
      return json({ message: 'Something went wrong. Please try again.' }, 500);
    }
  }),
};

async function unlock(
  db: SupabaseClient,
  userId: string,
  session: AdminSession | null,
  body: Record<string, unknown>,
) {
  const now = Date.now();
  const windowOpen = !!session?.first_failed_at && now - new Date(session.first_failed_at).getTime() < ATTEMPT_WINDOW_MS;
  if (windowOpen && session!.failed_attempts >= MAX_FAILED_ATTEMPTS) {
    const minutesLeft = Math.ceil(
      (ATTEMPT_WINDOW_MS - (now - new Date(session!.first_failed_at!).getTime())) / 60_000,
    );
    return json({ message: `Too many failed attempts. Try again in ${minutesLeft} minute(s).` }, 429);
  }

  // Trim stray whitespace from the configured secrets (e.g. a newline pasted by accident).
  const expectedUser = (Deno.env.get('ADMIN_PANEL_USERNAME') ?? '').trim();
  const expectedPass = (Deno.env.get('ADMIN_PANEL_PASSWORD') ?? '').trim();
  if (!expectedUser || !expectedPass) {
    console.error('ADMIN_PANEL_USERNAME or ADMIN_PANEL_PASSWORD is not set');
    return json({ message: 'Admin panel credentials are not configured.' }, 500);
  }

  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password.trim() : '';
  if (!username || !password) return json({ message: 'Username and password are required.' }, 400);

  const userOk = await sameSecret(username, expectedUser);
  const passOk = await sameSecret(password, expectedPass);

  if (!userOk || !passOk) {
    const { error } = await db.from('admin_sessions').upsert({
      user_id: userId,
      unlocked_until: session?.unlocked_until ?? null,
      failed_attempts: windowOpen ? session!.failed_attempts + 1 : 1,
      first_failed_at: windowOpen ? session!.first_failed_at : new Date(now).toISOString(),
    });
    if (error) throw error;
    // 403, not 401: the app treats any 401 as "signed out".
    return json({ message: 'Invalid username or password.' }, 403);
  }

  const { error } = await db.from('admin_sessions').upsert({
    user_id: userId,
    unlocked_until: new Date(now + UNLOCK_HOURS * 60 * 60 * 1000).toISOString(),
    failed_attempts: 0,
    first_failed_at: null,
  });
  if (error) throw error;
  return json({ unlocked: true });
}

// Compares two secrets in constant time (hashing first makes the lengths equal).
async function sameSecret(a: string, b: string) {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  const x = new Uint8Array(hashA);
  const y = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
