import { Text as RNText, StyleSheet, type TextProps } from 'react-native';

import { fontFamilies } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';

// Drop-in replacement for React Native's <Text> that uses the Inter font (like the website)
// and the theme's foreground color. React Native needs one font family per weight, so the
// `fontWeight` in a style is translated into the matching Inter family.
export function Text({ style, ...props }: TextProps) {
  const { colors } = useTheme();
  const flat = StyleSheet.flatten([{ color: colors.foreground, fontSize: 16 }, style]);
  const fontFamily = fontFamilies[String(flat?.fontWeight ?? '400')] ?? fontFamilies['400'];
  return <RNText {...props} style={[flat, { fontFamily, fontWeight: undefined }]} />;
}
