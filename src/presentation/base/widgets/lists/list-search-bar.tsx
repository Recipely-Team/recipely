import { StyleSheet, View } from 'react-native';
import { layoutSizes, spacing } from '@presentation/base/theme';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { SearchBar } from '@presentation/base/widgets/inputs/search-bar';
import { useTranslations } from '@presentation/i18n';

export interface ListSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
}

/** The search field over one of the viewer's own recipe lists: full width on a phone, capped where the list is wide. */
export const ListSearchBar = ({ value, onChangeText }: ListSearchBarProps): React.JSX.Element => {
  const t = useTranslations();
  const { isExpanded } = useLayout();
  return (
    <View style={[styles.root, isExpanded && styles.wide]}>
      <SearchBar value={value} onChangeText={onChangeText} placeholder={t.myRecipes.searchPlaceholder} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  // The cap is the field's; the padding sits outside it.
  wide: { width: '100%', maxWidth: layoutSizes.maxContentLg + spacing.lg + spacing.lg },
});
