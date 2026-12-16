import { StyleSheet, View } from 'react-native';
import type { BlockedPersonEntity } from '@domain/blocks/blocked-person-entity';
import { UnblockButton } from '@presentation/base/widgets/buttons/unblock-button';
import { AvatarImage } from '@presentation/base/widgets/media/avatar-image';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { avatarSizes, borderWidths, controlSizes, fontSizes, fontWeights, spacing } from '@presentation/base/theme';
import { ValueConstants } from '@core/constants';

export interface BlockedPersonRowProps {
  person: BlockedPersonEntity;
  isPending: boolean;
  onUnblock: (userId: string, name: string) => void;
}

/** One blocked person. Their name does not open their page: they are here to be unblocked. */
export const BlockedPersonRow = ({ person, isPending, onUnblock }: BlockedPersonRowProps): React.JSX.Element => {
  const colors = useTheme().colors;
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <AvatarImage uri={person.photoUrl ?? undefined} name={person.displayName} size={avatarSizes.md} />
      <SizedText size={fontSizes.body} weight={fontWeights.semibold} style={styles.name}>
        {person.displayName}
      </SizedText>
      <UnblockButton personName={person.displayName} isPending={isPending} onPress={() => onUnblock(person.id, person.displayName)} />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: controlSizes.searchBar + spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: borderWidths.hairline,
  },
  name: { flex: ValueConstants.one, minWidth: ValueConstants.zero },
});
