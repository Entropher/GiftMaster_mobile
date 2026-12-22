import { useMutation, useQuery } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import {
  ArrowRight,
  Bell,
  Coins,
  DollarSign,
  Gift,
  Heart,
  KeyRound,
  Lock,
  LockOpen,
  RefreshCw,
  Search,
  Send,
  Shield,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';

import { GradientHero } from '@/components/brand';
import { Button } from '@/components/button';
import { KeyboardScrollView } from '@/components/keyboard-scroll-view';
import { Text } from '@/components/text';
import { Card, Dialog, FieldError, FieldLabel, Input, Pill, SegmentedTabs, Skeleton } from '@/components/ui';
import { AUTH_USER_KEY, queryClient } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import {
  adminStatsQuery,
  adminStatusQuery,
  adminUsersQuery,
  lockAdminPanel,
  sendAdminPush,
  setUserAdmin,
  unlockAdminPanel,
} from '@/lib/data';
import { formatDate } from '@/lib/hooks';
import { toast } from '@/lib/toast';
import { palette, radius } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';

const STATUS_KEY = adminStatusQuery.queryKey;
const STATS_KEY = adminStatsQuery.queryKey;
const USERS_KEY = adminUsersQuery.queryKey;

export default function AdminScreen() {
  const { user } = useAuth();
  const isAdmin = !!user?.isAdmin;
  const status = useQuery({ ...adminStatusQuery, enabled: isAdmin });

  useEffect(() => {
    if (!isAdmin) {
      toast({ title: 'Access denied', description: 'You need admin permissions to view this page.', variant: 'destructive' });
    }
  }, [isAdmin]);

  if (!isAdmin) return <Redirect href="/" />;
  if (status.isLoading) {
    return (
      <View style={{ padding: 16, gap: 16 }}>
        <Skeleton style={{ height: 120 }} />
        <Skeleton style={{ height: 300 }} />
      </View>
    );
  }
  return status.data?.unlocked ? <AdminPanel /> : <UnlockScreen />;
}

// Second factor: the shared admin username/password must be entered for this session.
function UnlockScreen() {
  const { colors } = useTheme();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const unlock = useMutation({
    mutationFn: (vars: { username: string; password: string }) => unlockAdminPanel(vars.username, vars.password),
    onSuccess: () => {
      queryClient.setQueryData(STATUS_KEY, { unlocked: true });
      toast({ title: 'Admin panel unlocked', description: 'You now have access for this session.' });
    },
    onError: (err) => setError(err.message.replace(/^\d+:\s*/, '') || 'Unlock failed.'),
  });

  const submit = () => {
    setError(null);
    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }
    unlock.mutate({ username: username.trim(), password });
  };

  return (
    <KeyboardScrollView contentContainerStyle={styles.centerContent}>
      <Card style={{ padding: 24, gap: 20 }} testID="card-admin-unlock">
        <View style={{ alignItems: 'center', gap: 12 }}>
          <View style={[styles.lockIcon, { backgroundColor: 'rgba(251,106,125,0.1)' }]}>
            <Lock size={28} color={colors.primary} />
          </View>
          <Text style={{ fontSize: 24, fontWeight: '600' }}>Admin Panel Locked</Text>
          <Text style={{ fontSize: 14, color: colors.mutedForeground, textAlign: 'center' }}>
            Enter the admin username and password to access the panel.
          </Text>
        </View>
        <View>
          <FieldLabel>Username</FieldLabel>
          <Input
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            editable={!unlock.isPending}
            testID="input-admin-username"
          />
        </View>
        <View>
          <FieldLabel>Password</FieldLabel>
          <Input
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="current-password"
            editable={!unlock.isPending}
            onSubmitEditing={submit}
            testID="input-admin-password"
          />
          <FieldError message={error} />
        </View>
        <Button
          icon={unlock.isPending ? RefreshCw : KeyRound}
          label={unlock.isPending ? 'Unlocking...' : 'Unlock admin panel'}
          disabled={unlock.isPending}
          onPress={submit}
          testID="button-admin-unlock"
        />
      </Card>
    </KeyboardScrollView>
  );
}

