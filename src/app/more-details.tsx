import { Redirect, router } from 'expo-router';
import { ArrowLeft, Sparkles } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ChoiceGrid } from '@/components/choice-grid';
import { GeneratingView, NoCreditsDialog } from '@/components/search-status';
import { Text } from '@/components/text';
import { Card, FieldLabel, Input } from '@/components/ui';
import {
  buildSearchPayload,
  EMPTY_MORE_DETAILS,
  useCreateGiftSearch,
  useSearchDraft,
  type MoreDetailsData,
} from '@/lib/search-draft';
import { toast } from '@/lib/toast';
import { radius } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';

const LIVING_SITUATIONS = ['Lives alone', 'Lives with a partner', 'Lives with family', 'Has young kids at home', 'Recently moved'];
const LIFE_MILESTONES = ['New job', 'New baby', 'Retirement', 'Graduation', 'Recovery or tough time', 'None in particular'];
const AESTHETICS = ['Minimalist', 'Cozy and warm', 'Techy and modern', 'Outdoorsy', 'Vintage or nostalgic', 'Artsy and creative'];
const GIFT_TYPES = ['Physical object', 'Solo experience or activity', 'Shared experience or activity', 'Digital or subscription', 'Either works'];
const FUNNY_OPTIONS = ['Yes', 'No', 'Preferred'];
const OCCASION_TONES = ['Celebratory', 'Romantic', 'Playful', 'Comforting', 'Appreciative'];

export default function MoreDetailsScreen() {
  const { colors } = useTheme();
  const draft = useSearchDraft();
  // Snapshot of the basic answers taken when the screen opens (the draft is cleared after submitting).
  const [basic] = useState(() => draft.questionnaire);
  const [form, setForm] = useState<MoreDetailsData>(() => draft.moreDetails ?? EMPTY_MORE_DETAILS);
  const [showNoCredits, setShowNoCredits] = useState(false);
  const submit = useCreateGiftSearch({ onNoCredits: () => setShowNoCredits(true) });

  // This page needs the basic questionnaire answers first (as on the website).
  useEffect(() => {
    if (!basic) {
      toast({
        title: 'Start with the basics first',
        description: 'Please complete the main questionnaire before adding more details.',
      });
    }
  }, [basic]);

  if (!basic) return <Redirect href="/questionnaire" />;

  if (submit.isPending) {
    return <GeneratingView description="Our AI is analyzing every detail to generate personalized suggestions" />;
  }

  const update = (field: keyof MoreDetailsData, value: string) => setForm((prev) => ({ ...prev, [field]: value }));
  // Tapping the selected option again clears it.
  const toggle = (field: keyof MoreDetailsData) => (value: string) => update(field, form[field] === value ? '' : value);
  const options = (list: string[]) => list.map((v) => ({ value: v, label: v }));

  const goBack = () => {
    draft.setMoreDetails(form);
    if (router.canGoBack()) router.back();
    else router.replace('/questionnaire');
  };

  const onSubmit = () => {
    const missing = (['recipientAge', 'interests', 'relationship', 'occasion', 'budget'] as const)
      .filter((f) => !basic[f])
      .map((f) => ({ recipientAge: 'age', interests: 'interests', relationship: 'relationship', occasion: 'occasion', budget: 'budget' })[f]);
    if (missing.length > 0) {
      toast({
        title: 'Missing basic info',
        description: `Please complete the basics first: ${missing.join(', ')}.`,
        variant: 'destructive',
      });
      goBack();
      return;
    }
    submit.mutate(buildSearchPayload(basic, form));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.muted }}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <View>
          <Text style={styles.heading} testID="text-more-details-title">
            Add More Details
          </Text>
          <Text style={{ color: colors.mutedForeground, marginTop: 4 }}>
            Optional context that helps tailor the suggestions even more.
          </Text>
        </View>

        <Section title="About the recipient">
          <Question label="What's their living situation?">
            <ChoiceGrid compact options={options(LIVING_SITUATIONS)} isSelected={(v) => form.livingSituation === v} onPress={toggle('livingSituation')} testIdPrefix="button-living" />
          </Question>
          <Question label="Are they going through any life milestone right now?">
            <ChoiceGrid compact options={options(LIFE_MILESTONES)} isSelected={(v) => form.lifeMilestone === v} onPress={toggle('lifeMilestone')} testIdPrefix="button-milestone" />
          </Question>
          <Question label="What's their general aesthetic?">
            <ChoiceGrid compact options={options(AESTHETICS)} isSelected={(v) => form.aesthetic === v} onPress={toggle('aesthetic')} testIdPrefix="button-aesthetic" />
          </Question>
        </Section>

        <Section title="About the gift">
          <Question label="What type of gift do you prefer to give?">
            <ChoiceGrid compact options={options(GIFT_TYPES)} isSelected={(v) => form.giftType === v} onPress={toggle('giftType')} testIdPrefix="button-gift-type" />
          </Question>
          <Question label="Any gifts already given to them that should be avoided?">
            <Input
              multiline
              value={form.avoidGifts}
              onChangeText={(t) => update('avoidGifts', t)}
              placeholder="e.g., A scarf last year, a coffee maker, etc."
              testID="textarea-avoid-gifts"
            />
          </Question>
          <Question label="Any brands, stores, or things they dislike?">
            <Input
              multiline
              value={form.dislikes}
              onChangeText={(t) => update('dislikes', t)}
              placeholder="e.g., Avoids fast fashion, dislikes scented candles, etc."
              testID="textarea-dislikes"
            />
          </Question>
          <Question label="Is a funny or gag gift acceptable?">
            <ChoiceGrid compact columns={3} options={options(FUNNY_OPTIONS)} isSelected={(v) => form.funnyGiftAcceptable === v} onPress={toggle('funnyGiftAcceptable')} testIdPrefix="button-funny" />
          </Question>
        </Section>

        <Section title="About the occasion">
          <Question label="What tone fits this occasion?">
            <ChoiceGrid compact options={options(OCCASION_TONES)} isSelected={(v) => form.occasionTone === v} onPress={toggle('occasionTone')} testIdPrefix="button-tone" />
          </Question>
        </Section>

        <Card style={[styles.card, { padding: 16, gap: 12 }]}>
          <Button variant="outline" icon={ArrowLeft} label="Back to Basic Info" onPress={goBack} testID="button-back-to-basic" />
          <Button icon={Sparkles} label="Get Gift Ideas" onPress={onSubmit} testID="button-get-gift-ideas" />
        </Card>
      </ScrollView>

      <NoCreditsDialog visible={showNoCredits} onClose={() => setShowNoCredits(false)} />
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card style={styles.card}>
      <Text style={{ fontSize: 20, fontWeight: '700' }}>{title}</Text>
      {children}
    </Card>
  );
}

function Question({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View>
      <FieldLabel large>{label}</FieldLabel>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, gap: 24 },
  heading: { fontSize: 22, fontWeight: '700' },
  card: {
    padding: 20,
    gap: 24,
    borderRadius: radius['2xl'],
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
});
