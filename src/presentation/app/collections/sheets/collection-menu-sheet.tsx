import { StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, fontSizes, fontWeights, iconSizes, opacities, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { BottomSheet } from '@presentation/base/widgets/sheets/bottom-sheet';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTranslations } from '@presentation/i18n';

export interface CollectionMenuSheetProps {
  visible: boolean;
  title: string;
  onRename: () => void;
  onDelete: () => void;
  onClose: () => void;
}

/** More: Rename, and Delete collection in the danger colour. */
export const CollectionMenuSheet = ({ visible, title, onRename, onDelete, onClose }: CollectionMenuSheetProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const row = (icon: 'pencil-outline' | 'trash-outline', label: string, color: string, onPress: () => void): React.JSX.Element => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, { opacity: pressed ? opacities.pressed : opacities.full }]}
    >
      <Ionicons name={icon} size={iconSizes.xl} color={color} />
      <SizedText size={fontSizes.body} weight={fontWeights.semibold} color={color}>
        {label}
      </SizedText>
    </Pressable>
  );
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose} showCloseButton>
      {row('pencil-outline', t.collections.rename, colors.text, onRename)}
      {row('trash-outline', t.collections.delete, colors.danger, onDelete)}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: controlSizes.settingsRow },
});
