import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { AvatarImage } from '@presentation/base/widgets/media/avatar-image';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, radii, fontWeights, iconSizes, avatarSizes, borderWidths, opacities, targetSizes } from '@presentation/base/theme';
import { formatTimeAgo } from '@presentation/base/utils/format-time-ago';
import { withName } from '@presentation/base/utils/with-name';
import { useTranslations } from '@presentation/i18n';
import type { CommentNodeType } from '@presentation/app/recipes/[recipeId]/model/comments/comment-node';
import { ValueConstants } from '@core/constants';
import { AnimationConstants } from '@presentation/base/constants';

export interface CommentCardProps {
  body: string;
  authorDisplayName: string;
  authorPhotoUrl: string | null;
  createdAt: Date;
  isOwn: boolean;
  likeCount: number;
  likedByMe: boolean;
  canLike: boolean;
  onToggleLike: () => void;
  onDelete?: () => void;
  /** Opens "report or block" on someone else's comment. */
  onReport?: () => void;
  /** When true the card flashes a primary tint once, then settles back. */
  highlighted?: boolean;
  /** Registers the card's root node so a deep link can scroll to it. */
  nodeRef?: ((node: CommentNodeType | null) => void) | undefined;
}

const AVATAR_SIZE = avatarSizes.sm;

const FLASH_IN_MS = 220;
const FLASH_HOLD_MS = 700;
const FLASH_OUT_MS = 900;

/** Displays a single recipe comment: author avatar, name, relative time, body, and one action: the writer deletes it, anyone else reports it. */
export const CommentCard = ({
  body,
  authorDisplayName,
  authorPhotoUrl,
  createdAt,
  isOwn,
  likeCount,
  likedByMe,
  canLike,
  onToggleLike,
  onDelete,
  onReport,
  highlighted = false,
  nodeRef,
}: CommentCardProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const flash = useSharedValue(ValueConstants.zero);

  useEffect(() => {
    if (!highlighted) return;
    flash.set(withSequence(
      withTiming(ValueConstants.one, { duration: FLASH_IN_MS }),
      withDelay(FLASH_HOLD_MS, withTiming(ValueConstants.zero, { duration: FLASH_OUT_MS })),
    ));
  }, [highlighted, flash]);

  const flashStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      flash.get(),
      AnimationConstants.progressRange,
      [colors.cardBackground, colors.primaryLight],
    ),
    borderColor: interpolateColor(
      flash.get(),
      AnimationConstants.progressRange,
      [colors.cardBorder, colors.primary],
    ),
  }));

  return (
    <Animated.View {...(nodeRef === undefined ? {} : { ref: nodeRef })} style={[styles.card, flashStyle]}>
      <View style={styles.headerRow}>
        <AvatarImage
          uri={authorPhotoUrl ?? undefined}
          name={authorDisplayName}
          size={AVATAR_SIZE}
        />
        <View style={styles.headerText}>
          <ThemedText variant="body" style={styles.author} numberOfLines={ValueConstants.one}>
            {authorDisplayName}
          </ThemedText>
          <ThemedText variant="caption" muted>
            {formatTimeAgo(t, createdAt)}
          </ThemedText>
        </View>
        {isOwn ? (
          <Pressable
            onPress={onDelete}
            accessibilityRole="button"
            accessibilityLabel={t.comments.delete}
            hitSlop={spacing.sm}
            style={styles.actionBtn}
          >
            <Ionicons name="trash-outline" size={iconSizes.md} color={colors.danger} />
          </Pressable>
        ) : (
          <Pressable
            onPress={onReport}
            accessibilityRole="button"
            accessibilityLabel={withName(t.blocks.commentOptions, authorDisplayName)}
            hitSlop={spacing.sm}
            style={styles.actionBtn}
          >
            <Ionicons name="ellipsis-horizontal" size={iconSizes.lg} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      <ThemedText variant="body" style={styles.bodyText}>
        {body}
      </ThemedText>
      <View style={styles.footerRow}>
        <Pressable
          onPress={onToggleLike}
          disabled={!canLike}
          accessibilityRole="button"
          accessibilityLabel={likedByMe ? t.comments.unlike : t.comments.like}
          hitSlop={spacing.sm}
          style={[styles.likeBtn, { opacity: canLike ? opacities.full : opacities.disabled }]}
        >
          <Ionicons
            name={likedByMe ? 'heart' : 'heart-outline'}
            size={iconSizes.md}
            color={likedByMe ? colors.likeActive : colors.textMuted}
          />
          <ThemedText variant="caption" muted>
            {likeCount}
          </ThemedText>
        </Pressable>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerText: {
    flex: ValueConstants.one,
  },
  author: {
    fontWeight: fontWeights.semibold,
  },
  bodyText: {
    marginStart: AVATAR_SIZE + spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginStart: AVATAR_SIZE + spacing.sm,
  },
  likeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: targetSizes.min,
  },
  actionBtn: {
    minWidth: targetSizes.min,
    minHeight: targetSizes.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
