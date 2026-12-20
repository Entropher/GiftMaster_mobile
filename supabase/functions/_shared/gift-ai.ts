// Gift suggestions from Claude. Ported from the website's server/openai.ts; the prompts are unchanged.
import Anthropic from 'npm:@anthropic-ai/sdk@1';

const ANTHROPIC_MODEL = 'claude-haiku-5-5';

export type GiftRecipientProfile = {
  recipientAge: string;
  recipientGender?: string | null;
  interests: string;
  relationship: string;
  occasion: string;
  budget: string;
  additionalNotes?: string | null;
  favoriteColor?: string | null;
  livingSituation?: string | null;
  lifeMilestone?: string | null;
  aesthetic?: string | null;
  giftType?: string | null;
  avoidGifts?: string | null;
  dislikes?: string | null;
  funnyGiftAcceptable?: string | null;
  occasionTone?: string | null;
};

export type GeneratedGift = {
  title: string;
  description: string;
  budgetRange: string;
  category: string;
  shoppingSource: 'amazon' | 'etsy' | 'uncommongood';
};

// Errors whose message is safe and useful to show in the app.
export class GiftAiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const suggestionsTool: Anthropic.Tool = {
  name: 'return_gift_suggestions',
  description:
    'Return the final list of gift suggestions for the recipient. Always call this tool exactly once with the full list.',
  input_schema: {
    type: 'object',
    properties: {
      suggestions: {
        type: 'array',
        minItems: 1,
        items: {
          type: 'object',
          required: ['title', 'description', 'budgetRange', 'category', 'shoppingSource'],
          properties: {
            title: { type: 'string' },
            description: { type: 'string' },
            budgetRange: { type: 'string' },
            category: { type: 'string' },
            shoppingSource: { type: 'string', enum: ['amazon', 'etsy', 'uncommongood'] },
          },
          additionalProperties: false,
        },
      },
    },
    required: ['suggestions'],
    additionalProperties: false,
  },
};

const giftAdvisorSystemPrompt =
  'You are a gift advisor who specializes in finding gifts that feel personal and considered. Your job is to reason about the recipient as a specific person, not a demographic. Think about what would make them feel understood, not just pleased. You must respond by calling the `return_gift_suggestions` tool exactly once with the suggestions. Do not include any other text.';

function buildProfilePrompt(p: GiftRecipientProfile) {
  return `Recipient Profile:
- Age: ${p.recipientAge}
- Gender: ${p.recipientGender || 'Not specified'}
- Interests: ${p.interests}
- Relationship: ${p.relationship}
- Occasion: ${p.occasion}
- Budget: ${p.budget}
- Favorite Color: ${p.favoriteColor || 'Not specified'}
- Living Situation: ${p.livingSituation || 'Not specified'}
- Current Life Milestone: ${p.lifeMilestone || 'Not specified'}
- General Aesthetic: ${p.aesthetic || 'Not specified'}
- Preferred Gift Type: ${p.giftType || 'Not specified'}
- Gifts Already Given (avoid): ${p.avoidGifts || 'None'}
- Brands/Stores/Things They Dislike: ${p.dislikes || 'None'}
- Funny or Gag Gift Acceptable: ${p.funnyGiftAcceptable || 'Not specified'}
- Tone for the Occasion: ${p.occasionTone || 'Not specified'}
- Additional Notes: ${p.additionalNotes || 'None'}`;
}

const SHOPPING_SOURCE_RULES = `- "etsy" for anything personalized, handmade, custom, artisan, sentimental, or unique in nature (e.g., custom portraits, engraved items, handmade jewelry, personalized books, art prints, custom home decor).
- "amazon" for anything practical, functional, tech-related, mass-produced, or widely available (e.g., electronics, kitchen appliances, sports gear, gadgets, tools, books, games).
- "uncommongood" for gifts that are quirky, clever, novelty-driven, or curated in nature but not handmade or custom (e.g., unusual kitchen gadgets, conversation-starter games, creative desk accessories, funny but thoughtful items, science or nature themed gifts, unique hobby-related products that would not typically appear on a standard Amazon search).
- When in doubt, default to "amazon".`;

