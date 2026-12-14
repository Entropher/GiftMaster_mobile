import { router, useLocalSearchParams } from 'expo-router';
import { Bookmark, Clock, Eye, Gift, Heart, History, RotateCcw, Search, Settings, Trash2 } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import { GradientHero } from '@/components/brand';
import { Button } from '@/components/button';
import { GiftCard } from '@/components/gift-card';
import { Text } from '@/components/text';
import { Card, Pill, SegmentedTabs, Skeleton } from '@/components/ui';
import { logout, useAuth } from '@/lib/auth';
import { formatDate, useDeleteSearch, useGiftSearches, useSavedGifts } from '@/lib/hooks';
import { radius, type ThemeColors } from '@/theme/colors';
import { useTheme, useThemedStyles } from '@/theme/theme-provider';

type ProfileTab = 'history' | 'saved' | 'settings';

export default function ProfileScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const params = useLocalSearchParams<{ tab?: ProfileTab }>();
  const activeTab: ProfileTab = params.tab ?? 'history';
  const searches = useGiftSearches();
  const saved = useSavedGifts();
  const deleteSearch = useDeleteSearch();

  const initial = (user?.firstName?.charAt(0) || user?.email?.charAt(0) || 'U').toUpperCase();

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      {/* Profile header */}
      <GradientHero style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name} testID="text-profile-name">
            {user?.firstName || user?.email || 'User'}
          </Text>
          <Text style={styles.email} numberOfLines={1}>
            {user?.email}
          </Text>
        </View>
      </GradientHero>

      {/* Stats */}
      <View style={styles.statsRow}>
        <Stat icon={Search} color={colors.primary} label="Total Searches" value={searches.data?.length ?? 0} loading={searches.isLoading} />
        <Stat icon={Heart} color={colors.accent} label="Saved Gifts" value={saved.data?.length ?? 0} loading={saved.isLoading} />
        <Stat icon={Gift} color={colors.secondary} label="AI Suggestions" value={(searches.data?.length ?? 0) * 10} loading={searches.isLoading} />
      </View>

      <SegmentedTabs
        value={activeTab}
        onChange={(tab) => router.setParams({ tab })}
        tabs={[
          { value: 'history', label: 'History', icon: History },
          { value: 'saved', label: 'Saved', icon: Bookmark },
          { value: 'settings', label: 'Settings', icon: Settings },
        ]}
      />

      {activeTab === 'history' ? (
        <View style={{ gap: 20 }}>
          {searches.isLoading ? (
            [0, 1, 2].map((i) => <Skeleton key={i} style={{ height: 160 }} />)
          ) : searches.data?.length ? (
            searches.data.map((search) => (
              <Card key={search.id} style={{ padding: 20, gap: 16 }}>
                <View style={{ gap: 10 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.searchTitle}>{search.title}</Text>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={Eye}
                      label="View"
                      onPress={() => router.push({ pathname: '/results', params: { searchId: search.id } })}
                      testID={`button-view-results-${search.id}`}
                    />
                  </View>
                  <Text style={{ color: colors.mutedForeground, lineHeight: 22 }}>
                    {search.recipientAge} year old {search.relationship} who loves {search.interests.slice(0, 80)}...
                  </Text>
                  <View style={styles.pills}>
                    <Pill label={`Age: ${search.recipientAge}`} />
                    <Pill label={search.relationship} />
                    <Pill label={search.budget} />
                    <Pill label={search.occasion} />
                  </View>
                </View>
                <View style={styles.cardFooter}>
                  <View style={styles.dateRow}>
                    <Clock size={16} color={colors.mutedForeground} />
                    <Text style={{ fontSize: 14, color: colors.mutedForeground }}>{formatDate(search.createdAt)}</Text>
                  </View>
                  <View style={{ flexDirection: 'row' }}>
                    <Button
                      variant="ghost"
                      size="sm"
                      label="Use Again"
                      iconRight={RotateCcw}
                      color={colors.primary}
                      onPress={() => router.push({ pathname: '/questionnaire', params: { template: search.id } })}
                      testID={`button-use-again-${search.id}`}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Trash2}
                      label="Delete"
                      color={colors.destructive}
                      disabled={deleteSearch.isPending}
                      onPress={() => deleteSearch.mutate(search.id)}
                      testID={`button-delete-search-${search.id}`}
                    />
                  </View>
                </View>
              </Card>
            ))
          ) : (
            <EmptyState
              icon={History}
              title="No Search History"
              text="You haven't created any gift searches yet."
              action="Start Your First Search"
            />
          )}
        </View>
      ) : null}

      {activeTab === 'saved' ? (
        <View style={{ gap: 24 }}>
          {saved.isLoading ? (
            [0, 1].map((i) => <Skeleton key={i} style={{ height: 256 }} />)
          ) : saved.data?.length ? (
            saved.data.map((item) => <GiftCard key={item.id} suggestion={item.suggestion} isSaved />)
          ) : (
            <EmptyState
              icon={Bookmark}
              title="No Saved Gifts"
              text="You haven't saved any gift ideas yet. Start exploring gift suggestions!"
              action="Find Gift Ideas"
            />
          )}
        </View>
      ) : null}

      {activeTab === 'settings' ? (
        <Card style={{ padding: 24, gap: 16 }}>
          <Text style={{ fontSize: 20, fontWeight: '600' }}>Account Settings</Text>
          <View>
            <Text style={{ fontSize: 14, fontWeight: '500' }}>Email</Text>
            <Text style={{ color: colors.mutedForeground }}>{user?.email}</Text>
          </View>
          <View>
            <Text style={{ fontSize: 14, fontWeight: '500' }}>Name</Text>
            <Text style={{ color: colors.mutedForeground }}>
              {user?.firstName} {user?.lastName}
            </Text>
          </View>
          <View style={{ paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border }}>
            <Button
              variant="destructive"
              label="Sign Out"
              style={{ alignSelf: 'flex-start' }}
              onPress={logout}
              testID="button-sign-out"
            />
          </View>
        </Card>
      ) : null}
    </ScrollView>
  );
}

