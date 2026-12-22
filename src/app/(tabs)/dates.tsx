import { useMutation } from '@tanstack/react-query';
import { CalendarHeart, Trash2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Calendar, type DateData } from 'react-native-calendars';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { Card, Dialog, FieldLabel, Input, Skeleton } from '@/components/ui';
import { queryClient } from '@/lib/api';
import { addBirthday, birthdaysQuery, deleteBirthday } from '@/lib/data';
import { useBirthdays } from '@/lib/hooks';
import { ensureNotificationPermission } from '@/lib/notifications';
import { toast } from '@/lib/toast';
import type { Birthday } from '@/lib/types';
import { fontFamilies } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';

// Birthdays the user wants to remember: a calendar to add them (tap a day) and the list of upcoming
// ones. Reminders are scheduled by useNotificationSetup in the tab layout whenever this list changes.
export default function DatesScreen() {
  const { colors, scheme } = useTheme();
  const birthdays = useBirthdays();
  const [visibleYear, setVisibleYear] = useState(() => new Date().getFullYear());
  const [picked, setPicked] = useState<{ month: number; day: number } | null>(null);
  const [name, setName] = useState('');

  const refresh = () => queryClient.invalidateQueries({ queryKey: birthdaysQuery.queryKey });

  const add = useMutation({
    mutationFn: async (input: { name: string; month: number; day: number }) => {
      const allowed = await ensureNotificationPermission();
      await addBirthday(input);
      return allowed;
    },
    onSuccess: (allowed) => {
      refresh();
      setPicked(null);
      setName('');
      toast(
        allowed
          ? { title: 'Birthday saved', description: "We'll remind you a week before and on the day." }
          : {
              title: 'Birthday saved',
              description: "Reminders are off. Allow notifications for GiftMaster in your phone's settings to get them.",
            },
      );
    },
    onError: () => toast({ title: 'Could not save the birthday', variant: 'destructive' }),
  });

  const remove = useMutation({
    mutationFn: deleteBirthday,
    onSuccess: () => {
      refresh();
      toast({ title: 'Birthday removed' });
    },
    onError: () => toast({ title: 'Could not remove the birthday', variant: 'destructive' }),
  });

  // Birthdays repeat, so mark them in whichever year the calendar is showing.
  const markedDates = useMemo(() => {
    const marks: Record<string, { marked: boolean; dotColor: string }> = {};
    for (const b of birthdays.data ?? []) {
      marks[`${visibleYear}-${pad(b.month)}-${pad(b.day)}`] = { marked: true, dotColor: colors.primary };
    }
    return marks;
  }, [birthdays.data, visibleYear, colors.primary]);

  const upcoming = useMemo(() => {
    const today = startOfToday();
    return (birthdays.data ?? [])
      .map((b) => ({ ...b, inDays: daysUntil(b, today) }))
      .sort((a, b) => a.inDays - b.inDays);
  }, [birthdays.data]);

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <View style={{ gap: 6 }}>
        <View style={styles.titleRow}>
          <CalendarHeart size={30} color={colors.primary} />
          <Text style={styles.title}>Dates</Text>
        </View>
        <Text style={{ color: colors.mutedForeground }}>
          Tap a day to save a birthday. We&apos;ll remind you a week before and on the day.
        </Text>
      </View>

      <Card style={{ padding: 8, overflow: 'hidden' }}>
        <Calendar
          // The calendar reads its theme only once, so remount it when light/dark changes.
          key={scheme}
          enableSwipeMonths
          markedDates={markedDates}
          onMonthChange={(d: DateData) => setVisibleYear(d.year)}
          onDayPress={(d: DateData) => setPicked({ month: d.month, day: d.day })}
          testID="calendar-dates"
          theme={{
            calendarBackground: colors.card,
            dayTextColor: colors.foreground,
            monthTextColor: colors.foreground,
            textSectionTitleColor: colors.mutedForeground,
            textDisabledColor: colors.mutedForeground,
            todayTextColor: colors.primary,
            arrowColor: colors.primary,
            dotColor: colors.primary,
            textDayFontFamily: fontFamilies['400'],
            textMonthFontFamily: fontFamilies['600'],
            textDayHeaderFontFamily: fontFamilies['500'],
            textDayFontWeight: 'normal',
            textMonthFontWeight: 'normal',
            textDayHeaderFontWeight: 'normal',
          }}
        />
      </Card>

      <View style={{ gap: 12 }}>
        <Text style={styles.sectionTitle}>Upcoming birthdays</Text>
        {birthdays.isLoading ? (
          [0, 1].map((i) => <Skeleton key={i} style={{ height: 64 }} />)
        ) : upcoming.length ? (
          upcoming.map((b) => (
            <Card key={b.id} style={styles.row}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontWeight: '600' }}>{b.name}</Text>
                <Text style={{ fontSize: 14, color: colors.mutedForeground }}>
                  {formatMonthDay(b.month, b.day)} · {describeDays(b.inDays)}
                </Text>
              </View>
              <Pressable
                onPress={() => remove.mutate(b.id)}
                disabled={remove.isPending}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${b.name}'s birthday`}
                testID={`button-delete-birthday-${b.id}`}>
                <Trash2 size={18} color={colors.mutedForeground} />
              </Pressable>
            </Card>
          ))
        ) : (
          <Text style={{ color: colors.mutedForeground }}>No birthdays yet. Tap a day on the calendar to add one.</Text>
        )}
      </View>

      <Dialog visible={picked !== null} onClose={() => setPicked(null)} testID="dialog-add-birthday">
        <Text style={{ fontSize: 20, fontWeight: '600' }}>Add a birthday</Text>
        {picked ? <Text style={{ color: colors.mutedForeground }}>{formatMonthDay(picked.month, picked.day)}</Text> : null}
        <View>
          <FieldLabel>Whose birthday is it?</FieldLabel>
          <Input
            value={name}
            onChangeText={setName}
            placeholder="e.g. Mom"
            maxLength={80}
            autoFocus
            testID="input-birthday-name"
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'flex-end' }}>
          <Button variant="outline" label="Cancel" onPress={() => setPicked(null)} />
          <Button
            label="Save"
            loading={add.isPending}
            disabled={!name.trim()}
            onPress={() => picked && add.mutate({ name, ...picked })}
            testID="button-save-birthday"
          />
        </View>
      </Dialog>
    </ScrollView>
  );
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

// Days from today until the next time this birthday comes around (0 = today).
function daysUntil(b: Birthday, today: Date) {
  let next = new Date(today.getFullYear(), b.month - 1, b.day);
  if (next < today) next = new Date(today.getFullYear() + 1, b.month - 1, b.day);
  return Math.round((next.getTime() - today.getTime()) / 86_400_000);
}

function describeDays(days: number) {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

// "March 5". 2000 is a leap year, so Feb 29 formats correctly.
function formatMonthDay(month: number, day: number) {
  return new Date(2000, month - 1, day).toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, gap: 24 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 30, fontWeight: '700' },
  sectionTitle: { fontSize: 20, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14 },
});
