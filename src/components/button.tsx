import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/text';
import { radius } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';

export type ButtonVariant = 'default' | 'secondary' | 'destructive' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'default' | 'lg';

type ButtonProps = {
  label?: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  disabled?: boolean;
  loading?: boolean;
  /** Overrides the text and icon color. */
  color?: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  testID?: string;
  accessibilityLabel?: string;
};

// Mirrors the web app's shadcn <Button> variants and sizes.
export function Button({
  label,
  onPress,
  variant = 'default',
  size = 'default',
  icon: Icon,
  iconRight: IconRight,
  disabled,
  loading,
  color,
  style,
  children,
  testID,
  accessibilityLabel,
}: ButtonProps) {
  const { colors } = useTheme();

  const variantStyle: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    default: { bg: colors.primary, fg: colors.primaryForeground },
    secondary: { bg: colors.secondary, fg: colors.secondaryForeground },
    destructive: { bg: colors.destructive, fg: colors.destructiveForeground },
    outline: { bg: colors.background, fg: colors.foreground, border: colors.input },
    ghost: { bg: 'transparent', fg: colors.foreground },
  };
  const v = variantStyle[variant];
  const fg = color ?? v.fg;
  const s = sizes[size];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: s.height,
          paddingHorizontal: s.paddingX,
          backgroundColor: v.bg,
          borderColor: v.border ?? 'transparent',
          borderWidth: v.border ? 1 : 0,
          opacity: disabled || loading ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : Icon ? (
        <Icon size={s.icon} color={fg} />
      ) : null}
      {label ? <Text style={[styles.label, { color: fg, fontSize: s.font }]}>{label}</Text> : null}
      {children}
      {IconRight ? (
        <View>
          <IconRight size={s.icon} color={fg} />
        </View>
      ) : null}
    </Pressable>
  );
}

const sizes: Record<ButtonSize, { height: number; paddingX: number; font: number; icon: number }> = {
  sm: { height: 36, paddingX: 12, font: 14, icon: 16 },
  default: { height: 44, paddingX: 16, font: 14, icon: 16 },
  lg: { height: 52, paddingX: 28, font: 16, icon: 20 },
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius.md,
    paddingVertical: 8,
  },
  label: { fontWeight: '500', textAlign: 'center' },
});
