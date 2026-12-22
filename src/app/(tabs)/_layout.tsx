import { router, Tabs } from 'expo-router';
import { CalendarHeart } from 'lucide-react-native';
import { type ColorValue, Image, type ImageSourcePropType, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CreditsPill, Logo } from '@/components/brand';
import { useNotificationSetup } from '@/lib/hooks';
import { useNotificationTaps } from '@/lib/notifications';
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

// Black-on-transparent PNGs in assets/images/tabIcons. Metro picks the @2x/@3x file for the
// screen's density, and tintColor recolors the black pixels (pink when active, gray otherwise).
const tabIcons = {
  home: require('@/assets/images/tabIcons/home.png'),
  find: require('@/assets/images/tabIcons/find.png'),
  profile: require('@/assets/images/tabIcons/profile.png'),
  options: require('@/assets/images/tabIcons/options.png'),
};

function tabIcon(source: ImageSourcePropType) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Image source={source} style={{ width: size, height: size, tintColor: color }} />;
  }
  return TabIcon;
}

export default function TabLayout() {
  const { colors } = useTheme();
  useNotificationSetup();
  useNotificationTaps();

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
        options={{ title: 'Home', tabBarIcon: tabIcon(tabIcons.home) }}
      />
      <Tabs.Screen
        name="find"
        options={{ title: 'Find Gifts', tabBarIcon: tabIcon(tabIcons.find) }}
        listeners={{
          // "Find Gifts" opens the questionnaire as a full screen instead of switching tabs.
          tabPress: (e) => {
            e.preventDefault();
            router.push('/questionnaire');
          },
        }}
      />
      <Tabs.Screen
        name="dates"
        options={{
          title: 'Dates',
          tabBarIcon: ({ color, size }) => <CalendarHeart size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: tabIcon(tabIcons.profile) }}
      />
      <Tabs.Screen
        name="options"
        options={{ title: 'Options', tabBarIcon: tabIcon(tabIcons.options) }}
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
