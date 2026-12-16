import type { TranslationsType } from '@presentation/i18n';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, radii, fontSizes, fontWeights, lineHeights, lineHeightFor, iconSizes, avatarSizes, borderWidths, opacities, colorAlphas } from '@presentation/base/theme';
import { useLocale, useTranslations } from '@presentation/i18n';
import type { NotifItem } from '@presentation/app/notifications/model/notif-item';
import { NotifKind } from '@presentation/app/notifications/model/notif-kind';
import { useKindMeta } from '@presentation/app/notifications/hooks/use-kind-meta';
import { CharConstants, ValueConstants } from '@core/constants';
import { ProvenanceSeal } from '@presentation/base/widgets/badges/provenance-seal';
import { SealSurface } from '@presentation/base/widgets/badges/seal-surface';
import { importSourceLine } from '@presentation/app/notifications/model/import-source-line';
import { CreatorHandleRules } from '@domain/creators/creator-handle-rules';
import { creatorPlatformName } from '@presentation/base/widgets/creators/creator-platform-name';
import { AvatarImage } from '@presentation/base/widgets/media/avatar-image';

const actionText = (t: TranslationsType, n: NotifItem): string => {
  const labels = t.notifications;
  switch (n.kind) {
    case NotifKind.Comment: return `${labels.commented} ${n.recipeName ?? CharConstants.empty}`;
    case NotifKind.CookedPhoto: return `${labels.cooked} ${n.recipeName ?? CharConstants.empty}`;
    case NotifKind.Like: return `${labels.liked} ${n.recipeName ?? CharConstants.empty}`;
    case NotifKind.Favorite: return `${labels.saved} ${n.recipeName ?? CharConstants.empty}`;
    case NotifKind.AiDone: return labels.aiDoneLabel;
    case NotifKind.ImportDone: return labels.importDoneLabel;
    case NotifKind.ImportFailed: return labels.importFailedLabel;
    case NotifKind.ModerationApproved: return `${labels.modOk} ${n.recipeName ?? CharConstants.empty}`;
    case NotifKind.ModerationPending: return `${labels.modPending} ${n.recipeName ?? CharConstants.empty}`;
    case NotifKind.Follow: return labels.followed;
    case NotifKind.CreatorApproved: return creatorLine(t, labels.creatorApproved, n);
    case NotifKind.CreatorRejected: return creatorLine(t, labels.creatorRejected, n);
    case NotifKind.CreatorRecipe: return labels.newRecipeFrom.replace(CREATOR_SLOT, n.actor);
    // Never empty: unknown kinds fall back to the generic label.
    case NotifKind.Generic: return n.recipeName ?? labels.genericLabel;
  }
};

/** "verified your Instagram account" — the platform named; the handle goes on the line under it. */
/** The `{creator}` slot in `newRecipeFrom`; each language puts the name where it reads naturally. */
const CREATOR_SLOT = '{creator}';

/** `template` cut so `slot` stands alone: "New recipe from {creator}" → ["New recipe from ", "{creator}", ""]. */
const splitAround = (template: string, slot: string): string[] => template.split(slot).flatMap((part, i) => (i === ValueConstants.zero ? [part] : [slot, part]));

/** What a screen reader says for the row; a new recipe reads "New recipe from Refika: Menemen". */
const LABEL_JOIN = CharConstants.colonSpace;
const rowLabel = (t: TranslationsType, item: NotifItem, sourceLine: string | undefined): string =>
  item.kind === NotifKind.CreatorRecipe
    ? [actionText(t, item), item.recipeName].filter(Boolean).join(LABEL_JOIN)
    : [item.actor, actionText(t, item), sourceLine].filter(Boolean).join(CharConstants.space);

const creatorLine = (t: TranslationsType, template: string, n: NotifItem): string =>
  // A platform this build cannot name: the row still says something, never blank.
  n.creator === undefined ? t.notifications.genericLabel : template.replace('{platform}', creatorPlatformName(t, n.creator.platform));

export interface NotifRowProps {
  item: NotifItem;
  onTap: (item: NotifItem) => void;
  /** Wide web: each row is its own outlined card, unread ones outlined in the primary colour (the prototype's Activity page). */
  isCard?: boolean;
}

const PRESSED_OPACITY = opacities.pressedLight;

/**
 * One notification row. Tapping marks the notification read and, when it has a
 * target, navigates to it. A read row whose `item.target` is null (e.g. a
 * follow — there is no public user-profile route) has nothing left to do: it
 * renders disabled, with no press feedback, and announces as text rather than
 * a button so assistive tech never offers an action that does nothing.
 * Memoised: the screen passes one stable `onTap` to every row.
 */
