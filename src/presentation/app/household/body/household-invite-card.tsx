import { StyleSheet } from 'react-native';
import { formatInviteCode } from '@domain/households/format-invite-code';
import type { HouseholdEntity } from '@domain/households/household-entity';
import { HouseholdCard } from '@presentation/app/household/items/household-card';
import { HouseholdTextButton } from '@presentation/app/household/items/household-text-button';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { fontSizes, fontWeights, letterSpacings } from '@presentation/base/theme';
import { HouseholdCopyToken } from '@presentation/base/utils/household/household-copy-token';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useLocale, useTranslations } from '@presentation/i18n';

export interface HouseholdInviteCardProps {
  household: HouseholdEntity;
  isPending: boolean;
  onShare: (code: string) => void;
  onRenew: () => void;
}

/** The code others join with, or that there is no room left. */
export const HouseholdInviteCard = ({ household, isPending, onShare, onRenew }: HouseholdInviteCardProps): React.JSX.Element => {
  const t = useTranslations();
  const locale = useLocale();
  const colors = useTheme().colors;
  const { invite } = household;
  if (household.isFull()) {
    return (
      <HouseholdCard>
        <SizedText size={fontSizes.body}>{t.household.full.replace(HouseholdCopyToken.count, String(household.maxMembers))}</SizedText>
      </HouseholdCard>
    );
  }
  if (invite === null) {
    return (
      <HouseholdCard>
        <PrimaryButton label={t.household.renew} onPress={onRenew} loading={isPending} />
      </HouseholdCard>
    );
  }
  const until = invite.expiresAt.toLocaleDateString(locale, { day: 'numeric', month: 'long' });
  return (
    <HouseholdCard>
      <SizedText size={fontSizes.title} weight={fontWeights.heavy} selectable style={styles.code}>
        {formatInviteCode(invite.code)}
      </SizedText>
      <SizedText size={fontSizes.caption} color={colors.textMuted} style={styles.centred}>
        {t.household.until.replace(HouseholdCopyToken.date, until)}
      </SizedText>
      <PrimaryButton label={t.household.share} onPress={() => onShare(invite.code)} />
      <HouseholdTextButton label={t.household.renew} onPress={onRenew} isDisabled={isPending} />
    </HouseholdCard>
  );
};

const styles = StyleSheet.create({
  code: { textAlign: 'center', letterSpacing: letterSpacings.code, fontVariant: ['tabular-nums'] },
  centred: { textAlign: 'center' },
});
