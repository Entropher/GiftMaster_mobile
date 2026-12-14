import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { ApiError, apiRequest, queryClient } from '@/lib/api';
import { toast } from '@/lib/toast';
import type { GiftSuggestion } from '@/lib/types';

// Holds the questionnaire answers while the user visits "Add More Details" and back.
// This replaces the website's sessionStorage keys `giftgenius:questionnaireData` / `giftgenius:moreDetailsData`.

export type QuestionnaireData = {
  title: string;
  recipientAge: string;
  recipientGender: string;
  favoriteColor: string;
  interests: string;
  relationship: string;
  occasion: string;
  occasionOther: string;
  budget: string;
  additionalNotes: string;
};

export type MoreDetailsData = {
  livingSituation: string;
  lifeMilestone: string;
  aesthetic: string;
  giftType: string;
  avoidGifts: string;
  dislikes: string;
  funnyGiftAcceptable: string;
  occasionTone: string;
};

export const EMPTY_QUESTIONNAIRE: QuestionnaireData = {
  title: '',
  recipientAge: '',
  recipientGender: '',
  favoriteColor: '',
  interests: '',
  relationship: '',
  occasion: 'Birthday',
  occasionOther: '',
  budget: '$25 - $125',
  additionalNotes: '',
};

export const EMPTY_MORE_DETAILS: MoreDetailsData = {
  livingSituation: '',
  lifeMilestone: '',
  aesthetic: '',
  giftType: '',
  avoidGifts: '',
  dislikes: '',
  funnyGiftAcceptable: '',
  occasionTone: '',
};

type DraftValue = {
  questionnaire: QuestionnaireData | null;
  moreDetails: MoreDetailsData | null;
  setQuestionnaire: (data: QuestionnaireData | null) => void;
  setMoreDetails: (data: MoreDetailsData | null) => void;
};

const DraftContext = createContext<DraftValue | null>(null);

export function SearchDraftProvider({ children }: { children: ReactNode }) {
  const [questionnaire, setQuestionnaire] = useState<QuestionnaireData | null>(null);
  const [moreDetails, setMoreDetails] = useState<MoreDetailsData | null>(null);
  const value = useMemo(
    () => ({ questionnaire, moreDetails, setQuestionnaire, setMoreDetails }),
    [questionnaire, moreDetails],
  );
  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>;
}

export function useSearchDraft() {
  const ctx = useContext(DraftContext);
  if (!ctx) throw new Error('useSearchDraft must be used inside SearchDraftProvider');
  return ctx;
}

// "Other" occasion is replaced by the typed-in value before sending, as on the website.
export function buildSearchPayload(basic: QuestionnaireData, extra: MoreDetailsData | null) {
  const { occasionOther, ...rest } = basic;
  return {
    ...rest,
    occasion: basic.occasion === 'Other' && occasionOther ? occasionOther : basic.occasion,
    ...(extra ?? {}),
  };
}

// Submits a gift search (costs 1 credit or 1 free search) and opens the results.
export function useCreateGiftSearch({ onNoCredits }: { onNoCredits: () => void }) {
  const { setQuestionnaire, setMoreDetails } = useSearchDraft();

  return useMutation({
    mutationFn: (payload: ReturnType<typeof buildSearchPayload>) =>
      apiRequest<{ searchId: string; suggestions: GiftSuggestion[] }>('POST', '/api/gift-searches', payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/credits/balance'] });
      queryClient.invalidateQueries({ queryKey: ['/api/gift-searches'] });
      setQuestionnaire(null);
      setMoreDetails(null);
      toast({ title: 'Success!', description: 'AI has generated personalized gift suggestions for you!' });
      // Close the questionnaire screens, then show the results on top of the tabs.
      router.dismissAll();
      router.push({ pathname: '/results', params: { searchId: data.searchId } });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) return; // handled globally
      if (error instanceof ApiError && (error.status === 402 || error.data?.code === 'NO_CREDITS')) {
        onNoCredits();
        return;
      }
      toast({
        title: 'Error',
        description: error.message || 'Failed to generate gift suggestions. Please try again.',
        variant: 'destructive',
      });
    },
  });
}
