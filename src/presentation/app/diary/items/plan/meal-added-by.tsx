import type { MealPlanEntryEntity } from '@domain/meal-plan/meal-plan-entry-entity';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';
import { useHousehold } from '@presentation/base/hooks/household/use-household';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { fontSizes } from '@presentation/base/theme';
import { HouseholdCopyToken } from '@presentation/base/utils/household/household-copy-token';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTranslations } from '@presentation/i18n';

export interface MealAddedByProps {
  entry: MealPlanEntryEntity;
}

/** Who planned a meal of the shared plan, when that was somebody else. */
export const MealAddedBy = ({ entry }: MealAddedByProps): React.JSX.Element | null => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const viewerId = useSignedInUserId();
  const name = useHousehold()?.addedBy(entry.addedBy, viewerId) ?? null;
  if (name === null) return null;
  return (
    <SizedText size={fontSizes.caption} color={colors.textMuted}>
      {t.household.addedBy.replace(HouseholdCopyToken.name, () => name)}
    </SizedText>
  );
};
