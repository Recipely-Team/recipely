import { RecipelyLogo } from '@presentation/base/widgets/brand/recipely-logo';
import { TabAppBar } from '@presentation/base/widgets/navigation/tab-app-bar';
import { ShoppingCartButton } from '@presentation/base/widgets/navigation/shopping-cart-button';
import { NotificationsBellButton } from '@presentation/base/widgets/navigation/notifications-bell-button';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { iconSizes } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';

/** The static Recipes bar on an expanded native viewport, where the collapsing band is not used (design spec → Tab app bar). */
export const RecipesAppHeader = (): React.JSX.Element | null => {
  const t = useTranslations();
  const { hasTopNavigation } = useLayout();
  if (hasTopNavigation) return null;
  return (
    <TabAppBar
      title={t.recipes.title}
      leading={<RecipelyLogo size={iconSizes.brandInline} />}
      actions={
        <>
          <ShoppingCartButton />
          <NotificationsBellButton />
        </>
      }
    />
  );
};
