import type { GiftSuggestion } from '@/lib/types';

type ShoppingSuggestion = Pick<GiftSuggestion, 'title' | 'category' | 'budgetRange' | 'shoppingSource'>;

// Same store links as the website's gift card (including the Amazon affiliate tag).
export function getShoppingInfo(suggestion: ShoppingSuggestion) {
  const budgetUpper = suggestion.budgetRange?.split('-').pop()?.trim() ?? '';
  const query = [suggestion.title, suggestion.category, budgetUpper].filter(Boolean).join(' ');

  const source =
    suggestion.shoppingSource === 'etsy'
      ? 'etsy'
      : suggestion.shoppingSource === 'uncommongood'
        ? 'uncommongood'
        : 'amazon';

  const url =
    source === 'etsy'
      ? `https://www.etsy.com/search?q=${encodeURIComponent(query)}`
      : source === 'uncommongood'
        ? `https://www.uncommongoods.com/search?q=${encodeURIComponent(suggestion.title)}`
        : `https://www.amazon.com/s?k=${encodeURIComponent(query)}&tag=giftgen-20`;

  const label =
    source === 'etsy' ? 'Find on Etsy' : source === 'uncommongood' ? 'Find on Uncommon Goods' : 'Find on Amazon';

  return { query, source, url, label } as const;
}
