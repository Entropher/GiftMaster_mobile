import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { Coins, DollarSign, Receipt, TrendingDown, TrendingUp } from 'lucide-react-native';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Skeleton } from '@/components/ui';
import { transactionsQuery } from '@/lib/data';
import { formatDateTime, useCreditsBalance } from '@/lib/hooks';
import type { Transaction } from '@/lib/types';
import { palette, radius } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';

// Credits balance + transaction history (web: /transactions). Purchasing is intentionally
// not offered in the app, so this screen only shows the balance and past activity.
export default function CreditsScreen() {
  const { colors } = useTheme();
  const balance = useCreditsBalance();
  const transactions = useQuery(transactionsQuery);
  const [refreshing, setRefreshing] = useState(false);

  const credits = balance.data?.credits ?? 0;
  const freeSearches = balance.data?.freeSearches ?? 0;
  const unlimited = balance.data?.unlimited ?? false;
  const list = transactions.data ?? [];
  const totalPurchased = list
    .filter((t) => t.type === 'purchase' && t.status === 'completed')
    .reduce((sum, t) => sum + t.amountCredits, 0);
  const totalUsed = Math.abs(
    list.filter((t) => t.type === 'spend' && t.status === 'completed').reduce((sum, t) => sum + t.amountCredits, 0),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([balance.refetch(), transactions.refetch()]);
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
      {/* Balance */}
      <LinearGradient
        colors={[palette.amber50, palette.orange50]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.balanceCard}>
        <Coins size={36} color={palette.amber600} />
        {balance.isLoading ? (
          <Skeleton style={{ height: 44, width: 96 }} />
        ) : (
          <Text style={styles.balanceValue} testID="text-balance">
            {unlimited ? 'Unlimited' : credits}
          </Text>
        )}
        <Text style={{ fontWeight: '500', color: palette.amber600 }}>
          {unlimited ? 'Searches (admin)' : 'Credits Available'}
        </Text>
        {!unlimited && freeSearches > 0 ? (
          <Text style={{ fontSize: 18, fontWeight: '600', color: palette.green600 }}>+{freeSearches} Free Searches</Text>
        ) : null}
        <Text style={{ fontSize: 13, color: palette.amber800, textAlign: 'center', marginTop: 4 }}>
          {unlimited
            ? 'As an admin, your searches are free and never use credits.'
            : '1 credit = 1 gift search with 10 AI suggestions. Credits never expire.'}
        </Text>
      </LinearGradient>

      {/* Totals */}
      <View style={styles.totalsRow}>
        <Card style={styles.totalCard}>
          <View style={styles.totalTitle}>
            <TrendingUp size={18} color={palette.green600} />
            <Text style={{ fontWeight: '600' }}>Total Purchased</Text>
          </View>
          <Text style={[styles.totalValue, { color: palette.green700 }]} testID="text-total-purchased">
            {totalPurchased}
          </Text>
          <Text style={{ fontSize: 13, color: colors.mutedForeground }}>Credits purchased</Text>
        </Card>
        <Card style={styles.totalCard}>
          <View style={styles.totalTitle}>
            <TrendingDown size={18} color={palette.red600} />
            <Text style={{ fontWeight: '600' }}>Total Used</Text>
          </View>
          <Text style={[styles.totalValue, { color: palette.red700 }]} testID="text-total-used">
            {totalUsed}
          </Text>
          <Text style={{ fontSize: 13, color: colors.mutedForeground }}>Credits spent</Text>
        </Card>
      </View>

      {/* History */}
      <Card style={{ padding: 20 }}>
        <Text style={{ fontSize: 22, fontWeight: '600' }}>All Transactions</Text>
        <Text style={{ fontSize: 14, color: colors.mutedForeground, marginTop: 4, marginBottom: 8 }}>
          Complete history of your credit transactions
        </Text>
        {transactions.isLoading ? (
          [0, 1, 2, 3].map((i) => (
            <View key={i} style={{ paddingVertical: 16, gap: 8 }}>
              <Skeleton style={{ height: 20, width: '75%' }} />
              <Skeleton style={{ width: '50%' }} />
            </View>
          ))
        ) : list.length > 0 ? (
          list.map((t, index) => (
            <TransactionRow key={t.id} transaction={t} last={index === list.length - 1} />
          ))
        ) : (
          <View style={{ alignItems: 'center', paddingVertical: 40, gap: 12 }}>
            <Receipt size={48} color={colors.mutedForeground} />
            <Text style={{ color: colors.mutedForeground }} testID="text-no-transactions">
              No transactions yet
            </Text>
          </View>
        )}
      </Card>
    </ScrollView>
  );
}

const TYPE_INFO = {
  purchase: { label: 'Purchase', icon: TrendingUp, color: palette.green600 },
  spend: { label: 'Gift Search', icon: TrendingDown, color: palette.red600 },
  adjustment: { label: 'Adjustment', icon: DollarSign, color: palette.blue600 },
} as const;

const STATUS_STYLE: Record<string, { bg: string; fg: string }> = {
  completed: { bg: palette.green100, fg: palette.green800 },
  pending: { bg: palette.yellow100, fg: palette.yellow800 },
  failed: { bg: palette.red100, fg: palette.red800 },
  refunded: { bg: palette.gray100, fg: palette.gray800 },
};

function TransactionRow({ transaction: t, last }: { transaction: Transaction; last: boolean }) {
  const { colors } = useTheme();
  const info = TYPE_INFO[t.type] ?? { label: t.type, icon: Receipt, color: colors.foreground };
  const Icon = info.icon;
  const status = STATUS_STYLE[t.status] ?? STATUS_STYLE.refunded;

  return (
    <View
      style={[styles.txRow, !last && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
      testID={`transaction-${t.id}`}>
      <Icon size={20} color={info.color} style={{ marginTop: 2 }} />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Text style={{ fontWeight: '600' }}>{info.label}</Text>
          <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
            <Text style={{ fontSize: 12, fontWeight: '500', color: status.fg }}>
              {t.status.charAt(0).toUpperCase() + t.status.slice(1)}
            </Text>
          </View>
        </View>
        <Text style={{ fontSize: 14, color: colors.mutedForeground }}>{formatDateTime(t.createdAt)}</Text>
        {t.paddleTransactionId ? (
          <Text style={{ fontSize: 12, color: colors.mutedForeground }}>Transaction ID: {t.paddleTransactionId}</Text>
        ) : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: t.amountCredits > 0 ? palette.green700 : palette.red700 }}>
          {t.amountCredits > 0 ? '+' : ''}
          {t.amountCredits}
        </Text>
        {t.amountUsd ? (
          <Text style={{ fontSize: 14, color: colors.mutedForeground }}>${parseFloat(t.amountUsd).toFixed(2)}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, gap: 20 },
  balanceCard: {
    alignItems: 'center',
    gap: 6,
    padding: 24,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: palette.amber200,
  },
  balanceValue: { fontSize: 40, fontWeight: '700', color: palette.amber700 },
  totalsRow: { flexDirection: 'row', gap: 12 },
  totalCard: { flex: 1, padding: 16, gap: 6 },
  totalTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  totalValue: { fontSize: 28, fontWeight: '700' },
  txRow: { flexDirection: 'row', gap: 12, paddingVertical: 16 },
  statusBadge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
});
