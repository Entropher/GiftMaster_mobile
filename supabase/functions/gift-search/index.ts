// Creates a gift search: pays for it (free search, credit, or free for admins),
// asks Claude for 10 suggestions, and stores both. Responds with { searchId }.
import { withSupabase } from 'npm:@supabase/server@1';

import { generateGiftSuggestions, GiftAiError, type GiftRecipientProfile, toSuggestionRows } from '../_shared/gift-ai.ts';
import { json, readBody, text } from '../_shared/http.ts';

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const userId = ctx.userClaims!.id;
    const body = await readBody(req);
    const profile = body && readProfile(body);
    if (!body || !profile) return json({ message: 'Invalid request data' }, 400);
    const title = text(body, 'title', 200) ?? new Date().toISOString();

    try {
      const { error: spendError } = await ctx.supabaseAdmin.rpc('spend_search_credit', { p_user_id: userId });
      if (spendError) {
        if (spendError.message.includes('NO_CREDITS')) {
          return json(
            {
              message: "You're out of credits. Please purchase more credits to continue generating gift suggestions.",
              code: 'NO_CREDITS',
            },
            402,
          );
        }
        throw spendError;
      }

      const gifts = await generateGiftSuggestions(profile);

      const { data: search, error: searchError } = await ctx.supabaseAdmin
        .from('gift_searches')
        .insert({
          user_id: userId,
          title,
          recipient_age: profile.recipientAge,
          recipient_gender: profile.recipientGender,
          interests: profile.interests,
          relationship: profile.relationship,
          occasion: profile.occasion,
          budget: profile.budget,
          additional_notes: profile.additionalNotes,
          favorite_color: profile.favoriteColor,
          living_situation: profile.livingSituation,
          life_milestone: profile.lifeMilestone,
          aesthetic: profile.aesthetic,
          gift_type: profile.giftType,
          avoid_gifts: profile.avoidGifts,
          dislikes: profile.dislikes,
          funny_gift_acceptable: profile.funnyGiftAcceptable,
          occasion_tone: profile.occasionTone,
        })
        .select('id')
        .single();
      if (searchError) throw searchError;

      const { error: suggestionsError } = await ctx.supabaseAdmin
        .from('gift_suggestions')
        .insert(toSuggestionRows(search.id, gifts));
      if (suggestionsError) throw suggestionsError;

      return json({ searchId: search.id });
    } catch (error) {
      if (error instanceof GiftAiError) return json({ message: error.message }, error.status);
      console.error('gift-search failed:', error);
      return json({ message: 'Failed to generate gift suggestions. Please try again.' }, 500);
    }
  }),
};

function readProfile(body: Record<string, unknown>): GiftRecipientProfile | null {
  const recipientAge = text(body, 'recipientAge', 50);
  const interests = text(body, 'interests');
  const relationship = text(body, 'relationship', 100);
  const occasion = text(body, 'occasion', 200);
  const budget = text(body, 'budget', 100);
  if (!recipientAge || !interests || !relationship || !occasion || !budget) return null;
  return {
    recipientAge,
    interests,
    relationship,
    occasion,
    budget,
    recipientGender: text(body, 'recipientGender', 100),
    additionalNotes: text(body, 'additionalNotes'),
    favoriteColor: text(body, 'favoriteColor', 200),
    livingSituation: text(body, 'livingSituation', 200),
    lifeMilestone: text(body, 'lifeMilestone', 200),
    aesthetic: text(body, 'aesthetic', 200),
    giftType: text(body, 'giftType', 200),
    avoidGifts: text(body, 'avoidGifts'),
    dislikes: text(body, 'dislikes'),
    funnyGiftAcceptable: text(body, 'funnyGiftAcceptable', 50),
    occasionTone: text(body, 'occasionTone', 100),
  };
}
