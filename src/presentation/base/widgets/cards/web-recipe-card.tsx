import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { isWeb } from '@infrastructure/constants/platform';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { RecipeImage } from '@presentation/base/widgets/media/recipe-image';
import { difficultyLabel } from '@presentation/base/taxonomy/difficulty-label';
import { useTaxonomyLabel } from '@presentation/base/taxonomy/use-taxonomy-label';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { shadows } from '@presentation/base/theme/tokens/effects/shadows';
import {
  spacing,
  radii,
  fontSizes,
  fontWeights,
  lineHeights,
  lineHeightFor,
  iconSizes,
  controlSizes,
  durations,
  aspectRatios,
} from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { ValueConstants } from '@core/constants';
import { CARD_HOVER_LIFT } from '@presentation/base/widgets/cards/card-hover-lift';
import { formatRating } from '@presentation/base/utils/format-rating';
import { ProvenanceSeal } from '@presentation/base/widgets/badges/provenance-seal';
import { provenanceSealMetrics } from '@presentation/base/widgets/badges/provenance-seal-metrics';
import { SealSurface } from '@presentation/base/widgets/badges/seal-surface';
import { RecipeStatusBadge } from '@presentation/base/widgets/badges/recipe-status-badge';
import { PhotoCountChip } from '@presentation/base/widgets/badges/photo-count-chip';

export interface WebRecipeCardProps {
  recipe: RecipeSummaryEntity;
  /** True when the recipe is in the signed-in user's saved set. */
  saved: boolean;
  onOpen: (id: string) => void;
  /** Toggles the saved state; the bookmark button never opens the card. */
  onToggleSave: (id: string) => void;
  /**
   * The live like state, when a caller is tracking it.
   *
   * Defaulted from the entity so existing callers are unchanged, but a caller
   * that subscribes should pass these: the payload's copy is whatever the list
   * fetch happened to say, and it never moves again. The web grid rendered that
   * frozen heart, so a like — by voice or otherwise — could not show.
   */
  likedByMe?: boolean;
  likeCount?: number;
  /** The My Recipes "Created" tab: the recipe's status badge on the photo's bottom-left. */
  ownedByMe?: boolean;
  /** How many photos the recipe has; defaults to the list row's count. A chip on the cover's bottom-right shows it from two up. */
  photoCount?: number;
}

/**
 * Faithful web recipe card from the Claude Design prototype: 4:3 cover image
 * with a translucent cuisine tag (top-left) and a circular save bookmark
 * (top-right), a 2-line title, a time + difficulty meta row, and a footer
 * (top border) showing star/rating left and heart/likes right. Web-only:
 * lifts slightly on hover. No author row (that would be an N+1 fetch).
 */