function Stat({
  icon: Icon,
  color,
  label,
  value,
  loading,
}: {
  icon: typeof Search;
  color: string;
  label: string;
  value: number;
  loading?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Card style={{ flex: 1, alignItems: 'center', paddingVertical: 20, paddingHorizontal: 8, gap: 6 }}>
      <Icon size={28} color={color} />
      {loading ? (
        <Skeleton style={{ height: 28, width: 40 }} />
      ) : (
        <Text style={{ fontSize: 24, fontWeight: '700' }}>{value}</Text>
      )}
      <Text style={{ fontSize: 13, color: colors.mutedForeground, textAlign: 'center' }} numberOfLines={2}>
        {label}
      </Text>
    </Card>
  );
}

function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: typeof Search;
  title: string;
  text: string;
  action: string;
}) {
  const { colors } = useTheme();
  return (
    <Card style={{ padding: 40, alignItems: 'center', gap: 12 }}>
      <Icon size={64} color={colors.mutedForeground} />
      <Text style={{ fontSize: 20, fontWeight: '600' }}>{title}</Text>
      <Text style={{ color: colors.mutedForeground, textAlign: 'center' }}>{text}</Text>
      <Button label={action} style={{ marginTop: 4 }} onPress={() => router.push('/questionnaire')} />
    </Card>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    content: { padding: 16, paddingBottom: 48, gap: 24 },
    header: { borderRadius: radius['2xl'], padding: 24, flexDirection: 'row', alignItems: 'center', gap: 20 },
    avatar: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: { color: '#fff', fontSize: 30, fontWeight: '700' },
    name: { color: '#fff', fontSize: 26, fontWeight: '700' },
    email: { color: 'rgba(255,255,255,0.9)' },
    statsRow: { flexDirection: 'row', gap: 12 },
    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
    searchTitle: { fontSize: 20, fontWeight: '700', flex: 1 },
    pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    cardFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
      paddingTop: 16,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  });
