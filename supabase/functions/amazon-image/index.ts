// Finds a product photo for a gift by reading Amazon's search results page, as the website did.
// Body: { q }. Always responds with { imageUrl } (null when nothing is found or Amazon blocks the request).
import { withSupabase } from 'npm:@supabase/server@1';

import { json, readBody, text } from '../_shared/http.ts';

const IMAGE_PATTERNS = [
  /<img[^>]*class="s-image"[^>]*src="(https:\/\/[^"]+)"/,
  /<img[^>]*src="(https:\/\/[^"]+)"[^>]*class="s-image"/,
  /<img[^>]*data-image-latency="s-product-image"[^>]*src="(https:\/\/[^"]+)"/,
];
const ANY_PRODUCT_IMAGE = /https:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9._%-]+\.(?:jpg|png)/g;

export default {
  fetch: withSupabase({ auth: 'user' }, async (req) => {
    const body = await readBody(req);
    const query = body && text(body, 'q', 200);
    if (!query) return json({ message: "Query parameter 'q' is required" }, 400);

    try {
      const response = await fetch(`https://www.amazon.com/s?k=${encodeURIComponent(query)}`, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        },
      });
      if (!response.ok) return json({ imageUrl: null });

      const html = await response.text();
      if (html.includes('robot') && html.includes('captcha')) return json({ imageUrl: null });

      for (const pattern of IMAGE_PATTERNS) {
        const match = html.match(pattern);
        if (match) return json({ imageUrl: match[1] });
      }
      const fallback = (html.match(ANY_PRODUCT_IMAGE) ?? []).find(
        (url) => !url.includes('icon') && !url.includes('sprite') && !url.includes('logo'),
      );
      return json({ imageUrl: fallback ?? null });
    } catch (error) {
      console.error('amazon-image failed:', error);
      return json({ imageUrl: null });
    }
  }),
};