let client: Anthropic | undefined;

async function callClaudeForSuggestions(userPrompt: string, maxTokens: number): Promise<GeneratedGift[]> {
  // Reads ANTHROPIC_API_KEY, set with `supabase secrets set`.
  client ??= new Anthropic();
  try {
    const response = await client.messages.create({
      model: ANTHROPIC_MODEL,
      max_tokens: maxTokens,
      system: giftAdvisorSystemPrompt,
      tools: [suggestionsTool],
      tool_choice: { type: 'tool', name: suggestionsTool.name },
      messages: [{ role: 'user', content: userPrompt }],
    });

    for (const block of response.content) {
      if (block.type === 'tool_use' && block.name === suggestionsTool.name) {
        const input = block.input as { suggestions?: GeneratedGift[] };
        if (input?.suggestions?.length) return input.suggestions;
      }
    }
    throw new GiftAiError('The AI returned no gift suggestions. Please try again.', 502);
  } catch (error) {
    if (error instanceof GiftAiError) throw error;
    console.error('Anthropic API error:', error);
    if (error instanceof Anthropic.RateLimitError) {
      throw new GiftAiError('The AI service is busy right now. Please try again in a moment.', 429);
    }
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      throw new GiftAiError('The AI service is not configured correctly (check ANTHROPIC_API_KEY).', 500);
    }
    throw new GiftAiError('Failed to generate gift suggestions. Please try again.', 502);
  }
}

export function generateGiftSuggestions(profile: GiftRecipientProfile) {
  return callClaudeForSuggestions(
    `${buildProfilePrompt(profile)}

Return exactly 10 suggestions. Each suggestion must include:
- title
- description (2–3 sentences)
- budgetRange (e.g., "$25-$50")
- category (e.g., "Electronics", "Books", "Experiences")
- shoppingSource (one of "amazon", "etsy", or "uncommongood")

Rules you must follow:
- Every budgetRange must fall within the stated budget. Do not suggest anything outside it.
- Each suggestion must connect clearly to at least one profile field. Generic gifts that could apply to any person are not acceptable.
- Choose shoppingSource using these rules:
  - "etsy" for anything personalized, handmade, custom, artisan, sentimental, or unique in nature. Examples: custom portraits, engraved items, handmade jewelry, personalized books, art prints, custom home decor.
  - "amazon" for anything practical, functional, tech-related, mass-produced, or widely available. Examples: electronics, kitchen appliances, sports gear, gadgets, tools, books, games.
  - "uncommongood" for gifts that are quirky, clever, novelty-driven, or curated in nature but not handmade or custom. Examples: unusual kitchen gadgets, conversation-starter games, creative desk accessories, funny but thoughtful items, science or nature themed gifts, unique hobby-related products that would not typically appear on a standard Amazon search.
  - When in doubt, default to "amazon".`,
    6000,
  );
}

export async function generateSimilarGifts(
  reference: { title: string; description: string; budgetRange: string; category: string | null },
  profile: GiftRecipientProfile,
) {
  const suggestions = await callClaudeForSuggestions(
    `${buildProfilePrompt(profile)}

A user liked this gift:
- Title: ${reference.title}
- Description: ${reference.description}
- Category: ${reference.category || 'N/A'}
- Budget: ${reference.budgetRange}

Suggest 5 MORE gift ideas that are similar in style, theme, or category.

Each suggestion must include a shoppingSource field with the value "amazon", "etsy", or "uncommongood", chosen using these rules:
${SHOPPING_SOURCE_RULES}`,
    3000,
  );
  return suggestions.slice(0, 5);
}

// Rows for public.gift_suggestions.
export function toSuggestionRows(searchId: string, gifts: GeneratedGift[]) {
  return gifts.map((g) => ({
    search_id: searchId,
    title: g.title,
    description: g.description,
    budget_range: g.budgetRange,
    category: g.category,
    shopping_source: g.shoppingSource,
  }));
}
