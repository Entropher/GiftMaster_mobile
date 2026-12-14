import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { subscribeToToasts, type ActiveToast } from '@/lib/toast';
import { radius } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';

export function Toaster() {
  const [current, setCurrent] = useState<ActiveToast | null>(null);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  useEffect(() => subscribeToToasts(setCurrent), []);

  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setCurrent(null), 3500);
    return () => clearTimeout(timer);
  }, [current]);

  if (!current) return null;

  const destructive = current.variant === 'destructive';

  return (
    <View pointerEvents="box-none" style={[styles.container, { top: insets.top + 8 }]}>
      <Animated.View key={current.id} entering={FadeInUp} exiting={FadeOutUp}>
        <Pressable
          onPress={() => setCurrent(null)}
          style={[
            styles.toast,
            {
              backgroundColor: destructive ? colors.destructive : colors.card,
              borderColor: destructive ? colors.destructive : colors.border,
            },
          ]}>
          <Text
            style={[
              styles.title,
              { color: destructive ? colors.destructiveForeground : colors.foreground },
            ]}>
            {current.title}
          </Text>
          {current.description ? (
            <Text
              style={[
                styles.description,
                { color: destructive ? colors.destructiveForeground : colors.mutedForeground },
              ]}>
              {current.description}
            </Text>
          ) : null}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 1000,
  },
  toast: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  title: { fontSize: 14, fontWeight: '600' },
  description: { fontSize: 14, marginTop: 2 },
});
