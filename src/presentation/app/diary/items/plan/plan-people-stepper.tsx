import { StyleSheet, View } from 'react-native';
import { ValueConstants } from '@core/constants';
import { MealPlanLimits } from '@domain/meal-plan/meal-plan-limits';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontSizes, fontWeights, iconSizes, radii, spacing } from '@presentation/base/theme';
import { RoundIconButton } from '@presentation/base/widgets/buttons/round-icon-button';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTranslations } from '@presentation/i18n';

export interface PlanPeopleStepperProps {
  people: number;
  onChange: (people: number) => void;
}

/** "People eating": the amounts to buy are the planned servings times this. */
export const PlanPeopleStepper = ({ people, onChange }: PlanPeopleStepperProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}>
      <SizedText size={fontSizes.body} weight={fontWeights.semibold} style={styles.label}>
        {t.household.shopFor}
      </SizedText>
      <View style={styles.stepper}>
        <RoundIconButton
          icon="remove"
          accessibilityLabel={t.household.fewer}
          onPress={() => onChange(people - ValueConstants.one)}
          disabled={people <= MealPlanLimits.peopleMin}
          size={controlSizes.touchTarget}
          iconSize={iconSizes.xl}
        />
        <SizedText size={fontSizes.subtitle} weight={fontWeights.bold} accessibilityLiveRegion="polite" style={styles.count}>
          {String(people)}
        </SizedText>
        <RoundIconButton
          icon="add"
          accessibilityLabel={t.household.more}
          onPress={() => onChange(people + ValueConstants.one)}
          disabled={people >= MealPlanLimits.peopleMax}
          size={controlSizes.touchTarget}
          iconSize={iconSizes.xl}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs2,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
  },
  label: { flexShrink: ValueConstants.one },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  count: { minWidth: iconSizes.brandInline, textAlign: 'center' },
});
