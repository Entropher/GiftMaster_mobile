import { useMutation, useQuery } from '@tanstack/react-query';

import { isUnauthorized, queryClient } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { creditsBalanceQuery, deleteGiftSearch, giftSearchesQuery, savedGiftsQuery } from '@/lib/data';
import { toast } from '@/lib/toast';

export function useGiftSearches() {
  const { isAuthenticated } = useAuth();
  return useQuery({ ...giftSearchesQuery, enabled: isAuthenticated });
}

export function useSavedGifts() {
  const { isAuthenticated } = useAuth();
  return useQuery({ ...savedGiftsQuery, enabled: isAuthenticated });
}

export function useCreditsBalance() {
  const { isAuthenticated } = useAuth();
  return useQuery({ ...creditsBalanceQuery, enabled: isAuthenticated });
}

export function useDeleteSearch() {
  return useMutation({
    mutationFn: deleteGiftSearch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: giftSearchesQuery.queryKey });
      queryClient.invalidateQueries({ queryKey: savedGiftsQuery.queryKey });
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
