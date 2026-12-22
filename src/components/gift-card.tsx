import { useMutation, useQuery } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { Check, ExternalLink, FileBadge, Gift, Heart, Link, Share2, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { Card, Pill } from '@/components/ui';
import { isUnauthorized, queryClient } from '@/lib/api';
import {
  amazonImageQuery,
  generateSimilarGifts,
  giftSearchQuery,
  saveGift,
  savedGiftsQuery,
  unsaveGift,
} from '@/lib/data';
import { getShoppingInfo } from '@/lib/shopping';
import { toast } from '@/lib/toast';
import type { GiftSuggestion, SavedGiftWithSuggestion } from '@/lib/types';
import { radius, type ThemeColors } from '@/theme/colors';
import { useTheme, useThemedStyles } from '@/theme/theme-provider';

const SAVED_KEY = savedGiftsQuery.queryKey;

// Save / unsave a gift. The saved-gifts list is updated immediately (optimistically) so the
// heart responds instantly, then re-fetched from the server to stay accurate.
export function useSaveGift({ silent }: { silent?: boolean } = {}) {
  return useMutation({
    mutationFn: async ({ suggestion, save }: { suggestion: GiftSuggestion; save: boolean }) => {
      if (save) await saveGift(suggestion.id);
      else await unsaveGift(suggestion.id);
    },
    onMutate: async ({ suggestion, save }) => {
      await queryClient.cancelQueries({ queryKey: SAVED_KEY });
      const previous = queryClient.getQueryData<SavedGiftWithSuggestion[]>(SAVED_KEY);
      queryClient.setQueryData<SavedGiftWithSuggestion[]>(SAVED_KEY, (old = []) =>
        save
          ? [
              { id: `optimistic-${suggestion.id}`, userId: '', suggestionId: suggestion.id, createdAt: null, suggestion },
              ...old,
            ]
          : old.filter((s) => s.suggestionId !== suggestion.id),
      );
      return { previous };
    },
    onError: (error, _vars, context) => {
      queryClient.setQueryData(SAVED_KEY, context?.previous);
      if (!isUnauthorized(error)) {
        toast({ title: 'Error', description: 'Failed to save gift. Please try again.', variant: 'destructive' });
      }
    },
    onSuccess: (_data, { save }) => {
      if (silent) return;
      toast({
        title: save ? 'Gift Saved!' : 'Gift Removed',
        description: save ? 'Added to your saved gifts collection.' : 'Removed from your saved gifts.',
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: SAVED_KEY }),
  });
}

export function GiftCard({
  suggestion,
  isSaved,
  searchId,
}: {
  suggestion: GiftSuggestion;
  isSaved: boolean;
  /** When set, shows "More Like This", "Copy Link" and "Share" (as on the results page). */
  searchId?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [imgError, setImgError] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const saveMutation = useSaveGift();
  const shopping = getShoppingInfo(suggestion);

  const similarMutation = useMutation({
    mutationFn: () => generateSimilarGifts(suggestion.id, searchId!),
    onSuccess: () => {
      toast({
        title: 'More Ideas Generated!',
        description: '5 similar gift suggestions have been added to your results.',
      });
      queryClient.invalidateQueries({ queryKey: giftSearchQuery(searchId!).queryKey });
    },
    onError: (error) => {
      if (isUnauthorized(error)) return;
      toast({
        title: 'Error',
        description: error.message || 'Failed to generate similar gifts. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Product photo scraped from Amazon by the server. Used for every store (Etsy, Uncommon Goods too)
  // as a stand-in picture, since only Amazon has an image lookup for now.
  const { data: amazonImage, isLoading: imageLoading } = useQuery({
    ...amazonImageQuery(shopping.query),
    enabled: !suggestion.imageUrl,
  });
  const imageUrl = suggestion.imageUrl || amazonImage?.imageUrl;

  const openShoppingLink = () => WebBrowser.openBrowserAsync(shopping.url);

  const handleCopyLink = async () => {
    await Clipboard.setStringAsync(shopping.url);
    setLinkCopied(true);
    toast({ title: 'Link Copied!', description: 'Gift link has been copied to clipboard.' });
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleShare = () => {
    Share.share({ message: `Check out this gift idea: ${suggestion.title} ${shopping.url}` });
  };

  return (
    <Card style={styles.card} testID={`gift-${suggestion.id}`}>
      <View style={styles.topRow}>
        <View style={styles.iconBox}>
          <FileBadge size={24} color={colors.primary} />
        </View>
        <Pressable
          onPress={() => saveMutation.mutate({ suggestion, save: !isSaved })}
          disabled={saveMutation.isPending}
          hitSlop={8}
          style={styles.heartButton}
          accessibilityRole="button"
          accessibilityLabel={isSaved ? 'Remove from saved gifts' : 'Save gift'}
          testID={`button-save-gift-${suggestion.id}`}>
          <Heart
            size={22}
            color={isSaved ? colors.primary : colors.mutedForeground}
            fill={isSaved ? colors.primary : 'transparent'}
          />
        </Pressable>
      </View>

      <Pressable
        style={styles.imageBox}
        onPress={openShoppingLink}
        accessibilityRole="link"
        accessibilityLabel={`${shopping.label}: ${suggestion.title}`}
        testID={`image-shopping-link-${suggestion.id}`}>
        {imageUrl && !imgError ? (
          <Image
            source={{ uri: imageUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            transition={200}
            onError={() => setImgError(true)}
            accessibilityLabel={suggestion.title}
          />
        ) : imageLoading ? null : (
          <Gift size={64} color={colors.mutedForeground} style={{ opacity: 0.3 }} />
        )}
      </Pressable>

      <View style={{ gap: 8 }}>
        <Text
          style={styles.title}
          onPress={openShoppingLink}
          accessibilityRole="link"
          testID={`title-shopping-link-${suggestion.id}`}>
          {suggestion.title}
        </Text>
        <Text style={[styles.description, { color: colors.mutedForeground }]}>{suggestion.description}</Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.pillsRow}>
          <Pill label={suggestion.budgetRange} backgroundColor="rgba(245,158,11,0.1)" color={colors.accent} bold />
          {suggestion.category ? (
            <Pill label={suggestion.category} color={colors.mutedForeground} />
          ) : null}
        </View>
        <Button
          variant="ghost"
          size="sm"
          label={shopping.label}
          iconRight={ExternalLink}
          color={colors.primary}
          style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
          onPress={openShoppingLink}
          testID={`button-shopping-link-${shopping.source}-${suggestion.id}`}
        />

        {searchId ? (
          <View style={{ gap: 8 }}>
            <Button
              variant="outline"
              size="sm"
              icon={Sparkles}
              label={similarMutation.isPending ? 'Generating...' : 'More Like This'}
              color={colors.secondary}
              style={{ borderColor: 'rgba(124,59,237,0.3)' }}
              onPress={() => similarMutation.mutate()}
              disabled={similarMutation.isPending}
              testID={`button-more-like-this-${suggestion.id}`}
            />
            <View style={styles.shareRow}>
              <Button
                variant="outline"
                size="sm"
                icon={linkCopied ? Check : Link}
                label={linkCopied ? 'Copied!' : 'Copy Link'}
                style={{ flex: 1 }}
                onPress={handleCopyLink}
                testID={`button-copy-link-${suggestion.id}`}
              />
              <Button
                variant="outline"
                size="sm"
                icon={Share2}
                label="Share"
                style={{ flex: 1 }}
                onPress={handleShare}
                testID={`button-share-${suggestion.id}`}
              />
            </View>
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: { padding: 24, gap: 16, borderRadius: radius.xl, overflow: 'hidden' },
    topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    iconBox: {
      width: 48,
      height: 48,
      borderRadius: radius.lg,
      backgroundColor: 'rgba(251,106,125,0.1)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    heartButton: { padding: 8 },
    imageBox: {
      height: 192,
      borderRadius: radius.lg,
      backgroundColor: c.muted,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { fontSize: 20, fontWeight: '700' },
    description: { fontSize: 16, lineHeight: 26 },
    footer: { gap: 12, paddingTop: 16, borderTopWidth: 1, borderTopColor: c.border },
    pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    shareRow: { flexDirection: 'row', gap: 8 },
  });
