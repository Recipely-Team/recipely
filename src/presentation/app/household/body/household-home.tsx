import { ValueConstants } from '@core/constants';
import type { HouseholdEntity } from '@domain/households/household-entity';
import type { HouseholdMember } from '@domain/households/household-member';
import { HouseholdInviteCard } from '@presentation/app/household/body/household-invite-card';
import { HouseholdCard } from '@presentation/app/household/items/household-card';
import { HouseholdMemberRow } from '@presentation/app/household/items/household-member-row';
import { HouseholdPrivateLine } from '@presentation/app/household/items/household-private-line';
import { HouseholdTextButton } from '@presentation/app/household/items/household-text-button';
import { fontSizes, fontWeights } from '@presentation/base/theme';
import { HouseholdCopyToken } from '@presentation/base/utils/household/household-copy-token';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTranslations } from '@presentation/i18n';

export interface HouseholdHomeProps {
  household: HouseholdEntity;
  viewerId: string | null;
  isPending: boolean;
  onShare: (code: string) => void;
  onRenew: () => void;
  onRemove: (person: HouseholdMember) => void;
  onLeave: () => void;
}

/** The household the viewer is in: who shares, the invite, and the way out. */
export const HouseholdHome = ({ household, viewerId, isPending, onShare, onRenew, onRemove, onLeave }: HouseholdHomeProps): React.JSX.Element => {
  const t = useTranslations();
  const canRemove = viewerId !== null && household.isStarter(viewerId);
  return (
    <>
      <SizedText size={fontSizes.body} weight={fontWeights.bold} accessibilityRole="header">
        {t.household.people.replace(HouseholdCopyToken.count, String(household.members.length))}
      </SizedText>
      <HouseholdCard isFlush>
        {household.members.map((person, index) => {
          const isViewer = person.userId === viewerId;
          return (
            <HouseholdMemberRow
              key={person.userId}
              person={person}
              isViewer={isViewer}
              isStarter={household.isStarter(person.userId)}
              isFirst={index === ValueConstants.zero}
              onRemove={canRemove && !isViewer ? () => onRemove(person) : undefined}
            />
          );
        })}
      </HouseholdCard>
      <SizedText size={fontSizes.body} weight={fontWeights.bold} accessibilityRole="header">
        {t.household.invite}
      </SizedText>
      <HouseholdInviteCard household={household} isPending={isPending} onShare={onShare} onRenew={onRenew} />
      <HouseholdPrivateLine />
      <HouseholdTextButton label={t.household.leave} onPress={onLeave} isDanger />
    </>
  );
};