export const WebRecipeCard = ({
  recipe, saved, onOpen, onToggleSave, ownedByMe = false, photoCount: photoCountProp,
  likedByMe: isLikedByMeProp, likeCount: likeCountProp,
}: WebRecipeCardProps): React.JSX.Element => {
  // Defaulted here, not in the parameter list: a default that reads another prop stops the compiler.
  const photoCount = photoCountProp ?? recipe.photoCount;
  const isLikedByMe = isLikedByMeProp ?? recipe.likedByMe;
  const likeCount = likeCountProp ?? recipe.likeCount;
  const t = useTranslations();
  const colors = useTheme().colors;
  const { cuisineLabel } = useTaxonomyLabel();
  const scale = useSharedValue(ValueConstants.one);
  const totalMin = recipe.totalTimeMinutes;

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const hoverProps =
    isWeb()
      ? {
          onMouseEnter: () => {
            scale.set(withTiming(CARD_HOVER_LIFT, { duration: durations.hover }));
          },
          onMouseLeave: () => {
            scale.set(withTiming(ValueConstants.one, { duration: durations.hover }));
          },
        }
      : {};

  return (
    <Animated.View style={animatedStyle}>
      <View
        {...hoverProps}
        style={[styles.card, shadows.md, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}
      >
        {/* Open pressable wraps everything EXCEPT the save bookmark, so the
            save button is a DOM sibling — never a nested <button> on web. */}
        <Pressable
          onPress={() => onOpen(recipe.id)}
          accessibilityRole="button"
          accessibilityLabel={recipe.name}
        >
          <View style={styles.imageWrap}>
            <RecipeImage
              uri={recipe.image}
              focus={recipe.imageFocus}
              hasLoadingShimmer
              style={styles.image}
              accessibilityLabel={recipe.name}
              placeholderLabel={t.recipes.noPhoto}
            />
            {/* Top-left here: the save bookmark holds the top-right, so the
                seal shares the cuisine tag's corner instead. */}
            <View style={styles.topLeft}>
              <ProvenanceSeal
                marks={recipe.provenanceMarks()}
                surface={SealSurface.Photo}
                size={provenanceSealMetrics.webCardSize}
              />
              <View style={[styles.cuisineTag, { backgroundColor: colors.overlay }]}>
                <ThemedText variant="caption" style={[styles.cuisineText, { color: colors.onOverlay }]}>
                  {cuisineLabel(recipe.cuisine).name}
                </ThemedText>
              </View>
            </View>
            {ownedByMe ? <RecipeStatusBadge status={recipe.ownerStatus} /> : null}
            <View style={styles.photoCount} pointerEvents="none">
              <PhotoCountChip count={photoCount} />
            </View>
          </View>

          <View style={styles.body}>
            <ThemedText variant="subtitle" numberOfLines={ValueConstants.two} style={styles.title}>
              {recipe.name}
            </ThemedText>
            <View style={styles.metaRow}>
              {totalMin === null ? null : (
                <>
                  <Ionicons name="time-outline" size={iconSizes.md} color={colors.textMuted} />
                  <ThemedText variant="caption" muted>
                    {t.recipes.heroTotalMin.replace('{n}', String(totalMin))}
                  </ThemedText>
                </>
              )}
              <Ionicons name="speedometer-outline" size={iconSizes.md} color={colors.textMuted} />
              <ThemedText variant="caption" muted>
                {difficultyLabel(t, recipe.difficulty)}
              </ThemedText>
            </View>

            <View style={[styles.footer, { borderTopColor: colors.cardBorder }]}>
              <View style={styles.footerItem}>
                <MaterialCommunityIcons name="star" size={iconSizes.md} color={colors.starFilled} />
                <ThemedText variant="caption" style={{ color: colors.text }}>
                  {formatRating(recipe.rating)}
                </ThemedText>
              </View>
              <View style={styles.footerItem}>
                <MaterialCommunityIcons
                  name={isLikedByMe ? 'heart' : 'heart-outline'}
                  size={iconSizes.md}
                  color={isLikedByMe ? colors.likeActive : colors.textMuted}
                />
                <ThemedText variant="caption" muted>
                  {likeCount}
                </ThemedText>
              </View>
            </View>
          </View>
        </Pressable>

        {/* Sibling of the open pressable; absolutely positioned over the
            image's top-right corner (image is flush to the card top/right). */}
        <Pressable
          onPress={() => onToggleSave(recipe.id)}
          accessibilityRole="button"
          accessibilityLabel={saved ? t.recipes.saved : t.recipes.save}
          hitSlop={spacing.sm}
          style={[styles.saveBtn, { backgroundColor: colors.overlay }]}
        >
          <Ionicons
            name={saved ? 'bookmark' : 'bookmark-outline'}
            size={iconSizes.md}
            color={colors.onOverlay}
          />
        </Pressable>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    position: 'relative',
    borderRadius: radii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  imageWrap: {
    aspectRatio: aspectRatios.cardCoverTall,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  topLeft: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs2,
  },
  photoCount: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
  },
  cuisineTag: {
    borderRadius: radii.round,
    paddingHorizontal: spacing.sm2,
    paddingVertical: spacing.xs,
  },
  cuisineText: {
    fontWeight: fontWeights.semibold,
  },
  saveBtn: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: controlSizes.iconBtnSm,
    height: controlSizes.iconBtnSm,
    borderRadius: radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  title: {
    minHeight: lineHeightFor(fontSizes.subtitle, lineHeights.snug) * ValueConstants.two,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
