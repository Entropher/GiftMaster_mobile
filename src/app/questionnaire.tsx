import Slider from '@react-native-community/slider';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ArrowRight, Plus, Sparkles } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ChoiceGrid, HobbyChips } from '@/components/choice-grid';
import { KeyboardScrollView } from '@/components/keyboard-scroll-view';
import { GeneratingView, NoCreditsDialog } from '@/components/search-status';
import { Text } from '@/components/text';
import { Card, FieldError, FieldLabel, Input, Select } from '@/components/ui';
import { queryClient } from '@/lib/api';
import { giftSearchQuery } from '@/lib/data';
import {
  buildSearchPayload,
  EMPTY_QUESTIONNAIRE,
  useCreateGiftSearch,
  useSearchDraft,
  type QuestionnaireData,
} from '@/lib/search-draft';
import { palette, radius, type ThemeColors } from '@/theme/colors';
import { useTheme, useThemedStyles } from '@/theme/theme-provider';

const STEPS = [
  { id: 'basic', title: 'Basic Info', fields: ['recipientAge'] },
  { id: 'interests', title: 'Interests', fields: ['interests', 'relationship'] },
  { id: 'details', title: 'Details', fields: ['occasion', 'budget'] },
  { id: 'notes', title: 'Final Notes', fields: [] },
] as const;

type RequiredField = 'recipientAge' | 'interests' | 'relationship' | 'occasion' | 'budget';

const REQUIRED_MESSAGES: Record<RequiredField, string> = {
  recipientAge: 'Age is required',
  interests: 'Interests are required',
  relationship: 'Relationship is required',
  occasion: 'Occasion is required',
  budget: 'Budget is required',
};

// Emoji per age range for each gender; "neutral" covers Non-binary, Prefer not to say and no selection.
const AGES = [
  { value: '0-5', male: '👶', female: '👶', neutral: '👶' },
  { value: '6-17', male: '👦', female: '👧', neutral: '🧒' },
  { value: '18-25', male: '👱‍♂️', female: '👱‍♀️', neutral: '👱' },
  { value: '26-35', male: '👨', female: '👩', neutral: '🧑' },
  { value: '36-50', male: '🧔‍♂️', female: '👩‍🦱', neutral: '🧑‍🦱' },
  { value: '51-65', male: '👨‍🦳', female: '👩‍🦳', neutral: '🧑‍🦳' },
  { value: '65+', male: '👴', female: '👵', neutral: '🧓' },
];

function ageOptions(gender: string) {
  const key = gender === 'Male' ? 'male' : gender === 'Female' ? 'female' : 'neutral';
  return AGES.map((a) => ({ value: a.value, label: a.value, emoji: a[key] }));
}

const GENDERS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];

const HOBBIES = [
  'Art', 'Cooking', 'Gaming', 'Travel', 'Music', 'Dancing', 'Sports', 'Reading', 'Photography',
  'Tech', 'Fitness', 'Gardening', 'Fashion', 'Movies', 'Hiking', 'Yoga', 'DIY',
];

const RELATIONSHIPS = ['Friend', 'Partner', 'Parent', 'Sibling', 'Colleague', 'Other'];

const COLORS = [
  { name: 'Red', color: '#EF4444' },
  { name: 'Orange', color: '#F97316' },
  { name: 'Yellow', color: '#FACC15' },
  { name: 'Green', color: '#22C55E' },
  { name: 'Teal', color: '#14B8A6' },
  { name: 'Blue', color: '#3B82F6' },
  { name: 'Purple', color: '#A855F7' },
  { name: 'Pink', color: '#F472B6' },
  { name: 'Black', color: '#000000' },
  { name: 'White', color: '#FFFFFF' },
];

const OCCASIONS = ['Birthday', 'Anniversary', 'Holiday', 'Graduation', 'Other'];

const NO_LIMIT = 505;

function parseBudget(budget: string | undefined): [number, number] | null {
  const match = budget?.match(/\$(\d+)\s*-\s*(?:\$(\d+)|No limit)/);
  if (!match) return null;
  return [parseInt(match[1], 10), match[2] ? parseInt(match[2], 10) : NO_LIMIT];
}

function budgetLabel(min: number, max: number) {
  return `$${min} - ${max >= NO_LIMIT ? 'No limit' : `$${max}`}`;
}

// Splits a saved interests string ("Art, Music, rock climbing") into chip picks + free text.
function splitInterests(interests: string): { hobbies: string[]; custom: string } {
  const parts = interests ? interests.split(', ') : [];
  return {
    hobbies: parts.filter((p) => HOBBIES.includes(p)),
    custom: parts.filter((p) => !HOBBIES.includes(p) && p.trim() !== '').join(', '),
  };
}

