import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { radius } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';

export type Choice = { value: string; label: string; emoji?: string };

// Grid of toggle buttons used throughout the questionnaire (web: outline vs. filled <Button>s).
export function ChoiceGrid({
  options,
  isSelected,
  onPress,
  columns = 2,
  testIdPrefix,
  compact,
}: {
  options: Choice[];
  isSelected: (value: string) => boolean;
  onPress: (value: string) => void;
  columns?: number;
  testIdPrefix: string;
  compact?: boolean;
}) {
  const { colors } = useTheme();
  const gap = 12;

  return (
    <View style={[styles.grid, { gap }]}>
      {options.map((opt) => {
        const selected = isSelected(opt.value);
        return (
          <Pressable
            key={opt.value}
            onPress={() => onPress(opt.value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            testID={`${testIdPrefix}-${opt.value.toLowerCase().replace(/\s+/g, '-')}`}
            style={({ pressed }) => [
              styles.choice,
              {
                width: `${(100 - (columns - 1) * 3) / columns}%`,
                paddingVertical: opt.emoji ? 14 : compact ? 10 : 12,
                backgroundColor: selected ? colors.primary : colors.background,
                borderColor: selected ? colors.primary : colors.input,
                opacity: pressed ? 0.85 : 1,
              },
            ]}>
            {opt.emoji ? <Text style={styles.emoji}>{opt.emoji}</Text> : null}
            <Text
              style={{
                fontSize: 14,
                fontWeight: '500',
                textAlign: 'center',
                color: selected ? colors.primaryForeground : colors.foreground,
              }}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Pill-shaped multi-select chips for hobbies ("+ Art" / "✓ Art").
export function HobbyChips({
  options,
  selected,
  onToggle,
}: {
  options: string[];
  selected: string[];
  onToggle: (hobby: string) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.chips}>
      {options.map((hobby) => {
        const active = selected.includes(hobby);
        return (
          <Pressable
            key={hobby}
            onPress={() => onToggle(hobby)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            testID={`button-hobby-${hobby.toLowerCase()}`}
            style={[
              styles.chip,
              {
                backgroundColor: active ? colors.primary : colors.background,
                borderColor: active ? colors.primary : colors.input,
              },
            ]}>
            <Text
              style={{ fontSize: 14, fontWeight: '500', color: active ? colors.primaryForeground : colors.foreground }}>
              {active ? '✓ ' : '+ '}
              {hobby}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  choice: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  emoji: { fontSize: 24, marginBottom: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 7 },
});
