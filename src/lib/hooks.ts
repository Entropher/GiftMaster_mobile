import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { isUnauthorized, queryClient } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import {
  birthdaysQuery,
  creditsBalanceQuery,
  deleteGiftSearch,
  giftSearchesQuery,
  savedGiftsQuery,
} from '@/lib/data';
import {
  ensureNotificationPermission,
  registerForPushNotifications,
  syncBirthdayReminders,
} from '@/lib/notifications';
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

export function useBirthdays() {
  const { isAuthenticated } = useAuth();
  return useQuery({ ...birthdaysQuery, enabled: isAuthenticated });
}

// Runs once the user is signed in: asks for notification permission (only the first time), registers
// the phone for push notifications, and keeps the scheduled birthday reminders in step with the saved
// birthdays (on app start, including on a new phone, and after every add or delete).
export function useNotificationSetup() {
  const { data: birthdays } = useBirthdays();
  const [permissionAnswered, setPermissionAnswered] = useState(false);

  useEffect(() => {
    ensureNotificationPermission()
      .then(async (allowed) => {
        setPermissionAnswered(true);
        if (allowed) await registerForPushNotifications();
      })
      .catch((e) => {
        setPermissionAnswered(true);
        console.warn('Could not set up push notifications', e);
      });
  }, []);

  useEffect(() => {
    if (!permissionAnswered || !birthdays) return;
    syncBirthdayReminders(birthdays).catch((e) => console.warn('Could not schedule reminders', e));
  }, [permissionAnswered, birthdays]);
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