function joinInterests(hobbies: string[], custom: string) {
  return [...hobbies, custom.trim()].filter(Boolean).join(', ');
}

export default function QuestionnaireScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { template } = useLocalSearchParams<{ template?: string }>();
  const draft = useSearchDraft();

  // Restore answers when coming back to an unfinished search (web: sessionStorage restore).
  const restored = !template ? draft.questionnaire : null;
  const [form, setForm] = useState<QuestionnaireData>(() => restored ?? EMPTY_QUESTIONNAIRE);
  const [step, setStep] = useState(() => (restored ? STEPS.length - 1 : 0));
  const [budget, setBudget] = useState<[number, number]>(() => parseBudget(restored?.budget) ?? [25, 125]);
  const [interestParts, setInterestParts] = useState(() => splitInterests(restored?.interests ?? ''));
  const [errors, setErrors] = useState<Partial<Record<RequiredField, string>>>({});
  const [showNoCredits, setShowNoCredits] = useState(false);
  const [openedAt] = useState(() =>
    new Date().toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  );

  const submit = useCreateGiftSearch({ onNoCredits: () => setShowNoCredits(true) });
  const { setQuestionnaire, setMoreDetails } = draft;

  useEffect(() => {
    if (!template) {
      // A fresh search with no saved answers must not pick up stale "More Details".
      if (!restored) setMoreDetails(null);
      return;
    }

    // "Use Again": pre-fill from a previous search, starting a fresh draft.
    setQuestionnaire(null);
    setMoreDetails(null);
    queryClient
      .fetchQuery(giftSearchQuery(template))
      .then(({ search: s }) => {
        const isOther = !['Birthday', 'Anniversary', 'Holiday', 'Graduation'].includes(s.occasion);
        setForm({
          title: s.title || '',
          recipientAge: s.recipientAge || '',
          recipientGender: s.recipientGender || '',
          favoriteColor: s.favoriteColor || '',
          interests: s.interests || '',
          relationship: s.relationship || '',
          occasion: isOther ? 'Other' : s.occasion,
          occasionOther: isOther ? s.occasion : '',
          budget: s.budget || '$25 - $125',
          additionalNotes: s.additionalNotes || '',
        });
        setInterestParts(splitInterests(s.interests || ''));
        setBudget(parseBudget(s.budget) ?? [25, 125]);
        setStep(STEPS.length - 1);
      })
      .catch(() => {});
    // Runs once when the screen opens (restored is captured from the first render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template]);

  const update = <K extends keyof QuestionnaireData>(field: K, value: QuestionnaireData[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field in REQUIRED_MESSAGES) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const setInterests = (hobbies: string[], custom: string) => {
    setInterestParts({ hobbies, custom });
    update('interests', joinInterests(hobbies, custom));
  };

  const validateStep = (values: QuestionnaireData) => {
    const next: Partial<Record<RequiredField, string>> = {};
    for (const field of STEPS[step].fields) {
      if (!values[field].trim()) next[field] = REQUIRED_MESSAGES[field];
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  // If the user left the title empty, name the search after the time it was started (as on the web).
  const withDefaultTitle = (values: QuestionnaireData) =>
    values.title.trim() ? values : { ...values, title: openedAt };

  const nextStep = () => {
    const values = step === 0 ? withDefaultTitle(form) : form;
    if (values !== form) setForm(values);
    if (!validateStep(values)) return;
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      submit.mutate(buildSearchPayload(values, draft.moreDetails));
    }
  };

  const goToMoreDetails = () => {
    const values = withDefaultTitle(form);
    if (!validateStep(values)) return;
    setForm(values);
    setQuestionnaire(values);
    router.push('/more-details');
  };

  if (submit.isPending) {
    return <GeneratingView description="Our AI is analyzing the recipient's profile to generate personalized suggestions" />;
  }

  const progress = ((step + 1) / STEPS.length) * 100;
  const selectedColors = form.favoriteColor ? form.favoriteColor.split(', ').filter((c) => c.trim() !== '') : [];
  const occasionDisplay = form.occasion === 'Other' ? form.occasionOther || 'Other' : form.occasion;

  return (
    <View style={{ flex: 1, backgroundColor: colors.muted }}>
      <KeyboardScrollView contentContainerStyle={styles.content}>
        {/* Progress */}
        <View style={{ gap: 16 }}>
          <View style={styles.progressHeader}>
            <Text style={styles.heading} testID="text-questionnaire-title">
              Tell Us About the Recipient
            </Text>
            <Text style={{ color: colors.mutedForeground }} testID="text-step-indicator">
              Step {step + 1} of {STEPS.length}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
        </View>

        <Card style={styles.formCard}>
          {step === 0 ? (
            <View style={styles.stepBody}>
              <View>
                <FieldLabel large>What should we call this search?</FieldLabel>
                <Input
                  value={form.title}
                  onChangeText={(t) => update('title', t)}
                  placeholder="e.g., Birthday gift for friend, Anniversary gift for partner"
                  testID="input-title"
                />
              </View>
              <View>
                <FieldLabel large>How old is the recipient?</FieldLabel>
                <ChoiceGrid
                  options={ageOptions(form.recipientGender)}
                  isSelected={(v) => form.recipientAge === v}
                  onPress={(v) => update('recipientAge', v)}
                  testIdPrefix="button-age"
                />
                <FieldError message={errors.recipientAge} />
              </View>
              <View>
                <FieldLabel large>Gender (Optional)</FieldLabel>
                <ChoiceGrid
                  options={GENDERS.map((g) => ({ value: g, label: g }))}
                  isSelected={(v) => form.recipientGender === v}
                  onPress={(v) => update('recipientGender', form.recipientGender === v ? '' : v)}
                  testIdPrefix="button-gender"
                />
              </View>
            </View>
          ) : null}

          {step === 1 ? (
            <View style={styles.stepBody}>
              <View style={{ gap: 12 }}>
                <FieldLabel large>What are their interests or hobbies?</FieldLabel>
                <HobbyChips
                  options={HOBBIES}
                  selected={interestParts.hobbies}
                  onToggle={(hobby) => {
                    const { hobbies, custom } = interestParts;
                    const next = hobbies.includes(hobby) ? hobbies.filter((h) => h !== hobby) : [...hobbies, hobby];
                    setInterests(next, custom);
                  }}
                />
                <Input
                  multiline
                  value={interestParts.custom}
                  onChangeText={(t) => setInterests(interestParts.hobbies, t)}
                  placeholder="Add any other interests not listed above..."
                  testID="textarea-interests"
                />
                <Text style={{ fontSize: 14, color: colors.mutedForeground }}>
                  Pick from the options above and/or type additional interests below.
                </Text>
                <FieldError message={errors.interests} />
              </View>

              <View>
                <FieldLabel large>What&apos;s your relationship to them?</FieldLabel>
                <ChoiceGrid
                  options={RELATIONSHIPS.map((r) => ({ value: r, label: r }))}
                  isSelected={(v) => form.relationship === v}
                  onPress={(v) => update('relationship', v)}
                  testIdPrefix="button-relationship"
                />
                <FieldError message={errors.relationship} />
              </View>

              <View>
                <FieldLabel large>Favorite Colors (Optional)</FieldLabel>
                <View style={styles.colorGrid}>
                  {COLORS.map((c) => {
                    const active = selectedColors.includes(c.name);
                    return (
                      <Pressable
                        key={c.name}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        testID={`button-color-${c.name.toLowerCase()}`}
                        onPress={() => {
                          const next = active ? selectedColors.filter((x) => x !== c.name) : [...selectedColors, c.name];
                          update('favoriteColor', next.join(', '));
                        }}
                        style={[styles.colorItem, active && { backgroundColor: colors.background, transform: [{ scale: 1.08 }] }]}>
                        <View
                          style={[
                            styles.swatch,
                            { backgroundColor: c.color },
                            c.name === 'White' && { borderWidth: 2, borderColor: palette.gray400 },
                            active && { borderWidth: 3, borderColor: c.name === 'White' ? palette.gray400 : colors.foreground },
                          ]}
                        />
                        <Text style={{ fontSize: 12, fontWeight: '500' }}>{c.name}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          ) : null}

          {step === 2 ? (
            <View style={styles.stepBody}>
              <View>
                <FieldLabel large>What&apos;s the occasion?</FieldLabel>
                <Select
                  value={form.occasion}
                  options={OCCASIONS.map((o) => ({ value: o, label: o }))}
                  onChange={(v) => update('occasion', v)}
                  testID="select-occasion"
                />
                <FieldError message={errors.occasion} />
              </View>

              {form.occasion === 'Other' ? (
                <View>
                  <FieldLabel large>Please specify the occasion</FieldLabel>
                  <Input
                    value={form.occasionOther}
                    onChangeText={(t) => update('occasionOther', t)}
                    placeholder="e.g., Housewarming, Baby Shower, Retirement..."
                    testID="input-occasion-other"
                  />
                </View>
              ) : null}

              <View>
                <View style={styles.budgetHeader}>
                  <FieldLabel large>Budget Range</FieldLabel>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: colors.primary }} testID="text-budget-display">
                    {budgetLabel(budget[0], budget[1])}
                  </Text>
                </View>
                <View style={{ gap: 8, marginTop: 8 }}>
                  <Text style={{ fontSize: 14, color: colors.mutedForeground }}>Min</Text>
                  <Slider
                    minimumValue={0}
                    maximumValue={500}
                    step={5}
                    value={budget[0]}
                    minimumTrackTintColor={colors.primary}
                    maximumTrackTintColor={colors.border}
                    thumbTintColor={colors.primary}
                    onValueChange={(val) => {
                      const newMin = Math.min(val, (budget[1] >= NO_LIMIT ? 500 : budget[1]) - 5);
                      setBudget([newMin, budget[1]]);
                      update('budget', budgetLabel(newMin, budget[1]));
                    }}
                    testID="slider-budget-min"
                  />
                  <Text style={{ fontSize: 14, color: colors.mutedForeground, marginTop: 12 }}>Max</Text>
                  <Slider
                    minimumValue={0}
                    maximumValue={NO_LIMIT}
                    step={5}
                    value={budget[1]}
                    minimumTrackTintColor={colors.primary}
                    maximumTrackTintColor={colors.border}
                    thumbTintColor={colors.primary}
                    onValueChange={(val) => {
                      const newMax = Math.max(val, budget[0] + 5);
                      setBudget([budget[0], newMax]);
                      update('budget', budgetLabel(budget[0], newMax));
                    }}
                    testID="slider-budget-max"
                  />
                </View>
                <FieldError message={errors.budget} />
              </View>
            </View>
          ) : null}

          {step === 3 ? (
            <View style={styles.stepBody}>
              <View>
                <FieldLabel large>Anything else we should know?</FieldLabel>
                <Input
                  multiline
                  value={form.additionalNotes}
                  onChangeText={(t) => update('additionalNotes', t)}
                  placeholder="Any specific preferences, allergies, dislikes, or special considerations..."
                  style={{ minHeight: 112 }}
                  testID="textarea-additional-notes"
                />
              </View>
              <View style={styles.summary}>
                <Text style={{ fontWeight: '600', marginBottom: 4 }}>Summary:</Text>
                <SummaryLine label="Search" value={form.title} />
                <SummaryLine label="Recipient" value={`Age ${form.recipientAge}, ${form.relationship}`} />
                <SummaryLine label="Interests" value={`${form.interests.slice(0, 50)}...`} />
                <SummaryLine label="Budget" value={`${form.budget} for ${occasionDisplay}`} />
              </View>
            </View>
          ) : null}

          {/* Navigation */}
          <View style={styles.nav}>
            <Button
              variant="outline"
              icon={ArrowLeft}
              label="Previous"
              disabled={step === 0}
              onPress={() => setStep(Math.max(0, step - 1))}
              testID="button-previous"
            />
            {step === STEPS.length - 1 ? (
              <Button
                variant="outline"
                icon={Plus}
                label="Add More Details"
                onPress={goToMoreDetails}
                testID="button-add-more-details"
              />
            ) : null}
            {step === STEPS.length - 1 ? (
              <Button icon={Sparkles} label="Get Gift Ideas" onPress={nextStep} testID="button-next-or-submit" />
            ) : (
              <Button iconRight={ArrowRight} label="Next" onPress={nextStep} testID="button-next-or-submit" />
            )}
          </View>
        </Card>
      </KeyboardScrollView>

      <NoCreditsDialog visible={showNoCredits} onClose={() => setShowNoCredits(false)} />
    </View>
  );
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <Text style={{ fontSize: 14, color: colors.mutedForeground, lineHeight: 22 }}>
      <Text style={{ fontSize: 14, fontWeight: '700', color: colors.mutedForeground }}>{label}:</Text> {value}
    </Text>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    content: { padding: 16, paddingBottom: 48, gap: 24 },
    progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    heading: { fontSize: 22, fontWeight: '700', flexShrink: 1 },
    progressTrack: { height: 8, backgroundColor: c.border, borderRadius: 4, overflow: 'hidden' },
    progressFill: { height: '100%', backgroundColor: c.primary },
    formCard: {
      padding: 20,
      gap: 24,
      borderRadius: radius['2xl'],
      shadowOpacity: 0.1,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
      elevation: 4,
    },
    stepBody: { gap: 24 },
    colorGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 },
    colorItem: { width: '20%', alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: radius.lg },
    swatch: { width: 32, height: 32, borderRadius: 16 },
    budgetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    summary: { backgroundColor: c.muted, borderRadius: radius.lg, padding: 16 },
    nav: { gap: 12, paddingTop: 24, borderTopWidth: 1, borderTopColor: c.border },
  });
