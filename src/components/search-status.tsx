import { router } from 'expo-router';
import { Coins, Sparkles } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { GradientHero } from '@/components/brand';
import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { Dialog } from '@/components/ui';
import { palette, radius } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';

function BouncingDot({ delay }: { delay: number }) {
  const { colors } = useTheme();
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(
      delay,
      withRepeat(withSequence(withTiming(-10, { duration: 300 }), withTiming(0, { duration: 300 })), -1),
    );
  }, [delay, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, style]} />;
}

// Full-screen "Finding Perfect Gifts..." state shown while the AI generates suggestions.
export function GeneratingView({ description }: { description: string }) {
  const { colors } = useTheme();
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(0.6, { duration: 1000 }), -1, true);
  }, [pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <View style={[styles.generating, { backgroundColor: colors.muted }]}>
      <Animated.View style={pulseStyle}>
        <GradientHero style={styles.circle}>
          <Sparkles size={40} color="#fff" />
        </GradientHero>
      </Animated.View>
      <View style={{ gap: 12 }}>
        <Text style={styles.title} testID="text-generating-title">
          Finding Perfect Gifts...
        </Text>
        <Text style={[styles.description, { color: colors.mutedForeground }]}>{description}</Text>
      </View>
      <View style={styles.dots}>
        <BouncingDot delay={0} />
        <BouncingDot delay={200} />
        <BouncingDot delay={400} />
      </View>
    </View>
  );
}

// Shown when a search is refused because the user has no credits and no free searches left.
// Per the app's "balance only" decision, it points to the Credits screen instead of a purchase.
export function NoCreditsDialog({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  return (
    <Dialog visible={visible} onClose={onClose} testID="dialog-no-credits">
      <View style={styles.dialogTitleRow}>
        <Coins size={24} color={palette.amber600} />
        <Text style={styles.dialogTitle}>Out of Credits & Free Searches</Text>
      </View>
      <Text style={{ color: colors.mutedForeground, fontSize: 14, lineHeight: 20 }}>
        You&apos;ve used all your free searches and don&apos;t have any credits left, so new gift searches are paused.
      </Text>
      <View style={[styles.infoRow, { backgroundColor: palette.amber50, borderColor: palette.amber200 }]}>
        <Text style={{ fontSize: 14, fontWeight: '500', color: palette.amber900 }}>1 Credit = 1 Search</Text>
        <Text style={{ fontSize: 14, color: palette.amber700 }}>10 AI Suggestions</Text>
      </View>
      <View style={styles.dialogFooter}>
        <Button label="Close" variant="outline" onPress={onClose} testID="button-close-dialog" />
        <Button
          label="View Credits"
          icon={Coins}
          style={{ backgroundColor: palette.amber600 }}
          onPress={() => {
            onClose();
            router.push('/credits');
          }}
          testID="button-view-credits-dialog"
        />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  generating: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 32 },
  circle: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 30, fontWeight: '700', textAlign: 'center' },
  description: { fontSize: 18, textAlign: 'center', lineHeight: 26 },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  dialogTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dialogTitle: { fontSize: 20, fontWeight: '600', flexShrink: 1 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  dialogFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
});
