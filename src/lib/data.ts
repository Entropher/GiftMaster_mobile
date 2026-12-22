import { queryOptions } from '@tanstack/react-query';

import { ApiError, callFunction, unwrap } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import type {
  AdminStats,
  AdminUserRow,
  Birthday,
  CreditsBalance,
  GiftSearch,
  GiftSuggestion,
  SavedGiftWithSuggestion,
  Transaction,
  User,
  UserPreferences,
} from '@/lib/types';

// Database reads and writes. Row-level security in the database limits every query to the
// signed-in user's own rows. Anything involving credits, AI or admin rights goes through an
// Edge Function (supabase/functions) instead.

// Columns renamed ("newName:column") to the field names in lib/types.ts.
const PROFILE_COLUMNS =
  'id, email, firstName:first_name, lastName:last_name, authProvider:auth_provider, credits, ' +
  'freeSearchesRemaining:free_searches_remaining, isAdmin:is_admin, createdAt:created_at';
const SEARCH_COLUMNS =
  'id, userId:user_id, title, recipientAge:recipient_age, recipientGender:recipient_gender, interests, ' +
  'relationship, occasion, budget, additionalNotes:additional_notes, favoriteColor:favorite_color, ' +
  'livingSituation:living_situation, lifeMilestone:life_milestone, aesthetic, giftType:gift_type, ' +
  'avoidGifts:avoid_gifts, dislikes, funnyGiftAcceptable:funny_gift_acceptable, occasionTone:occasion_tone, ' +
  'createdAt:created_at';
const SUGGESTION_COLUMNS =
  'id, searchId:search_id, title, description, budgetRange:budget_range, category, imageUrl:image_url, ' +
  'shoppingSource:shopping_source, createdAt:created_at';
const SAVED_GIFT_COLUMNS = `id, userId:user_id, suggestionId:suggestion_id, createdAt:created_at, suggestion:gift_suggestions(${SUGGESTION_COLUMNS})`;
const TRANSACTION_COLUMNS =
  'id, userId:user_id, type, amountCredits:amount_credits, amountUsd:amount_usd, ' +
  'paddleTransactionId:paddle_transaction_id, status, createdAt:created_at';
const PREFERENCE_COLUMNS =
  'userId:user_id, theme, defaultBudget:default_budget, emailNotifications:email_notifications';
const BIRTHDAY_COLUMNS = 'id, userId:user_id, name, month, day, createdAt:created_at';

async function currentUserId() {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new ApiError(401, 'Not signed in');
  return id;
}

// ─── Account ────────────────────────────────────────────────────────────────

// The signed-in user's profile, or null when signed out.
export async function fetchCurrentUser(): Promise<User | null> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  return unwrap<User | null>(
    await supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', data.session.user.id).maybeSingle(),
  );
}

export const creditsBalanceQuery = queryOptions({
  queryKey: ['credits-balance'],
  queryFn: async (): Promise<CreditsBalance> => {
    const row = unwrap<{ credits: number; free_searches_remaining: number; is_admin: boolean }>(
      await supabase
        .from('profiles')
        .select('credits, free_searches_remaining, is_admin')
        .eq('id', await currentUserId())
        .single(),
    );
    // Admins are never charged for searches (see spend_search_credit in the database).
    return { credits: row.credits, freeSearches: row.free_searches_remaining, unlimited: row.is_admin };
  },
});

export const transactionsQuery = queryOptions({
  queryKey: ['transactions'],
  queryFn: async () =>
    unwrap<Transaction[]>(
      await supabase.from('transactions').select(TRANSACTION_COLUMNS).order('created_at', { ascending: false }).limit(50),
    ),
});

export const preferencesQuery = queryOptions({
  queryKey: ['preferences'],
  queryFn: async (): Promise<UserPreferences> => {
    const userId = await currentUserId();
    const prefs = unwrap<UserPreferences | null>(
      await supabase.from('user_preferences').select(PREFERENCE_COLUMNS).eq('user_id', userId).maybeSingle(),
    );
    return prefs ?? { userId, theme: 'system', defaultBudget: null, emailNotifications: true };
  },
});

export async function updatePreferences(
  updates: Partial<Pick<UserPreferences, 'theme' | 'defaultBudget' | 'emailNotifications'>>,
) {
  const row: Record<string, unknown> = { user_id: await currentUserId() };
  if (updates.theme !== undefined) row.theme = updates.theme;
  if (updates.defaultBudget !== undefined) row.default_budget = updates.defaultBudget;
  if (updates.emailNotifications !== undefined) row.email_notifications = updates.emailNotifications;
  return unwrap<UserPreferences>(
    await supabase.from('user_preferences').upsert(row, { onConflict: 'user_id' }).select(PREFERENCE_COLUMNS).single(),
  );
}

// ─── Gift searches ──────────────────────────────────────────────────────────

