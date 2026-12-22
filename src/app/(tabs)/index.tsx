import { router } from 'expo-router';
import { AlertCircle, ArrowRight, Clock, Coins, Eye, Gift, Heart, Search, Sparkles, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { GradientHero } from '@/components/brand';
import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { Card, Pill, Skeleton } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { formatDate, useCreditsBalance, useDeleteSearch, useGiftSearches, useSavedGifts } from '@/lib/hooks';
import { palette, radius, type ThemeColors } from '@/theme/colors';
import { useTheme, useThemedStyles } from '@/theme/theme-provider';

export default function HomeScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const searches = useGiftSearches();
  const saved = useSavedGifts();
  const balance = useCreditsBalance();
  const deleteSearch = useDeleteSearch();
  const [refreshing, setRefreshing] = useState(false);

  const credits = balance.data?.credits ?? 0;
  const freeSearches = balance.data?.freeSearches ?? 0;
  const unlimited = balance.data?.unlimited ?? false;
  const searchCount = searches.data?.length ?? 0;

  // Pull down to refresh (e.g. after buying credits on the website).
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([searches.refetch(), saved.refetch(), balance.refetch()]);
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
      {/* Hero */}
      <GradientHero style={styles.hero}>
        <Text style={styles.heroTitle} testID="text-welcome-title">
          Welcome back, {user?.firstName || user?.email}!
        </Text>
        <Text style={styles.heroText}>
          Ready to find more amazing gifts? Start a new search or explore your previous discoveries.
        </Text>
        <Button
          size="lg"
          icon={Sparkles}
          label="Start New Gift Search"
          color={colors.primary}
          style={styles.heroButton}
          onPress={() => router.push('/questionnaire')}
          testID="button-start-new-search"
        />
      </GradientHero>

      {/* Out-of-credits alert */}
      {balance.isSuccess && !unlimited && credits === 0 && freeSearches === 0 ? (
        <View style={styles.alertSection}>
          <View style={styles.alert}>
            <AlertCircle size={20} color={palette.amber600} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontWeight: '600', color: palette.amber900 }} testID="text-no-credits-alert">
                You&apos;re out of credits!
              </Text>
              <Text style={{ fontSize: 14, color: palette.amber800 }}>
                New gift searches are paused until your balance is topped up.
              </Text>
              <Button
                size="sm"
                label="View Credits"
                style={{ backgroundColor: palette.amber600, alignSelf: 'flex-start', marginTop: 6 }}
                onPress={() => router.push('/credits')}
              />
            </View>
          </View>
        </View>
      ) : null}

      {/* Quick stats */}
      <View style={styles.statsSection}>
        <View style={styles.creditsCard} testID="card-credits">
          <Coins size={32} color={palette.amber600} />
          {balance.isLoading ? (
            <Skeleton style={{ height: 36, width: 80 }} />
          ) : (
            <Text style={styles.creditsCount} testID="text-credits-count">
              {unlimited ? 'Unlimited' : credits}
            </Text>
          )}
          <Text style={{ fontSize: 14, fontWeight: '500', color: palette.amber600 }}>
            {unlimited ? 'Searches (admin)' : 'Credits Available'}
          </Text>
          {!unlimited && freeSearches > 0 ? (
            <Text style={{ fontSize: 18, fontWeight: '600', color: palette.green600 }}>
              +{freeSearches} Free Searches
            </Text>
          ) : null}
          <Button
            size="sm"
            variant="outline"
            label="View Details"
            color={palette.amber700}
            style={{ borderColor: palette.amber300, backgroundColor: 'transparent', marginTop: 4 }}
            onPress={() => router.push('/credits')}
          />
        </View>

        <View style={styles.statRow}>
          <StatCard icon={Search} color={colors.primary} value={searchCount} label="Gift Searches" loading={searches.isLoading} />
          <StatCard icon={Heart} color={colors.accent} value={saved.data?.length ?? 0} label="Saved Gifts" loading={saved.isLoading} />
          <StatCard icon={Gift} color={colors.secondary} value={searchCount * 10} label="AI Suggestions" loading={searches.isLoading} />
        </View>
      </View>

      {/* Recent searches */}
      <View style={styles.section}>
        <SectionHeader title="Recent Searches" onViewAll={() => router.push('/profile')} />
        <View style={{ gap: 16 }}>
          {searches.isLoading ? (
            <LoadingCards />
          ) : searches.data?.length ? (
            searches.data.slice(0, 3).map((search) => (
              <Card key={search.id} style={styles.listCard}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>{search.title}</Text>
                  <View style={styles.dateRow}>
                    <Clock size={12} color={colors.mutedForeground} />
                    <Text style={styles.dateText}>{formatDate(search.createdAt)}</Text>
                  </View>
                </View>
                <Text style={styles.cardText}>
                  {search.recipientAge} year old {search.relationship} • {search.interests.slice(0, 50)}...
                </Text>
                <View style={styles.pillsRow}>
                  <Pill label={search.budget} small />
                  <Pill label={search.occasion} small />
                </View>
                <View style={styles.actionsRow}>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={Eye}
                    label="View"
                    onPress={() => router.push({ pathname: '/results', params: { searchId: search.id } })}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    label="Delete"
                    color={colors.destructive}
                    disabled={deleteSearch.isPending}
                    onPress={() => deleteSearch.mutate(search.id)}
                  />
                </View>
              </Card>
            ))
          ) : (
            <EmptyCard icon={Search} text="No searches yet. Start your first gift search!" />
          )}
        </View>
      </View>

      {/* Saved gifts */}
      <View style={[styles.section, { paddingTop: 0 }]}>
        <SectionHeader
          title="Saved Gifts"
          onViewAll={() => router.push({ pathname: '/profile', params: { tab: 'saved' } })}
        />
        <View style={{ gap: 16 }}>
          {saved.isLoading ? (
            <LoadingCards />
          ) : saved.data?.length ? (
            saved.data.slice(0, 3).map((item) => (
              <Card key={item.id} style={styles.listCard}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>{item.suggestion.title}</Text>
                  <Heart size={16} color={colors.primary} fill={colors.primary} />
                </View>
                <Text style={styles.cardText}>{item.suggestion.description.slice(0, 100)}...</Text>
                <Pill
                  label={item.suggestion.budgetRange}
                  backgroundColor="rgba(245,158,11,0.1)"
                  color={colors.accent}
                  bold
                  small
                />
              </Card>
            ))
          ) : (
            <EmptyCard icon={Heart} text="No saved gifts yet. Find some gifts to save!" />
          )}
        </View>
      </View>
    </ScrollView>
  );
}

