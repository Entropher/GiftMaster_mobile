import { router, Tabs } from 'expo-router';
import { Gift, House, Settings, User } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CreditsPill, Logo } from '@/components/brand';
import { fontFamilies } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';

// Top bar shared by all tabs: logo on the left, credits pill on the right (web navigation bar).
function AppHeader() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.header,
        { paddingTop: insets.top, backgroundColor: colors.card, borderBottomColor: colors.border },
      ]}>
      <View style={styles.headerRow}>
        <Logo size={36} />
        <CreditsPill />
      </View>
    </View>
  );
}

export default function TabLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        header: () => <AppHeader />,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: fontFamilies['500'], fontSize: 11 },
        sceneStyle: { backgroundColor: colors.background },
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: ({ color, size }) => <House color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="find"
        options={{ title: 'Find Gifts', tabBarIcon: ({ color, size }) => <Gift color={color} size={size} /> }}
        listeners={{
          // "Find Gifts" opens the questionnaire as a full screen instead of switching tabs.
          tabPress: (e) => {
            e.preventDefault();
            router.push('/questionnaire');
          },
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: ({ color, size }) => <User color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="options"
        options={{ title: 'Options', tabBarIcon: ({ color, size }) => <Settings color={color} size={size} /> }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  header: { borderBottomWidth: StyleSheet.hairlineWidth },
  headerRow: {
    height: 60,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
