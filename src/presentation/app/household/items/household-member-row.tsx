import { StyleSheet, View } from 'react-native';
import { CharConstants, ValueConstants } from '@core/constants';
import type { HouseholdMember } from '@domain/households/household-member';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { avatarSizes, borderWidths, controlSizes, fontSizes, fontWeights, spacing } from '@presentation/base/theme';
import { HouseholdCopyToken } from '@presentation/base/utils/household/household-copy-token';
import { RoundIconButton } from '@presentation/base/widgets/buttons/round-icon-button';
import { AvatarImage } from '@presentation/base/widgets/media/avatar-image';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTranslations } from '@presentation/i18n';

export interface HouseholdMemberRowProps {
  person: HouseholdMember;
  isViewer: boolean;
  isStarter: boolean;
  isFirst: boolean;
  /** Absent for somebody the viewer cannot remove. */
  onRemove?: (() => void) | undefined;
}

/** One person of the household. */
export const HouseholdMemberRow = ({ person, isViewer, isStarter, isFirst, onRemove }: HouseholdMemberRowProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const about = [isViewer ? t.household.you : null, isStarter ? t.household.starter : null].filter((part) => part !== null);
  return (
    <View style={[styles.row, isFirst ? null : { borderTopWidth: borderWidths.hairline, borderTopColor: colors.cardBorder }]}>
      <AvatarImage uri={person.photoUrl ?? undefined} name={person.displayName} size={avatarSizes.md} />
      <View style={styles.text}>
        <SizedText size={fontSizes.body} weight={fontWeights.semibold}>
          {person.displayName}
        </SizedText>
        {about.length === ValueConstants.zero ? null : (
          <SizedText size={fontSizes.caption} color={colors.textMuted}>
            {about.join(CharConstants.middotSpaced)}
          </SizedText>
        )}
      </View>
      {onRemove === undefined ? null : (
        <RoundIconButton icon="close" accessibilityLabel={t.household.remove.replace(HouseholdCopyToken.name, () => person.displayName)} onPress={onRemove} size={controlSizes.touchTarget} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: controlSizes.touchTarget, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  text: { flex: ValueConstants.one, minWidth: ValueConstants.zero },
});
