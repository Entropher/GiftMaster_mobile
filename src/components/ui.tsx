import { useEffect, useState, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Check, ChevronDown } from 'lucide-react-native';

import { Text } from '@/components/text';
import { fontFamilies, radius, type ThemeColors } from '@/theme/colors';
import { useTheme, useThemedStyles } from '@/theme/theme-provider';

// ── Card ──────────────────────────────────────────────────────────────────────

export function Card({
  children,
  style,
  testID,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.card, style]} testID={testID}>
      {children}
    </View>
  );
}

// ── Badge / pill ──────────────────────────────────────────────────────────────

export function Pill({
  label,
  backgroundColor,
  color,
  bold,
  small,
}: {
  label: string;
  backgroundColor?: string;
  color?: string;
  bold?: boolean;
  small?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        backgroundColor: backgroundColor ?? colors.muted,
        borderRadius: small ? 6 : radius.full,
        paddingHorizontal: small ? 8 : 12,
        paddingVertical: 4,
        alignSelf: 'flex-start',
      }}>
      <Text
        style={{
          fontSize: small ? 12 : 14,
          color: color ?? colors.foreground,
          fontWeight: bold ? '600' : '400',
        }}>
        {label}
      </Text>
    </View>
  );
}

// ── Form label + text input ───────────────────────────────────────────────────

export function FieldLabel({ children, large }: { children: ReactNode; large?: boolean }) {
  return (
    <Text style={{ fontSize: large ? 18 : 14, fontWeight: large ? '600' : '500', marginBottom: 8 }}>
      {children}
    </Text>
  );
}

export function FieldError({ message }: { message?: string | null }) {
  const { colors } = useTheme();
  if (!message) return null;
  return <Text style={{ color: colors.destructive, fontSize: 14, marginTop: 6 }}>{message}</Text>;
}

export function Input({
  style,
  multiline,
  onFocus,
  onBlur,
  ...props
}: Omit<TextInputProps, 'style'> & { style?: StyleProp<TextStyle> }) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.mutedForeground}
      multiline={multiline}
      textAlignVertical={multiline ? 'top' : 'center'}
      {...props}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[
        {
          minHeight: multiline ? 96 : 44,
          borderWidth: focused ? 2 : 1,
          borderColor: focused ? colors.primary : colors.input,
          borderRadius: radius.md,
          backgroundColor: colors.background,
          paddingHorizontal: focused ? 11 : 12,
          paddingVertical: multiline ? 10 : 8,
          fontSize: 16,
          color: colors.foreground,
          fontFamily: fontFamilies['400'],
        },
        style,
      ]}
    />
  );
}

// ── Skeleton (pulsing placeholder) ────────────────────────────────────────────

export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.5, { duration: 900 }), -1, true);
  }, [opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      style={[{ backgroundColor: colors.muted, borderRadius: radius.md, height: 16 }, animated, style]}
    />
  );
}

// ── Dialog ────────────────────────────────────────────────────────────────────

export function Dialog({
  visible,
  onClose,
  children,
  testID,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  testID?: string;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.dialog} onPress={() => {}} testID={testID}>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ── Select (dropdown → bottom sheet on mobile) ────────────────────────────────

export type SelectOption = { value: string; label: string };

export function Select({
  value,
  options,
  onChange,
  placeholder,
  style,
  testID,
}: {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={[styles.selectTrigger, style]}
        testID={testID}
        accessibilityRole="button">
        <Text style={{ fontSize: 16, color: selected ? colors.foreground : colors.mutedForeground }}>
          {selected?.label ?? placeholder ?? 'Select'}
        </Text>
        <ChevronDown size={16} color={colors.mutedForeground} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.sheetOverlay} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <ScrollView>
              {options.map((opt) => {
                const active = opt.value === value;
                return (
                  <Pressable
                    key={opt.value}
                    style={({ pressed }) => [styles.sheetRow, pressed && { backgroundColor: colors.muted }]}
                    onPress={() => {
                      setOpen(false);
                      if (opt.value !== value) onChange(opt.value);
                    }}>
                    <Text style={{ fontSize: 16, fontWeight: active ? '600' : '400' }}>{opt.label}</Text>
                    {active ? <Check size={18} color={colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

// ── Segmented tabs (shadcn <Tabs> look) ───────────────────────────────────────

export function SegmentedTabs<T extends string>({
  value,
  onChange,
  tabs,
}: {
  value: T;
  onChange: (value: T) => void;
  tabs: { value: T; label: string; icon?: React.ComponentType<{ size?: number; color?: string }> }[];
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.tabsList}>
      {tabs.map((tab) => {
        const active = tab.value === value;
        const Icon = tab.icon;
        return (
          <Pressable
            key={tab.value}
            onPress={() => onChange(tab.value)}
            style={[styles.tabTrigger, active && styles.tabTriggerActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            testID={`tab-${tab.value}`}>
            {Icon ? <Icon size={16} color={active ? colors.foreground : colors.mutedForeground} /> : null}
            <Text
              numberOfLines={1}
              style={{ fontSize: 13, fontWeight: '500', color: active ? colors.foreground : colors.mutedForeground }}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.card,
      borderColor: c.border,
      borderWidth: 1,
      borderRadius: radius.lg,
      shadowColor: '#000',
      shadowOpacity: 0.05,
      shadowRadius: 2,
      shadowOffset: { width: 0, height: 1 },
      elevation: 1,
    },
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'center',
      padding: 20,
    },
    dialog: {
      backgroundColor: c.card,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: c.border,
      padding: 24,
      gap: 16,
    },
    selectTrigger: {
      minHeight: 44,
      borderWidth: 1,
      borderColor: c.input,
      borderRadius: radius.md,
      backgroundColor: c.background,
      paddingHorizontal: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    sheetOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: c.card,
      borderTopLeftRadius: radius['2xl'],
      borderTopRightRadius: radius['2xl'],
      paddingVertical: 12,
      paddingBottom: 36,
      maxHeight: '60%',
    },
    sheetRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 24,
      paddingVertical: 14,
    },
    tabsList: {
      flexDirection: 'row',
      backgroundColor: c.muted,
      borderRadius: radius.md,
      padding: 4,
      minHeight: 44,
    },
    tabTrigger: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      borderRadius: radius.sm,
      paddingHorizontal: 6,
      paddingVertical: 8,
    },
    tabTriggerActive: {
      backgroundColor: c.background,
      shadowColor: '#000',
      shadowOpacity: 0.08,
      shadowRadius: 2,
      shadowOffset: { width: 0, height: 1 },
      elevation: 1,
    },
  });
