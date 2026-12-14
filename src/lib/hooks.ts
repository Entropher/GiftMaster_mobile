import { useMutation, useQuery } from '@tanstack/react-query';

import { apiRequest, isUnauthorized, queryClient } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { toast } from '@/lib/toast';
import type { CreditsBalance, GiftSearch, SavedGiftWithSuggestion } from '@/lib/types';

export function useGiftSearches() {
  const { isAuthenticated } = useAuth();
  return useQuery<GiftSearch[]>({ queryKey: ['/api/gift-searches'], enabled: isAuthenticated });
}

export function useSavedGifts() {
  const { isAuthenticated } = useAuth();
  return useQuery<SavedGiftWithSuggestion[]>({ queryKey: ['/api/saved-gifts'], enabled: isAuthenticated });
}

export function useCreditsBalance() {
  const { isAuthenticated } = useAuth();
  return useQuery<CreditsBalance>({ queryKey: ['/api/credits/balance'], enabled: isAuthenticated });
}

export function useDeleteSearch() {
  return useMutation({
    mutationFn: (searchId: string) => apiRequest('DELETE', `/api/gift-searches/${searchId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gift-searches'] });
      queryClient.invalidateQueries({ queryKey: ['/api/saved-gifts'] });
      toast({ title: 'Search Deleted', description: 'Gift search has been removed from your history.' });
    },
    onError: (error) => {
      if (isUnauthorized(error)) return;
      toast({ title: 'Error', description: 'Failed to delete search. Please try again.', variant: 'destructive' });
    },
  });
}

export function formatDate(iso: string | null | undefined) {
  return iso ? new Date(iso).toLocaleDateString() : '';
}

export function formatDateTime(iso: string | null | undefined) {
  return iso
    ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : '';
}
