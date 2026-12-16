import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ValueConstants } from '@core/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { RoundIconButton } from '@presentation/base/widgets/buttons/round-icon-button';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { borderWidths, controlSizes, fontSizes, fontWeights, spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';

export interface TitleBarProps {
  title: string;
  onBack: () => void;
  /** An action at the trailing end. */
  trailing?: ReactNode;
}

/**
 * The top bar of an account page: back and the title. In the web shell the
 * site header is already above it, so the bar drops the safe-area inset and
 * its hairline.
 */
export const TitleBar = ({ title, onBack, trailing }: TitleBarProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const insets = useSafeAreaInsets();
  const { hasTopNavigation } = useLayout();
  return (
    <View
      style={[
        styles.bar,
        { paddingTop: hasTopNavigation ? spacing.lg : insets.top + spacing.xs, borderBottomColor: hasTopNavigation ? colors.background : colors.border },
      ]}
    >
      <RoundIconButton icon="chevron-back" accessibilityLabel={t.common.back} onPress={onBack} size={controlSizes.touchTarget} />
      <SizedText
        accessibilityRole="header"
        size={hasTopNavigation ? fontSizes.title : fontSizes.heading}
        weight={fontWeights.heavy}
        numberOfLines={ValueConstants.one}
        style={styles.title}
      >
        {title}
      </SizedText>
      {trailing}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: borderWidths.hairline,
  },
  title: { flex: ValueConstants.one, minWidth: ValueConstants.zero },
});
