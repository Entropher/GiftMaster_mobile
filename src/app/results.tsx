import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Bookmark, RotateCcw, SlidersHorizontal } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { GiftCard } from '@/components/gift-card';
import { Text } from '@/components/text';
import { Pill, Skeleton } from '@/components/ui';
import { apiRequest, queryClient } from '@/lib/api';
import { useSavedGifts } from '@/lib/hooks';
import { toast } from '@/lib/toast';
import type { GiftSearch, GiftSuggestion } from '@/lib/types';
import { useTheme } from '@/theme/theme-provider';

export default function ResultsScreen() {
  const { colors } = useTheme();
  const { searchId } = useLocalSearchParams<{ searchId: string }>();
  const [savingAll, setSavingAll] = useState(false);

  const { data, isLoading, error } = useQuery<{ search: GiftSearch; suggestions: GiftSuggestion[] }>({
    queryKey: ['/api/gift-searches', searchId],
    enabled: !!searchId,
  });
  const saved = useSavedGifts();
  const savedIds = new Set(saved.data?.map((s) => s.suggestionId));

  if (isLoading) {
    return (
      <View style={{ padding: 16, gap: 24 }}>
        <Skeleton style={{ height: 64 }} />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} style={{ height: 256 }} />
        ))}
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={styles.center}>
        <Text style={{ fontSize: 24, fontWeight: '700', color: colors.destructive }}>Search Not Found</Text>
        <Text style={{ color: colors.mutedForeground, textAlign: 'center' }}>
          The gift search you&apos;re looking for doesn&apos;t exist or has been deleted.
        </Text>
        <Button label="Start New Search" onPress={() => router.replace('/questionnaire')} testID="button-start-new-search" />
      </View>
    );
  }

  const { search, suggestions } = data;

  // Saves every suggestion that isn't saved yet.
  const saveAll = async () => {
    const unsaved = suggestions.filter((s) => !savedIds.has(s.id));
    setSavingAll(true);
    try {
      await Promise.all(unsaved.map((s) => apiRequest('POST', '/api/saved-gifts', { suggestionId: s.id })));
      toast({ title: 'All Gifts Saved!', description: 'Added all suggestions to your saved gifts collection.' });
    } catch {
      toast({ title: 'Error', description: 'Some gifts could not be saved. Please try again.', variant: 'destructive' });
    } finally {
      setSavingAll(false);
      queryClient.invalidateQueries({ queryKey: ['/api/saved-gifts'] });
    }
  };

  return (
    <FlatList
      data={suggestions}
      keyExtractor={(s) => s.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 24 }}
      renderItem={({ item }) => <GiftCard suggestion={item} isSaved={savedIds.has(item.id)} searchId={searchId} />}
      ListHeaderComponent={
        <View style={{ gap: 16 }}>
          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 32, fontWeight: '700' }} testID="text-results-title">
              Perfect Gift Ideas
            </Text>
            <Text style={{ color: colors.mutedForeground, lineHeight: 22 }}>
              Based on your search for a <Text style={styles.bold}>{search.recipientAge}</Text> year old{' '}
              <Text style={styles.bold}>{search.relationship}</Text> who loves{' '}
              <Text style={styles.bold}>{search.interests.slice(0, 50)}...</Text>
            </Text>
            <View style={styles.pills}>
              <Pill label={`Budget: ${search.budget}`} />
              <Pill label={search.occasion} />
            </View>
          </View>
          <View style={styles.headerButtons}>
            <Button
              variant="outline"
              icon={SlidersHorizontal}
              label="New Search"
              style={{ flex: 1 }}
              onPress={() => router.push('/questionnaire')}
              testID="button-refine-search"
            />
            <Button
              variant="secondary"
              icon={Bookmark}
              label="Save All"
              style={{ flex: 1 }}
              loading={savingAll}
              onPress={saveAll}
              testID="button-save-all"
            />
          </View>
        </View>
      }
      ListEmptyComponent={
        <Text style={{ color: colors.mutedForeground, textAlign: 'center', fontSize: 18, paddingVertical: 48 }}>
          No gift suggestions found. Please try a new search.
        </Text>
      }
      ListFooterComponent={
        <View style={{ alignItems: 'center', gap: 16, marginTop: 24 }}>
          <Button
            variant="outline"
            size="lg"
            icon={RotateCcw}
            label="Generate More Ideas"
            onPress={() => router.push('/questionnaire')}
            testID="button-generate-more"
          />
          <Text style={{ fontSize: 14, color: colors.mutedForeground, textAlign: 'center' }}>
            Not satisfied? Try refining your search or get more suggestions
          </Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  bold: { fontWeight: '600' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  headerButtons: { flexDirection: 'row', gap: 12 },
});
