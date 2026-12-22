import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Coins, Gift } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/text';
import { creditsBalanceQuery } from '@/lib/data';
import { palette, radius } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';

// The site's signature pink → purple gradient (`.gradient-hero`, 135deg).
export function GradientHero({
  children,
  style,
  colors: gradientColors,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  colors?: readonly [string, string];
}) {
  const { colors } = useTheme();
  return (
    <LinearGradient
      colors={gradientColors ?? [colors.primary, colors.secondary]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={style}>
      {children}
    </LinearGradient>
  );
}

// Gradient square with a gift icon + "GiftMaster" wordmark, as in the web navigation bar.
export function Logo({ size = 40 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.logoRow}>
      <GradientHero style={[styles.logoMark, { width: size, height: size }]}>
        <Gift size={size * 0.5} color="#fff" />
      </GradientHero>
      <Text style={[styles.wordmark, { color: colors.primary, fontSize: size * 0.6 }]}>GiftMaster</Text>
    </View>
  );
}

// Amber → orange credits pill from the web navigation bar. Opens the Credits screen.
export function CreditsPill() {
  const { data } = useQuery(creditsBalanceQuery);
  const credits = data?.credits ?? 0;
  const freeSearches = data?.freeSearches ?? 0;
  const unlimited = data?.unlimited ?? false;

  return (
    <Pressable
      onPress={() => router.push('/credits')}
      accessibilityRole="button"
      accessibilityLabel={
        unlimited
          ? 'Unlimited searches'
          : `Credits: ${credits}${freeSearches > 0 ? `, plus ${freeSearches} free searches` : ''}`
      }
      testID="button-credits">
      <LinearGradient
        colors={[palette.amber500, palette.orange500]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.pill}>
        <Coins size={16} color="#fff" />
        <Text style={styles.pillCount}>{unlimited ? 'Unlimited' : credits}</Text>
        {!unlimited && freeSearches > 0 ? (
          <View style={styles.freeChip}>
            <Text style={styles.freeText}>+{freeSearches} free</Text>
          </View>
        ) : null}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoMark: { borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  wordmark: { fontWeight: '700' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.lg,
  },
  pillCount: { color: '#fff', fontWeight: '600', fontSize: 15 },
  freeChip: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  freeText: { color: '#fff', fontSize: 12 },
});
