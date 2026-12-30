import type { TranslationsType } from '@presentation/i18n';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, radii, fontSizes, fontWeights, lineHeights, lineHeightFor, borderWidths, opacities } from '@presentation/base/theme';
import { useLocale, useTranslations } from '@presentation/i18n';
import type { NotifItem } from '@presentation/base/widgets/notifications/model/notif-item';
import { NotifKind } from '@presentation/base/widgets/notifications/model/notif-kind';
import { NotifLeading } from '@presentation/base/widgets/notifications/notif-leading';
import { notifActionText } from '@presentation/base/widgets/notifications/model/notif-action-text';
import { notifSourceLine } from '@presentation/base/widgets/notifications/model/notif-source-line';
import { CREATOR_SLOT } from '@presentation/base/widgets/notifications/model/creator-slot';
import { CharConstants, ValueConstants } from '@core/constants';

/** `template` cut so `slot` stands alone: "New recipe from {creator}" → ["New recipe from ", "{creator}", ""]. */
const splitAround = (template: string, slot: string): string[] => template.split(slot).flatMap((part, i) => (i === ValueConstants.zero ? [part] : [slot, part]));

/** What a screen reader says for the row; a new recipe reads "New recipe from Refika: Menemen". */
const LABEL_JOIN = CharConstants.colonSpace;
const rowLabel = (t: TranslationsType, item: NotifItem, sourceLine: string | undefined): string =>
  item.kind === NotifKind.CreatorRecipe
    ? [notifActionText(t, item), item.recipeName].filter(Boolean).join(LABEL_JOIN)
    : [item.actor, notifActionText(t, item), sourceLine].filter(Boolean).join(CharConstants.space);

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
  const isTappable = item.target !== null || !item.read;
  const sourceLine = notifSourceLine(t, item);

  return (
    <Pressable
      onPress={isTappable ? () => onTap(item) : undefined}
      disabled={!isTappable}
      style={({ pressed }) => [
        styles.row,
        isCard
          ? [styles.card, { borderColor: item.read ? colors.cardBorder : colors.primary }]
          : { borderStartWidth: item.read ? ValueConstants.zero : borderWidths.thick, borderStartColor: colors.primary },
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
      <NotifLeading item={item} />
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
            {CharConstants.space}{notifActionText(t, item)}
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
