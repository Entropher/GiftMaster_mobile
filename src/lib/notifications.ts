import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { registerPushToken, unregisterPushToken } from '@/lib/data';
import type { Birthday } from '@/lib/types';

// Notifications shown on this phone (see useNotificationSetup in lib/hooks.ts):
// - Birthday reminders are scheduled locally from the user's saved birthdays, so they work without a server.
// - Push notifications (announcements from the admin panel) are sent by the server to this phone's
//   push token, which is saved in the push_tokens table.

// Android groups notifications into "channels" that the user can switch on and off in the phone's
// settings. A channel must exist before Android 13+ will show the permission prompt.
const REMINDER_CHANNEL = 'reminders';
// Used by the server's push messages (channelId in supabase/functions/_shared/push.ts).
const ANNOUNCEMENT_CHANNEL = 'announcements';
const REMINDER_HOUR = 9;

// Show notifications even while the app is open (by default they are hidden then).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Asks for permission to show notifications, once. Returns whether they are allowed.
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL, {
      name: 'Birthday reminders',
      importance: AndroidImportance.HIGH,
    });
    await Notifications.setNotificationChannelAsync(ANNOUNCEMENT_CHANNEL, {
      name: 'Announcements',
      importance: AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !current.canAskAgain) return current.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

// Replaces all scheduled reminders with two per birthday: 7 days before and on the day, at 9:00.
// They repeat every year. Does nothing until the user has allowed notifications.
export async function syncBirthdayReminders(birthdays: Birthday[]) {
  if (Platform.OS === 'web') return;
  if (!(await Notifications.getPermissionsAsync()).granted) return;

  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const b of birthdays) {
    // Feb 29 birthdays are remembered on Feb 28, which exists every year.
    const day = b.month === 2 && b.day === 29 ? 28 : b.day;
    // A Date works out the month/day a week earlier (2025 is any year that isn't a leap year).
    // JavaScript months, and the trigger's, count from 0 (January = 0).
    const weekBefore = new Date(2025, b.month - 1, day - 7);
    await scheduleYearly(weekBefore.getMonth(), weekBefore.getDate(), {
      title: `${b.name}'s birthday is in a week`,
      body: 'Find the perfect gift with GiftMaster.',
    });
    await scheduleYearly(b.month - 1, day, {
      title: `It's ${b.name}'s birthday today`,
      body: "Don't forget to wish them a happy birthday!",
    });
  }
}

function scheduleYearly(month: number, day: number, text: { title: string; body: string }) {
  return Notifications.scheduleNotificationAsync({
    content: { ...text, data: { url: '/dates' } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.YEARLY,
      month,
      day,
      hour: REMINDER_HOUR,
      minute: 0,
      channelId: REMINDER_CHANNEL,
    },
  });
}

// The token saved for this phone, so sign-out can remove it.
let registeredToken: string | null = null;

// Saves this phone's push token for the signed-in user. Call once notifications are allowed.
// Skipped in Expo Go, which can't receive push notifications on Android, and in emulators.
export async function registerForPushNotifications() {
  if (Platform.OS === 'web' || !Device.isDevice) return;
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  await registerPushToken(token);
  registeredToken = token;
}

// On sign-out (while still signed in): stop push notifications for this account on this phone.
export async function unregisterFromPushNotifications() {
  if (!registeredToken) return;
  await unregisterPushToken(registeredToken);
  registeredToken = null;
}

// On sign-out, so the next person to use the phone doesn't get these reminders.
export function cancelAllReminders() {
  if (Platform.OS === 'web') return;
  Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}

// When the user taps a notification that carries a `url` in its data, open that screen. Also covers
// a tap that launched the app.
export function useNotificationTaps() {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (response?.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const url = response.notification.request.content.data?.url;
    if (typeof url !== 'string') return;
    router.navigate(url as Href);
    Notifications.clearLastNotificationResponseAsync();
  }, [response]);
}
