// "More Like This": adds 5 suggestions similar to one the user picked, to the same search.
// Body: { suggestionId, searchId }. Free, as on the website.
import { withSupabase } from 'npm:@supabase/server@1';

import { generateSimilarGifts, GiftAiError, toSuggestionRows } from '../_shared/gift-ai.ts';
import { json, readBody, text } from '../_shared/http.ts';

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const body = await readBody(req);
    const suggestionId = body && text(body, 'suggestionId', 100);
    const searchId = body && text(body, 'searchId', 100);
    if (!suggestionId || !searchId) return json({ message: 'suggestionId and searchId are required' }, 400);

    try {
      // Read through the user's own client: row-level security returns nothing for someone else's search.
      const { data: search, error: searchError } = await ctx.supabase
        .from('gift_searches')
        .select('*')
        .eq('id', searchId)
        .maybeSingle();
      if (searchError) throw searchError;
      if (!search) return json({ message: 'Gift search not found' }, 404);

      const { data: reference, error: referenceError } = await ctx.supabase
        .from('gift_suggestions')
        .select('title, description, budget_range, category')
        .eq('id', suggestionId)
        .eq('search_id', searchId)
        .maybeSingle();
      if (referenceError) throw referenceError;
      if (!reference) return json({ message: 'Gift suggestion not found' }, 404);

      const gifts = await generateSimilarGifts(
        {
          title: reference.title,
          description: reference.description,
          budgetRange: reference.budget_range,
          category: reference.category,
        },
        {
          recipientAge: search.recipient_age,
          recipientGender: search.recipient_gender,
          interests: search.interests,
          relationship: search.relationship,
          occasion: search.occasion,
          budget: search.budget,
          additionalNotes: search.additional_notes,
          favoriteColor: search.favorite_color,
          livingSituation: search.living_situation,
          lifeMilestone: search.life_milestone,
          aesthetic: search.aesthetic,
          giftType: search.gift_type,
          avoidGifts: search.avoid_gifts,
          dislikes: search.dislikes,
          funnyGiftAcceptable: search.funny_gift_acceptable,
          occasionTone: search.occasion_tone,
        },
      );

      const { error: insertError } = await ctx.supabaseAdmin
        .from('gift_suggestions')
        .insert(toSuggestionRows(searchId, gifts));
      if (insertError) throw insertError;

      return json({ added: gifts.length });
    } catch (error) {
      if (error instanceof GiftAiError) return json({ message: error.message }, error.status);
      console.error('similar-gifts failed:', error);
      return json({ message: 'Failed to generate similar gifts. Please try again.' }, 500);
    }
  }),
};
