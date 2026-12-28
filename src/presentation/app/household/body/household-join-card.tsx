import { ValueConstants, CharConstants } from '@core/constants';
import type { HouseholdMember } from '@domain/households/household-member';
import { HouseholdCard } from '@presentation/app/household/items/household-card';
import { HouseholdPrivateLine } from '@presentation/app/household/items/household-private-line';
import { HouseholdTextButton } from '@presentation/app/household/items/household-text-button';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { fontSizes, fontWeights } from '@presentation/base/theme';
import { HouseholdCopyToken } from '@presentation/base/utils/household/household-copy-token';
import { nameList } from '@presentation/base/utils/household/name-list';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { AvatarStack } from '@presentation/base/widgets/household/avatar-stack';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTranslations } from '@presentation/i18n';

export interface HouseholdJoinCardProps {
  /** Who is in it, the starter first. */
  people: readonly HouseholdMember[];
  isPending: boolean;
  onJoin: () => void;
  onDismiss: () => void;
}

/** An opened invite: whose household it is and what joining shares. Nothing is shared before "Join". */
export const HouseholdJoinCard = ({ people, isPending, onJoin, onDismiss }: HouseholdJoinCardProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const names = people.map((person) => person.displayName);
  return (
    <HouseholdCard>
      <AvatarStack people={people} ringColor={colors.cardBackground} />
      <SizedText size={fontSizes.subheading} weight={fontWeights.bold} accessibilityRole="header">
        {t.household.joinQ.replace(HouseholdCopyToken.name, () => names[ValueConstants.zero] ?? CharConstants.empty)}
      </SizedText>
      {names.length > ValueConstants.one ? (
        <SizedText size={fontSizes.caption} color={colors.textMuted}>
          {nameList(t, names)}
        </SizedText>
      ) : null}
      <SizedText size={fontSizes.body}>{t.household.joinBody}</SizedText>
      <HouseholdPrivateLine />
      <PrimaryButton label={t.household.join} onPress={onJoin} loading={isPending} />
      <HouseholdTextButton label={t.household.notNow} onPress={onDismiss} isDisabled={isPending} />
    </HouseholdCard>
  );
};
