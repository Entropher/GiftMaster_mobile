import { useMutation, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  Bell,
  ChevronRight,
  Coins,
  ExternalLink,
  FileText,
  Gift,
  LogOut,
  Palette,
  Settings,
  ShieldCheck,
} from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Select } from '@/components/ui';
import { apiRequest, queryClient, SITE_URL } from '@/lib/api';
import { logout, useAuth } from '@/lib/auth';
import { toast } from '@/lib/toast';
import type { ThemePreference, UserPreferences } from '@/lib/types';
import { useTheme } from '@/theme/theme-provider';

const BUDGET_OPTIONS = [
  { value: '_none', label: 'No default' },
  { value: 'Under $25', label: 'Under $25' },
  { value: '$25-$50', label: '$25 – $50' },
  { value: '$50-$100', label: '$50 – $100' },
  { value: '$100-$200', label: '$100 – $200' },
  { value: 'Over $200', label: 'Over $200' },
];

const THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

type PreferenceUpdate = Partial<Pick<UserPreferences, 'theme' | 'defaultBudget' | 'emailNotifications'>>;

export default function OptionsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { data: prefs } = useQuery<UserPreferences>({ queryKey: ['/api/preferences'] });

  const mutation = useMutation({
    mutationFn: (updates: PreferenceUpdate) => apiRequest<UserPreferences>('PATCH', '/api/preferences', updates),
    onSuccess: (updated) => {
      queryClient.setQueryData(['/api/preferences'], updated);
      toast({ title: 'Preferences saved' });
    },
    onError: () => toast({ title: 'Failed to save preferences', variant: 'destructive' }),
  });

  const theme = prefs?.theme ?? 'system';
  const defaultBudget = prefs?.defaultBudget ?? '_none';
  const emailNotifications = prefs?.emailNotifications ?? true;

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <View style={styles.titleRow}>
        <Settings size={30} color={colors.primary} />
        <Text style={styles.title} testID="text-options-title">
          Options
        </Text>
      </View>

      <SettingsCard icon={Palette} title="Appearance" description="Choose how the app looks for you.">
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Theme</Text>
          <Select
            value={theme}
            options={THEME_OPTIONS}
            onChange={(v) => mutation.mutate({ theme: v as ThemePreference })}
            style={{ width: 150 }}
            testID="select-theme"
          />
        </View>
      </SettingsCard>

      <SettingsCard icon={Gift} title="Gift Search Defaults" description="Pre-fill values when starting a new gift search.">
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Default budget</Text>
          <Select
            value={defaultBudget}
            options={BUDGET_OPTIONS}
            onChange={(v) => mutation.mutate({ defaultBudget: v === '_none' ? null : v })}
            style={{ width: 160 }}
            testID="select-default-budget"
          />
        </View>
      </SettingsCard>

      <SettingsCard icon={Bell} title="Notifications" description="Control how we reach you.">
        <View style={styles.row}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={styles.rowLabel}>Email notifications</Text>
            <Text style={{ fontSize: 14, color: colors.mutedForeground }}>Receive updates and gift tips by email.</Text>
          </View>
          <Switch
            value={emailNotifications}
            onValueChange={(checked) => mutation.mutate({ emailNotifications: checked })}
            trackColor={{ true: colors.primary, false: colors.input }}
            thumbColor="#fff"
            testID="switch-email-notifications"
          />
        </View>
      </SettingsCard>

      {/* Items from the website's user menu and footer */}
      <Card style={{ paddingVertical: 8 }}>
        <LinkRow icon={Coins} label="Credits & Transactions" onPress={() => router.push('/credits')} />
        {user?.isAdmin ? (
          <LinkRow icon={ShieldCheck} label="Admin Panel" onPress={() => router.push('/admin')} />
        ) : null}
        <LinkRow icon={FileText} label="Terms of Service" external onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/terms`)} />
        <LinkRow icon={FileText} label="Privacy Policy" external onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/privacy`)} />
        <LinkRow icon={FileText} label="Refund Policy" external onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/refund`)} />
        <LinkRow icon={LogOut} label="Sign Out" destructive onPress={logout} />
      </Card>

      <View style={{ alignItems: 'center', gap: 6, paddingTop: 8 }}>
        <Text style={{ fontSize: 14, color: colors.mutedForeground }}>
          &copy; {new Date().getFullYear()} GiftMaster. All rights reserved.
        </Text>
        <Text style={{ fontSize: 14, color: colors.mutedForeground }}>
          Made with <Text style={{ fontSize: 14, color: '#EF4444' }}>♥</Text> for the people who care
        </Text>
      </View>
    </ScrollView>
  );
}

function SettingsCard({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Bell;
  title: string;
  description: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Card style={{ padding: 24, gap: 20 }}>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon size={20} color={colors.primary} />
          <Text style={{ fontSize: 22, fontWeight: '600' }}>{title}</Text>
        </View>
        <Text style={{ fontSize: 14, color: colors.mutedForeground }}>{description}</Text>
      </View>
      {children}
    </Card>
  );
}

function LinkRow({
  icon: Icon,
  label,
  onPress,
  external,
  destructive,
}: {
  icon: typeof Bell;
  label: string;
  onPress: () => void;
  external?: boolean;
  destructive?: boolean;
}) {
  const { colors } = useTheme();
  const color = destructive ? colors.destructive : colors.foreground;
  const Trailing = external ? ExternalLink : ChevronRight;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.linkRow, pressed && { backgroundColor: colors.muted }]}>
      <Icon size={18} color={destructive ? colors.destructive : colors.mutedForeground} />
      <Text style={{ flex: 1, color }}>{label}</Text>
      {destructive ? null : <Trailing size={16} color={colors.mutedForeground} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, gap: 24 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 30, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  rowLabel: { fontSize: 16, fontWeight: '500' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14 },
});