function AdminPanel() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [tab, setTab] = useState<'overview' | 'users' | 'notify'>('overview');
  const stats = useQuery(adminStatsQuery);
  const users = useQuery(adminUsersQuery);

  const toggleAdmin = useMutation({
    mutationFn: ({ userId, isAdmin }: { userId: string; isAdmin: boolean }) => setUserAdmin(userId, isAdmin),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: USERS_KEY });
      queryClient.invalidateQueries({ queryKey: STATS_KEY });
      queryClient.invalidateQueries({ queryKey: AUTH_USER_KEY });
      toast({ title: 'Updated', description: 'Admin permission updated successfully.' });
    },
    onError: (err) =>
      toast({ title: 'Update failed', description: err.message || 'Could not update admin status.', variant: 'destructive' }),
  });

  const lock = useMutation({
    mutationFn: lockAdminPanel,
    onSuccess: () => {
      // Drop the data right away so it isn't shown after locking.
      queryClient.removeQueries({ queryKey: STATS_KEY });
      queryClient.removeQueries({ queryKey: USERS_KEY });
      queryClient.setQueryData(STATUS_KEY, { unlocked: false });
      toast({ title: 'Admin panel locked', description: "You'll need to enter credentials again to unlock." });
    },
    onError: (err) =>
      toast({ title: 'Lock failed', description: err.message || 'Could not lock the admin panel.', variant: 'destructive' }),
  });

  const s = stats.data;
  const currency = (n: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n || 0);

  const statCards = [
    { label: 'Total Users', value: s?.totalUsers ?? 0, sub: `+${s?.newUsersLast7Days ?? 0} in last 7 days`, icon: Users },
    { label: 'Total Searches', value: s?.totalSearches ?? 0, sub: `+${s?.searchesLast7Days ?? 0} in last 7 days`, icon: Search },
    { label: 'AI Suggestions', value: s?.totalSuggestions ?? 0, sub: 'Generated by AI', icon: Sparkles },
    { label: 'Saved Gifts', value: s?.totalSavedGifts ?? 0, sub: 'Across all users', icon: Heart },
    { label: 'Total Revenue', value: currency(s?.totalRevenueUsd ?? 0), sub: `${s?.totalCompletedPurchases ?? 0} completed purchases`, icon: DollarSign },
    { label: 'Credits Purchased', value: s?.totalCreditsPurchased ?? 0, sub: 'All-time', icon: Coins },
    { label: 'Admin Users', value: s?.totalAdmins ?? 0, sub: 'With admin access', icon: Shield },
    {
      label: 'Suggestions / Search',
      value: s && s.totalSearches > 0 ? (s.totalSuggestions / s.totalSearches).toFixed(1) : '0',
      sub: 'Average per search',
      icon: Gift,
    },
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 20 }}>
      <GradientHero colors={[palette.indigo600, palette.purple600]} style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View style={styles.headerIcon}>
            <ShieldCheck size={28} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fff', fontSize: 26, fontWeight: '700' }} testID="text-admin-title">
              Admin Panel
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.9)', marginTop: 2 }}>
              Monitor activity and run unlimited test searches.
            </Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <View style={styles.unlockedBadge}>
            <LockOpen size={12} color="#fff" />
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>Unlocked</Text>
          </View>
          <Button
            size="sm"
            icon={RefreshCw}
            label="Refresh"
            color={colors.foreground}
            style={{ backgroundColor: colors.muted }}
            onPress={() => {
              stats.refetch();
              users.refetch();
            }}
          />
          <Button
            size="sm"
            icon={Lock}
            label="Lock"
            color={colors.foreground}
            style={{ backgroundColor: colors.muted }}
            disabled={lock.isPending}
            onPress={() => lock.mutate()}
            testID="button-lock-admin"
          />
          <Button
            size="sm"
            icon={Sparkles}
            label="Run Test Search"
            color={palette.indigo700}
            style={{ backgroundColor: '#fff' }}
            onPress={() => router.push('/questionnaire')}
          />
        </View>
      </GradientHero>

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'overview', label: 'Overview', icon: TrendingUp },
          { value: 'users', label: 'Users', icon: Users },
          { value: 'notify', label: 'Notify', icon: Bell },
        ]}
      />

      {tab === 'overview' ? (
        <>
          <View style={styles.statGrid}>
            {statCards.map((card) => (
              <Card key={card.label} style={styles.statCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={{ fontSize: 13, color: colors.mutedForeground, flex: 1 }}>{card.label}</Text>
                  <View style={styles.statIcon}>
                    <card.icon size={18} color={colors.primary} />
                  </View>
                </View>
                {stats.isLoading ? (
                  <Skeleton style={{ height: 30, width: 72 }} />
                ) : (
                  <>
                    <Text style={{ fontSize: 26, fontWeight: '700' }}>{card.value}</Text>
                    <Text style={{ fontSize: 12, color: colors.mutedForeground }}>{card.sub}</Text>
                  </>
                )}
              </Card>
            ))}
          </View>

          <Card style={{ padding: 20, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Sparkles size={20} color={colors.primary} />
              <Text style={{ fontSize: 18, fontWeight: '600', flex: 1 }}>Test the search functionality</Text>
            </View>
            <Text style={{ color: colors.mutedForeground, lineHeight: 22 }}>
              As an admin you can run unlimited gift searches without spending credits — useful for testing the
              questionnaire flow, AI suggestion quality, and image generation.
            </Text>
            <Button label="Open questionnaire" iconRight={ArrowRight} onPress={() => router.push('/questionnaire')} />
            <Button
              variant="outline"
              label="View my search history"
              onPress={() => router.push({ pathname: '/profile', params: { tab: 'history' } })}
            />
          </Card>
        </>
      ) : tab === 'users' ? (
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Users size={20} color={colors.primary} />
            <Text style={{ fontSize: 18, fontWeight: '600' }}>All Users ({users.data?.length ?? 0})</Text>
          </View>
          {users.isLoading ? (
            [0, 1, 2, 3].map((i) => <Skeleton key={i} style={{ height: 96 }} />)
          ) : users.data?.length ? (
            users.data.map((u) => {
              const name = [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email.split('@')[0];
              const isMe = u.id === user?.id;
              return (
                <Card key={u.id} style={{ padding: 16, gap: 12 }} testID={`row-user-${u.id}`}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={{ fontWeight: '500' }}>{name}</Text>
                        {isMe ? <Pill label="You" small /> : null}
                      </View>
                      <Text style={{ fontSize: 12, color: colors.mutedForeground }}>{u.email}</Text>
                    </View>
                    <View style={{ alignItems: 'center' }}>
                      <Switch
                        value={u.isAdmin}
                        disabled={toggleAdmin.isPending}
                        onValueChange={(checked) => toggleAdmin.mutate({ userId: u.id, isAdmin: checked })}
                        trackColor={{ true: colors.primary, false: colors.input }}
                        thumbColor="#fff"
                        testID={`switch-admin-${u.id}`}
                      />
                      <Text style={{ fontSize: 11, color: colors.mutedForeground }}>Admin</Text>
                    </View>
                  </View>
                  <View style={styles.userStats}>
                    <Pill label={u.authProvider.charAt(0).toUpperCase() + u.authProvider.slice(1)} small />
                    <UserStat label="Searches" value={u.searchCount} />
                    <UserStat label="Saved" value={u.savedCount} />
                    <UserStat label="Credits" value={u.credits} />
                    <UserStat label="Free" value={u.freeSearchesRemaining} />
                    <UserStat label="Joined" value={u.createdAt ? formatDate(u.createdAt) : '—'} />
                  </View>
                </Card>
              );
            })
          ) : (
            <Text style={{ color: colors.mutedForeground, textAlign: 'center', paddingVertical: 32 }}>No users yet.</Text>
          )}
        </View>
      ) : (
        <NotifyPanel />
      )}
    </ScrollView>
  );
}

// Push notifications: a test to the admin's own phones, or an announcement to every user.
function NotifyPanel() {
  const { colors } = useTheme();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [confirming, setConfirming] = useState(false);

  const send = useMutation({
    mutationFn: (audience: 'me' | 'everyone') => sendAdminPush({ audience, title: title.trim(), body: body.trim() }),
    onSuccess: ({ sent }, audience) => {
      setConfirming(false);
      if (sent === 0) {
        toast({
          title: 'No phones to send to',
          description:
            audience === 'me'
              ? 'Open the app on your phone (a development or store build, not Expo Go) and allow notifications.'
              : 'No users have allowed notifications yet.',
          variant: 'destructive',
        });
        return;
      }
      if (audience === 'everyone') {
        setTitle('');
        setBody('');
      }
      toast({ title: 'Notification sent', description: `Delivered to ${sent} phone${sent === 1 ? '' : 's'}.` });
    },
    onError: (err) => {
      setConfirming(false);
      toast({ title: 'Send failed', description: err.message || 'Could not send the notification.', variant: 'destructive' });
    },
  });

  const ready = !!title.trim() && !!body.trim() && !send.isPending;

  return (
    <Card style={{ padding: 20, gap: 16 }}>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Bell size={20} color={colors.primary} />
          <Text style={{ fontSize: 18, fontWeight: '600' }}>Push notification</Text>
        </View>
        <Text style={{ fontSize: 14, color: colors.mutedForeground }}>
          Send a test to your own phone first, then send it to every user who allowed notifications.
        </Text>
      </View>
      <View>
        <FieldLabel>Title</FieldLabel>
        <Input value={title} onChangeText={setTitle} maxLength={65} placeholder="e.g. Holiday gift ideas are here" testID="input-push-title" />
      </View>
      <View>
        <FieldLabel>Message</FieldLabel>
        <Input value={body} onChangeText={setBody} maxLength={240} multiline placeholder="What should people read?" testID="input-push-body" />
      </View>
      <Button
        variant="outline"
        icon={Send}
        label="Send test to me"
        disabled={!ready}
        loading={send.isPending && send.variables === 'me'}
        onPress={() => send.mutate('me')}
        testID="button-push-test"
      />
      <Button icon={Users} label="Send to all users" disabled={!ready} onPress={() => setConfirming(true)} testID="button-push-all" />

      <Dialog visible={confirming} onClose={() => !send.isPending && setConfirming(false)} testID="dialog-push-confirm">
        <Text style={{ fontSize: 20, fontWeight: '600' }}>Send to all users?</Text>
        <Text style={{ color: colors.mutedForeground }}>
          Everyone who allowed notifications will get &quot;{title.trim()}&quot;. This can&apos;t be undone.
        </Text>
        <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'flex-end' }}>
          <Button variant="outline" label="Cancel" disabled={send.isPending} onPress={() => setConfirming(false)} />
          <Button label="Send" loading={send.isPending} onPress={() => send.mutate('everyone')} testID="button-push-confirm" />
        </View>
      </Dialog>
    </Card>
  );
}

function UserStat({ label, value }: { label: string; value: string | number }) {
  const { colors } = useTheme();
  return (
    <Text style={{ fontSize: 13, color: colors.mutedForeground }}>
      {label}: <Text style={{ fontSize: 13, fontWeight: '600' }}>{value}</Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  centerContent: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  lockIcon: { width: 56, height: 56, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  header: { borderRadius: radius['2xl'], padding: 20, gap: 16 },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  unlockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderColor: 'rgba(255,255,255,0.3)',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: { width: '48%', flexGrow: 1, padding: 16, gap: 6 },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: 'rgba(251,106,125,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userStats: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
});
