import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ArrowRight, Bot, ClipboardList, Heart } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GradientHero, Logo } from '@/components/brand';
import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { SITE_URL } from '@/lib/api';
import { radius, type ThemeColors } from '@/theme/colors';
import { useTheme, useThemedStyles } from '@/theme/theme-provider';

// Port of the website's landing page (shown when signed out).
export default function WelcomeScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [howItWorksY, setHowItWorksY] = useState(0);

  const steps = [
    {
      icon: ClipboardList,
      color: colors.primary,
      bg: 'rgba(251,106,125,0.1)',
      title: 'Answer Questions',
      text: 'Tell us about the recipient - their age, interests, relationship, and budget preferences',
    },
    {
      icon: Bot,
      color: colors.secondary,
      bg: 'rgba(124,59,237,0.1)',
      title: 'AI Analysis',
      text: 'Our AI analyzes the information to generate personalized gift suggestions',
    },
    {
      icon: Heart,
      color: colors.accent,
      bg: 'rgba(245,158,11,0.1)',
      title: 'Get Suggestions',
      text: "Browse curated gift ideas, save your favorites, and make someone's day special",
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Top bar (web navigation, signed-out state) */}
      <View style={[styles.topBar, { paddingTop: insets.top }]}>
        <View style={styles.topBarRow}>
          <Logo size={36} />
          <Button variant="ghost" size="sm" label="Sign In" onPress={() => router.push('/login')} testID="button-signin" />
        </View>
      </View>

      <ScrollView ref={scrollRef}>
        {/* Hero */}
        <GradientHero style={styles.hero}>
          <Text style={styles.heroTitle} testID="text-hero-title">
            Find the Perfect Gift with AI
          </Text>
          <Text style={styles.heroText}>
            Get personalized gift suggestions powered by AI. Answer a few simple questions and discover thoughtful
            presents for any occasion.
          </Text>
          <View style={{ gap: 16 }}>
            <Button
              size="lg"
              label="Start Finding Gifts"
              iconRight={ArrowRight}
              color={colors.primary}
              style={{ backgroundColor: '#fff' }}
              onPress={() => router.push('/register')}
              testID="button-start-finding-gifts"
            />
            <Button
              size="lg"
              label="See How It Works"
              color="#fff"
              style={styles.ghostHeroButton}
              onPress={() => scrollRef.current?.scrollTo({ y: howItWorksY, animated: true })}
              testID="button-see-how-it-works"
            />
          </View>
          <View style={styles.stats}>
            <Stat value="2K+" label="Gifts Found" />
            <Stat value="1K+" label="Happy Users" />
            <Stat value="4.7/5" label="Rating" />
          </View>
        </GradientHero>

        {/* How it works */}
        <View style={styles.howItWorks} onLayout={(e) => setHowItWorksY(e.nativeEvent.layout.y)}>
          <Text style={styles.sectionTitle}>How It Works</Text>
          <Text style={styles.sectionText}>Three simple steps to discover the perfect gift</Text>
          <View style={{ gap: 40, marginTop: 40 }}>
            {steps.map((step) => (
              <View key={step.title} style={styles.step}>
                <View style={[styles.stepIcon, { backgroundColor: step.bg }]}>
                  <step.icon size={32} color={step.color} />
                </View>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepText}>{step.text}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Call to action */}
        <View style={styles.cta}>
          <Text style={styles.sectionTitle}>Ready to Find the Perfect Gift?</Text>
          <Text style={styles.sectionText}>
            Join thousands of users who have discovered amazing gifts with our AI assistant
          </Text>
          <Button
            size="lg"
            label="Get Started Now"
            iconRight={ArrowRight}
            style={{ marginTop: 16 }}
            onPress={() => router.push('/register')}
            testID="button-get-started-cta"
          />
        </View>

        {/* Footer */}
        <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.footerLinks}>
            {[
              ['Terms of Service', '/terms'],
              ['Privacy Policy', '/privacy'],
              ['Refund Policy', '/refund'],
            ].map(([label, path]) => (
              <Text
                key={path}
                style={styles.footerLink}
                onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}${path}`)}>
                {label}
              </Text>
            ))}
          </View>
          <Text style={styles.footerText}>&copy; {new Date().getFullYear()} GiftMaster. All rights reserved.</Text>
          <Text style={styles.footerText}>
            Made with <Text style={{ fontSize: 14, color: '#EF4444' }}>♥</Text> for the people who care
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View>
      <Text style={{ color: '#fff', fontSize: 28, fontWeight: '700' }}>{value}</Text>
      <Text style={{ color: 'rgba(255,255,255,0.8)' }}>{label}</Text>
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    topBar: { backgroundColor: c.card, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    topBarRow: {
      height: 60,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    hero: { paddingVertical: 56, paddingHorizontal: 20, gap: 24 },
    heroTitle: { color: '#fff', fontSize: 44, fontWeight: '700', lineHeight: 52 },
    heroText: { color: 'rgba(255,255,255,0.9)', fontSize: 19, lineHeight: 29 },
    ghostHeroButton: {
      backgroundColor: 'rgba(255,255,255,0.1)',
      borderWidth: 2,
      borderColor: 'rgba(255,255,255,0.3)',
    },
    stats: { flexDirection: 'row', gap: 32, paddingTop: 24 },
    howItWorks: { backgroundColor: c.card, paddingVertical: 64, paddingHorizontal: 20 },
    sectionTitle: { fontSize: 34, fontWeight: '700', textAlign: 'center' },
    sectionText: { fontSize: 19, color: c.mutedForeground, textAlign: 'center', marginTop: 12, lineHeight: 28 },
    step: { alignItems: 'center', gap: 14, paddingHorizontal: 12 },
    stepIcon: { width: 64, height: 64, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
    stepTitle: { fontSize: 24, fontWeight: '700' },
    stepText: { color: c.mutedForeground, textAlign: 'center', lineHeight: 24 },
    cta: { backgroundColor: `${c.muted}4D`, paddingVertical: 64, paddingHorizontal: 20, alignItems: 'center' },
    footer: { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 32, paddingHorizontal: 20, gap: 12, alignItems: 'center' },
    footerLinks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 24, rowGap: 8 },
    footerLink: { fontSize: 14, color: c.mutedForeground },
    footerText: { fontSize: 14, color: c.mutedForeground, textAlign: 'center' },
  });
