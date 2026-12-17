import { StyleSheet, View } from 'react-native';
import { SuffixField } from '@presentation/base/widgets/diary/suffix-field';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { diarySizes, fontSizes, fontWeights, spacing } from '@presentation/base/theme';
import { CharConstants, ValueConstants } from '@core/constants';

/** One box of a measurement; height in feet has two. */
interface NumberBox {
  unit: string;
  value: string;
  onChange: (value: string) => void;
}

export interface BodyNumberFieldProps {
  label: string;
  boxes: readonly NumberBox[];
  /** Why the number cannot be used; null while it is fine or not tried yet. */
  error: string | null;
}

/** A labelled measurement with its unit inside the box, and what is wrong with it underneath. */
export const BodyNumberField = ({ label, boxes, error }: BodyNumberFieldProps): React.JSX.Element => {
  const colors = useTheme().colors;
  return (
    <View style={styles.field}>
      <SizedText size={fontSizes.caption} weight={fontWeights.semibold} muted>
        {label}
      </SizedText>
      <View style={styles.boxes}>
        {boxes.map(({ unit, value, onChange }) => (
          <SuffixField
            key={unit}
            value={value}
            onChangeText={onChange}
            accessibilityLabel={[label, unit].join(CharConstants.commaSpace)}
            suffix={unit}
            numeric
            style={styles.box}
          />
        ))}
      </View>
      {error === null ? null : (
        <SizedText size={fontSizes.small} color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </SizedText>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  field: { flexGrow: ValueConstants.one, flexBasis: diarySizes.bodyFieldMinWidth, gap: spacing.xs2 },
  boxes: { flexDirection: 'row', gap: spacing.sm },
  box: { flex: ValueConstants.one },
});
