// Shapes of GiftMaster's data (tables in supabase/migrations, renamed to camelCase in lib/data.ts).
// Dates arrive as ISO strings over JSON.

export type User = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  authProvider: 'local' | 'google';
  credits: number;
  freeSearchesRemaining: number;
  isAdmin: boolean;
  createdAt: string | null;
};

export type GiftSearch = {
  id: string;
  userId: string;
  title: string;
  recipientAge: string;
  recipientGender: string | null;
  interests: string;
  relationship: string;
  occasion: string;
  budget: string;
  additionalNotes: string | null;
  favoriteColor: string | null;
  livingSituation: string | null;
  lifeMilestone: string | null;
  aesthetic: string | null;
  giftType: string | null;
  avoidGifts: string | null;
  dislikes: string | null;
  funnyGiftAcceptable: string | null;
  occasionTone: string | null;
  createdAt: string | null;
};

export type GiftSuggestion = {
  id: string;
  searchId: string;
  title: string;
  description: string;
  budgetRange: string;
  category: string | null;
  imageUrl: string | null;
  shoppingSource: string | null;
  createdAt: string | null;
};

export type SavedGiftWithSuggestion = {
  id: string;
  userId: string;
  suggestionId: string;
  createdAt: string | null;
  suggestion: GiftSuggestion;
};

export type CreditsBalance = { credits: number; freeSearches: number; unlimited: boolean };

export type Transaction = {
  id: string;
  userId: string;
  type: 'purchase' | 'spend' | 'adjustment';
  amountCredits: number;
  amountUsd: string | null;
  paddleTransactionId: string | null;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  createdAt: string | null;
};

// A birthday saved on the Dates tab. month is 1–12 (January = 1), day is 1–31.
export type Birthday = {
  id: string;
  userId: string;
  name: string;
  month: number;
  day: number;
  createdAt: string | null;
};

export type ThemePreference = 'light' | 'dark' | 'system';

export type UserPreferences = {
  userId: string;
  theme: ThemePreference;
  defaultBudget: string | null;
  emailNotifications: boolean;
};

export type AdminStats = {
  totalUsers: number;
  newUsersLast7Days: number;
  totalAdmins: number;
  totalSearches: number;
  searchesLast7Days: number;
  totalSuggestions: number;
  totalSavedGifts: number;
  totalCreditsPurchased: number;
  totalRevenueUsd: number;
  totalCompletedPurchases: number;
};

export type AdminUserRow = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  authProvider: string;
  credits: number;
  freeSearchesRemaining: number;
  isAdmin: boolean;
  createdAt: string | null;
  searchCount: number;
  savedCount: number;
};
