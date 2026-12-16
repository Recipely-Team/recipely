import { RoundIconButton } from '@presentation/base/widgets/buttons/round-icon-button';
import { TitleBar } from '@presentation/base/widgets/navigation/title-bar';
import { controlSizes } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';

export interface ShoppingListBarProps {
  onBack: () => void;
  /** Shares the list as a checklist; null hides the button (nothing on the list). */
  onShare: (() => void) | null;
}

/** The screen's top bar, with Share at the trailing end: the same round button the recipe page uses. */
export const ShoppingListBar = ({ onBack, onShare }: ShoppingListBarProps): React.JSX.Element => {
  const t = useTranslations();
  return (
    <TitleBar
      title={t.shopping.title}
      onBack={onBack}
      trailing={
        onShare === null ? null : (
          <RoundIconButton icon="share-outline" accessibilityLabel={t.shopping.share} onPress={onShare} size={controlSizes.touchTarget} />
        )
      }
    />
  );
};
