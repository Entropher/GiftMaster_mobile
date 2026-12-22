// Sends push notifications through Expo's push service, which passes them on to Google (FCM) and
// Apple. Phones' addresses (Expo push tokens) are in the push_tokens table.
// Docs: https://docs.expo.dev/push-notifications/sending-notifications/
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const MESSAGES_PER_REQUEST = 100; // Expo's limit
const ROWS_PER_PAGE = 1000; // Supabase returns at most 1000 rows per query

export type PushMessage = {
  title: string;
  body: string;
  // Android notification channel, created by the app (src/lib/notifications.ts).
  channelId: 'announcements';
  // Screen the app opens when the notification is tapped, e.g. '/credits'.
  url?: string;
};

type Ticket = { status: 'ok' } | { status: 'error'; message: string; details?: { error?: string } };

// Sends the message to every phone of the given users, or of all users when userIds is null.
// Returns how many phones Expo accepted it for. Phones that were uninstalled are removed.
export async function sendPush(db: SupabaseClient, userIds: string[] | null, message: PushMessage) {
  const tokens = await loadTokens(db, userIds);
  let accepted = 0;
  const unregistered: string[] = [];

  for (let i = 0; i < tokens.length; i += MESSAGES_PER_REQUEST) {
    const batch = tokens.slice(i, i + MESSAGES_PER_REQUEST);
    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(
        batch.map((to) => ({
          to,
          title: message.title,
          body: message.body,
          channelId: message.channelId,
          sound: 'default', // iOS; on Android the channel decides
          data: message.url ? { url: message.url } : {},
        })),
      ),
    });
    if (!response.ok) throw new Error(`Expo push request failed: ${response.status} ${await response.text()}`);

    // One ticket per message, in the same order.
    const { data: tickets } = (await response.json()) as { data: Ticket[] };
    tickets.forEach((ticket, j) => {
      if (ticket.status === 'ok') accepted++;
      else if (ticket.details?.error === 'DeviceNotRegistered') unregistered.push(batch[j]);
      else console.error('Push not accepted:', ticket.message, ticket.details);
    });
  }

  if (unregistered.length) {
    const { error } = await db.from('push_tokens').delete().in('token', unregistered);
    if (error) console.error('Could not remove unregistered push tokens:', error);
  }
  return accepted;
}

async function loadTokens(db: SupabaseClient, userIds: string[] | null) {
  const tokens: string[] = [];
  for (let from = 0; ; from += ROWS_PER_PAGE) {
    let query = db.from('push_tokens').select('token').order('token').range(from, from + ROWS_PER_PAGE - 1);
    if (userIds) query = query.in('user_id', userIds);
    const { data, error } = await query;
    if (error) throw error;
    tokens.push(...data.map((row: { token: string }) => row.token));
    if (data.length < ROWS_PER_PAGE) return tokens;
  }
}
