// Colors converted from the web app's CSS variables (client/src/index.css).
// HSL values from the website are noted next to each hex value.

export const lightColors = {
  background: '#FBFAF9', // hsl(30, 20%, 98%)
  foreground: '#0F172A', // hsl(222, 47%, 11%)
  card: '#FFFFFF',
  cardForeground: '#0F172A',
  primary: '#FB6A7D', // hsl(352, 95%, 70%)
  primaryForeground: '#FFFFFF',
  secondary: '#7C3BED', // hsl(262, 83%, 58%)
  secondaryForeground: '#FFFFFF',
  muted: '#F3F4F6', // hsl(220, 14%, 96%)
  mutedForeground: '#6B7280', // hsl(220, 9%, 46%)
  accent: '#F59E0B', // hsl(38, 92%, 50%)
  accentForeground: '#FFFFFF',
  destructive: '#EF4444', // hsl(0, 84%, 60%)
  destructiveForeground: '#FFFFFF',
  border: '#E5E7EB', // hsl(220, 13%, 91%)
  input: '#E5E7EB',
  success: '#22C55E', // hsl(142, 71%, 45%)
};

export type ThemeColors = typeof lightColors;

export const darkColors: ThemeColors = {
  background: '#000000',
  foreground: '#E6E8E9', // hsl(200, 7%, 91%)
  card: '#17181C', // hsl(228, 10%, 10%)
  cardForeground: '#D9D9D9', // hsl(0, 0%, 85%)
  primary: '#FB6A7D',
  primaryForeground: '#FFFFFF',
  secondary: '#7C3BED',
  secondaryForeground: '#FFFFFF',
  muted: '#171717', // hsl(0, 0%, 9%)
  mutedForeground: '#71757A', // hsl(210, 4%, 46%)
  accent: '#F59E0B',
  accentForeground: '#FFFFFF',
  destructive: '#EF4444',
  destructiveForeground: '#FFFFFF',
  border: '#242628', // hsl(210, 5%, 15%)
  input: '#212F3B', // hsl(207, 28%, 18%)
  success: '#22C55E',
};

// Fixed Tailwind palette colors the web app uses directly (amber credits cards, status badges, etc.).
export const palette = {
  amber50: '#FFFBEB',
  amber100: '#FEF3C7',
  amber200: '#FDE68A',
  amber300: '#FCD34D',
  amber500: '#F59E0B',
  amber600: '#D97706',
  amber700: '#B45309',
  amber800: '#92400E',
  amber900: '#78350F',
  orange50: '#FFF7ED',
  orange500: '#F97316',
  green50: '#F0FDF4',
  green100: '#DCFCE7',
  green200: '#BBF7D0',
  green600: '#16A34A',
  green700: '#15803D',
  green800: '#166534',
  green900: '#14532D',
  red100: '#FEE2E2',
  red600: '#DC2626',
  red700: '#B91C1C',
  red800: '#991B1B',
  yellow100: '#FEF9C3',
  yellow800: '#854D0E',
  gray100: '#F3F4F6',
  gray400: '#9CA3AF',
  gray800: '#1F2937',
  blue600: '#2563EB',
  indigo600: '#4F46E5',
  indigo700: '#4338CA',
  purple600: '#9333EA',
  white: '#FFFFFF',
  black: '#000000',
};

// Border radius scale (web --radius is 0.75rem = 12px).
export const radius = {
  sm: 8,
  md: 10,
  lg: 12,
  xl: 12,
  '2xl': 16,
  full: 999,
};

// Inter font family names, one per weight (React Native needs a separate family per weight).
export const fontFamilies: Record<string, string> = {
  '400': 'Inter_400Regular',
  normal: 'Inter_400Regular',
  '500': 'Inter_500Medium',
  '600': 'Inter_600SemiBold',
  '700': 'Inter_700Bold',
  bold: 'Inter_700Bold',
};
