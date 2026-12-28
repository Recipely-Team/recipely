import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CharConstants, ValueConstants } from '@core/constants';
import { DietCheckStatus } from '@domain/diet/diet-check-status';
import type { RecipeEntity } from '@domain/recipes/recipe-entity';
import { kindList } from '@presentation/base/diet/kind-list';
import { useDietProfile } from '@presentation/base/hooks/diet/use-diet-profile';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, fontWeights, iconSizes, radii, spacing } from '@presentation/base/theme';
import { InfoLine } from '@presentation/base/widgets/diet/info-line';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTranslations } from '@presentation/i18n';

export interface DietNoticeProps {
  recipe: RecipeEntity;
  /** The ingredient lines as shown, at the servings and units chosen; same order as the recipe's. */
  lines: readonly string[];
}

/** Where the list goes in `t.diet.found`. */
const KINDS_TOKEN = '{x}';

/**
 * What the viewer avoids in this recipe, above Ingredients. Nothing when they avoid nothing.
 *
 * @remarks
 * - **Never "safe", never a green tick**: the reading can miss things, and every state says so.
 */
export const DietNotice = ({ recipe, lines }: DietNoticeProps): React.JSX.Element | null => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const check = useDietProfile().check(recipe.contents);

  if (check.status === DietCheckStatus.NotAsked) return null;
  if (check.status !== DietCheckStatus.Found) return <InfoLine text={check.status === DietCheckStatus.Unread ? t.diet.unread : t.diet.nothing} />;

  return (
    <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.warning }]}>
      <View style={styles.header}>
        <Ionicons name="information-circle-outline" size={iconSizes.lg} color={colors.warning} />
        <ThemedText variant="body" accessibilityRole="header" style={styles.title}>
          {t.diet.found.replace(KINDS_TOKEN, kindList(t, check.kinds))}
        </ThemedText>
      </View>
      {check.findings.map(({ line, kinds, swaps }) => (
        <View key={line}>
          <ThemedText variant="body" style={styles.line}>
            {`${lines[line] ?? recipe.ingredients[line] ?? CharConstants.empty} (${kindList(t, kinds)})`}
          </ThemedText>
          {swaps.length > ValueConstants.zero ? (
            <ThemedText variant="body">
              {`${t.diet.swap}${CharConstants.colonSpace}${swaps.map((swap) => t.diet.swaps[swap]).join(CharConstants.commaSpace)}`}
            </ThemedText>
          ) : null}
        </View>
      ))}
      <InfoLine text={t.diet.caution} />
    </View>
  );
};

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.sm, borderRadius: radii.lg, borderWidth: borderWidths.hairline },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  title: { flex: ValueConstants.one, fontWeight: fontWeights.bold },
  line: { fontWeight: fontWeights.semibold },
});