const NotifRowComponent = ({ item, onTap, isCard = false }: NotifRowProps): React.JSX.Element => {
  const t = useTranslations();
  // Memoised: subscribe to the language so a switch still re-renders the row's copy.
  useLocale();
  const colors = useTheme().colors;
  const meta = useKindMeta(item.kind);
  const isTappable = item.target !== null || !item.read;
  const sourceLine =
    item.source !== undefined
      ? importSourceLine(t, item.source)
      : item.creator !== undefined && item.creator.handle !== null
        ? `${CreatorHandleRules.Prefix}${item.creator.handle}`
        : undefined;

  return (
    <Pressable
      onPress={isTappable ? () => onTap(item) : undefined}
      disabled={!isTappable}
      style={({ pressed }) => [
        styles.row,
        isCard
          ? [styles.card, { borderColor: item.read ? colors.cardBorder : colors.primary }]
          : { borderLeftWidth: item.read ? ValueConstants.zero : borderWidths.thick, borderLeftColor: colors.primary },
        {
          backgroundColor: item.read ? colors.cardBackground : colors.chipBackground,
          opacity: pressed && isTappable ? PRESSED_OPACITY : opacities.full,
        },
      ]}
      accessibilityRole={isTappable ? 'button' : 'text'}
      accessibilityLabel={rowLabel(t, item, sourceLine)}
      // Target-less unread rows only mark read; say so.
      accessibilityHint={
        item.target === null && !item.read ? t.notifications.markOneHint : undefined
      }
    >
      {item.kind === NotifKind.CreatorRecipe ? (
        <View style={styles.seal}>
          <AvatarImage uri={item.actorPhotoUrl} name={item.actor} size={avatarSizes.md} />
        </View>
      ) : item.source !== undefined ? (
        <View style={styles.seal}>
          <ProvenanceSeal marks={[item.source.platform]} surface={SealSurface.Page} size={avatarSizes.md} decorative />
        </View>
      ) : (
        <View style={[styles.iconCircle, { backgroundColor: meta.color + colorAlphas.wash }]}>
          <Ionicons name={meta.icon} size={iconSizes.xl} color={meta.color} />
        </View>
      )}
      <View style={styles.rowBody}>
        {item.kind === NotifKind.CreatorRecipe ? (
          <>
            <ThemedText variant="body" muted style={styles.actionLine} numberOfLines={ValueConstants.two}>
              {splitAround(t.notifications.newRecipeFrom, CREATOR_SLOT).map((part, i) =>
                part === CREATOR_SLOT ? (
                  <ThemedText key={i} variant="body" style={{ fontWeight: fontWeights.bold }}>{item.actor}</ThemedText>
                ) : (
                  part
                ),
              )}
            </ThemedText>
            {item.recipeName !== undefined ? (
              <ThemedText variant="body" style={styles.recipeTitle} numberOfLines={ValueConstants.two}>
                {item.recipeName}
              </ThemedText>
            ) : null}
          </>
        ) : (
          <ThemedText variant="body" style={styles.actionLine} numberOfLines={ValueConstants.two}>
            <ThemedText variant="body" style={{ fontWeight: fontWeights.bold }}>{item.actor}</ThemedText>
            {CharConstants.space}{actionText(t, item)}
          </ThemedText>
        )}
        {sourceLine !== undefined ? (
          <ThemedText variant="caption" muted numberOfLines={ValueConstants.two} style={styles.bodyText}>
            {sourceLine}
          </ThemedText>
        ) : null}
        {item.body !== undefined ? (
          <ThemedText variant="caption" muted numberOfLines={ValueConstants.two} style={styles.bodyText}>
            {item.body}
          </ThemedText>
        ) : null}
        <ThemedText variant="caption" muted style={styles.timestamp}>
          {item.daysAgo === ValueConstants.zero
            ? t.notifications.today
            : t.notifications.daysShort.replace('{n}', String(item.daysAgo))}
        </ThemedText>
      </View>
      {!item.read && (
        <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  card: {
    marginHorizontal: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
  },
  iconCircle: {
    width: avatarSizes.md,
    height: avatarSizes.md,
    borderRadius: avatarSizes.md / ValueConstants.two,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: ValueConstants.zero,
  },
  seal: { flexShrink: ValueConstants.zero },
  rowBody: { flex: ValueConstants.one, gap: spacing.xxs },
  actionLine: { fontSize: fontSizes.body, lineHeight: lineHeightFor(fontSizes.body, lineHeights.snug) },
  recipeTitle: { fontSize: fontSizes.body, fontWeight: fontWeights.semibold, lineHeight: lineHeightFor(fontSizes.body, lineHeights.snug) },
  bodyText: { lineHeight: lineHeightFor(fontSizes.caption) },
  timestamp: { fontSize: fontSizes.small },
  unreadDot: {
    width: spacing.sm,
    height: spacing.sm,
    borderRadius: radii.xs,
    marginTop: spacing.sm,
    flexShrink: ValueConstants.zero,
  },
});

export const NotifRow = memo(NotifRowComponent);
