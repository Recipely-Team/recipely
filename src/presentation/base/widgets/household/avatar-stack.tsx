import { StyleSheet, View } from 'react-native';
import { ValueConstants } from '@core/constants';
import type { HouseholdMember } from '@domain/households/household-member';
import { avatarSizes, borderWidths, spacing } from '@presentation/base/theme';
import { AvatarImage } from '@presentation/base/widgets/media/avatar-image';

/** Past this many, the names beside it say the rest. */
const MAX_FACES = 3;

export interface AvatarStackProps {
  people: readonly HouseholdMember[];
  /** The colour behind the stack: it is the gap between two faces. */
  ringColor: string;
}

/** The first faces of a household, overlapping. The names are always written beside it, so it is not read out. */
export const AvatarStack = ({ people, ringColor }: AvatarStackProps): React.JSX.Element => (
  <View style={styles.row} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {people.slice(ValueConstants.zero, MAX_FACES).map((person, index) => (
      <View key={`${person.userId}${person.displayName}${String(index)}`} style={[styles.face, { borderColor: ringColor }, index > ValueConstants.zero ? styles.overlap : null]}>
        <AvatarImage uri={person.photoUrl ?? undefined} name={person.displayName} size={avatarSizes.stacked} />
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  face: { borderWidth: borderWidths.medium, borderRadius: avatarSizes.stacked },
  overlap: { marginStart: -spacing.sm },
});