function StatCard({
  icon: Icon,
  color,
  value,
  label,
  loading,
}: {
  icon: typeof Search;
  color: string;
  value: number;
  label: string;
  loading?: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <Card style={styles.statCard}>
      <Icon size={28} color={color} />
      {loading ? <Skeleton style={{ height: 28, width: 40 }} /> : <Text style={styles.statValue}>{value}</Text>}
      <Text style={styles.statLabel} numberOfLines={2}>
        {label}
      </Text>
    </Card>
  );
}

function SectionHeader({ title, onViewAll }: { title: string; onViewAll: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
      <Text style={{ fontSize: 24, fontWeight: '700' }}>{title}</Text>
      <Button variant="outline" size="sm" label="View All" iconRight={ArrowRight} onPress={onViewAll} />
    </View>
  );
}

function EmptyCard({ icon: Icon, text }: { icon: typeof Search; text: string }) {
  const { colors } = useTheme();
  return (
    <Card style={{ padding: 32, alignItems: 'center', gap: 16 }}>
      <Icon size={48} color={colors.mutedForeground} />
      <Text style={{ color: colors.mutedForeground, textAlign: 'center' }}>{text}</Text>
    </Card>
  );
}

function LoadingCards() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <Card key={i} style={{ padding: 16, gap: 8 }}>
          <Skeleton style={{ height: 22, width: '75%' }} />
          <Skeleton style={{ width: '100%' }} />
          <Skeleton style={{ width: '50%' }} />
        </Card>
      ))}
    </>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    hero: { paddingVertical: 48, paddingHorizontal: 20, alignItems: 'center', gap: 20 },
    heroTitle: { color: '#fff', fontSize: 32, fontWeight: '700', textAlign: 'center' },
    heroText: { color: 'rgba(255,255,255,0.9)', fontSize: 18, textAlign: 'center', lineHeight: 26 },
    heroButton: { backgroundColor: '#fff', marginTop: 8 },
    alertSection: {
      paddingVertical: 20,
      paddingHorizontal: 16,
      backgroundColor: palette.amber50,
      borderBottomWidth: 1,
      borderBottomColor: palette.amber200,
    },
    alert: {
      flexDirection: 'row',
      gap: 12,
      backgroundColor: '#fff',
      borderWidth: 1,
      borderColor: palette.amber300,
      borderRadius: radius.lg,
      padding: 16,
    },
    statsSection: {
      paddingVertical: 32,
      paddingHorizontal: 16,
      backgroundColor: c.card,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      gap: 16,
    },
    creditsCard: {
      alignItems: 'center',
      gap: 6,
      padding: 24,
      borderRadius: radius.lg,
      borderWidth: 2,
      borderColor: palette.amber200,
      backgroundColor: palette.amber50,
    },
    creditsCount: { fontSize: 30, fontWeight: '700', color: palette.amber700 },
    statRow: { flexDirection: 'row', gap: 12 },
    statCard: { flex: 1, alignItems: 'center', paddingVertical: 20, paddingHorizontal: 8, gap: 6 },
    statValue: { fontSize: 24, fontWeight: '700' },
    statLabel: { fontSize: 13, color: c.mutedForeground, textAlign: 'center' },
    section: { paddingHorizontal: 16, paddingVertical: 40 },
    listCard: { padding: 16, gap: 10 },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
    cardTitle: { fontWeight: '600', flex: 1 },
    dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    dateText: { fontSize: 12, color: c.mutedForeground },
    cardText: { fontSize: 14, color: c.mutedForeground, lineHeight: 20 },
    pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    actionsRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  });