export const giftSearchesQuery = queryOptions({
  queryKey: ['gift-searches'],
  queryFn: async () =>
    unwrap<GiftSearch[]>(
      await supabase.from('gift_searches').select(SEARCH_COLUMNS).order('created_at', { ascending: false }),
    ),
});

export const giftSearchQuery = (searchId: string) =>
  queryOptions({
    queryKey: ['gift-searches', searchId],
    queryFn: async () => {
      const search = unwrap<GiftSearch | null>(
        await supabase.from('gift_searches').select(SEARCH_COLUMNS).eq('id', searchId).maybeSingle(),
      );
      if (!search) throw new ApiError(404, 'Gift search not found');
      const suggestions = unwrap<GiftSuggestion[]>(
        await supabase
          .from('gift_suggestions')
          .select(SUGGESTION_COLUMNS)
          .eq('search_id', searchId)
          .order('created_at', { ascending: false }),
      );
      return { search, suggestions };
    },
  });

export async function deleteGiftSearch(searchId: string) {
  unwrap(await supabase.from('gift_searches').delete().eq('id', searchId));
}

// Costs 1 free search or 1 credit (free for admins). Fails with status 402 when out of credits.
export function createGiftSearch(payload: Record<string, unknown>) {
  return callFunction<{ searchId: string }>('gift-search', payload);
}

export function generateSimilarGifts(suggestionId: string, searchId: string) {
  return callFunction<{ added: number }>('similar-gifts', { suggestionId, searchId });
}

export const amazonImageQuery = (query: string) =>
  queryOptions({
    queryKey: ['amazon-image', query],
    queryFn: async () => {
      try {
        return await callFunction<{ imageUrl: string | null }>('amazon-image', { q: query });
      } catch {
        return { imageUrl: null };
      }
    },
  });

// ─── Saved gifts ────────────────────────────────────────────────────────────

export const savedGiftsQuery = queryOptions({
  queryKey: ['saved-gifts'],
  queryFn: async () =>
    unwrap<SavedGiftWithSuggestion[]>(
      await supabase.from('saved_gifts').select(SAVED_GIFT_COLUMNS).order('created_at', { ascending: false }),
    ),
});

export async function saveGift(suggestionId: string) {
  const result = await supabase.from('saved_gifts').insert({ suggestion_id: suggestionId });
  if (result.error?.code === '23505') return; // already saved
  unwrap(result);
}

export async function unsaveGift(suggestionId: string) {
  unwrap(await supabase.from('saved_gifts').delete().eq('suggestion_id', suggestionId));
}

// ─── Birthdays (Dates tab) ──────────────────────────────────────────────────

export const birthdaysQuery = queryOptions({
  queryKey: ['birthdays'],
  queryFn: async () =>
    unwrap<Birthday[]>(
      await supabase.from('birthdays').select(BIRTHDAY_COLUMNS).order('month').order('day'),
    ),
});

export async function addBirthday(input: { name: string; month: number; day: number }) {
  return unwrap<Birthday>(
    await supabase.from('birthdays').insert({ name: input.name.trim(), month: input.month, day: input.day }).select(BIRTHDAY_COLUMNS).single(),
  );
}

export async function deleteBirthday(id: string) {
  unwrap(await supabase.from('birthdays').delete().eq('id', id));
}

// ─── Push notifications ─────────────────────────────────────────────────────

export async function registerPushToken(token: string) {
  unwrap(await supabase.rpc('register_push_token', { p_token: token }));
}

export async function unregisterPushToken(token: string) {
  unwrap(await supabase.from('push_tokens').delete().eq('token', token));
}

// ─── Admin panel (admin Edge Function) ──────────────────────────────────────

export const adminStatusQuery = queryOptions({
  queryKey: ['admin', 'status'],
  queryFn: () => callFunction<{ unlocked: boolean }>('admin', { action: 'status' }),
});

export const adminStatsQuery = queryOptions({
  queryKey: ['admin', 'stats'],
  queryFn: () => callFunction<AdminStats>('admin', { action: 'stats' }),
});

export const adminUsersQuery = queryOptions({
  queryKey: ['admin', 'users'],
  queryFn: () => callFunction<AdminUserRow[]>('admin', { action: 'users' }),
});

export function unlockAdminPanel(username: string, password: string) {
  return callFunction<{ unlocked: true }>('admin', { action: 'unlock', username, password });
}

export function lockAdminPanel() {
  return callFunction<{ unlocked: false }>('admin', { action: 'lock' });
}

export function setUserAdmin(userId: string, isAdmin: boolean) {
  return callFunction<{ id: string; isAdmin: boolean }>('admin', { action: 'setAdmin', userId, isAdmin });
}

// Sends a push notification to the admin's own phones (test) or to everyone (announcement).
// `sent` is how many phones Expo accepted it for.
export function sendAdminPush(input: { audience: 'me' | 'everyone'; title: string; body: string }) {
  return callFunction<{ sent: number }>('admin', { action: 'sendPush', ...input });
}
