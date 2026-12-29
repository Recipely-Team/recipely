/** The create / edit header: close, save (locked while saving) and the AI badge. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { StyleSheet } from 'react-native';
import { CreateRecipeHeader, type CreateRecipeHeaderProps } from '@presentation/app/create-recipe/body/create-recipe-header';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mount = (over: Partial<CreateRecipeHeaderProps> = {}) => {
  const onClose = jest.fn();
  const onSave = jest.fn();
  const rendered = renderComponent(
    <CreateRecipeHeader title="Yeni tarif" showAiBadge saveLabel="Kaydet" isSaving={false} hasTopNavigation={false} topInset={24} onClose={onClose} onSave={onSave} {...over} />,
  );
  return { onClose, onSave, ...rendered };
};

describe('CreateRecipeHeader', () => {
  it('shows the title, the save label and the AI badge', () => {
    const { root } = mount();

    expect(textContent(root)).toEqual(expect.arrayContaining(['Yeni tarif', 'Kaydet', t().createRecipe.aiBadge]));
  });

  it('hides the AI badge when editing a saved recipe', () => {
    const { root } = mount({ showAiBadge: false });

    expect(textContent(root)).not.toContain(t().createRecipe.aiBadge);
  });

  it('closes and saves from their buttons', () => {
    const { root, onClose, onSave } = mount();

    pressByLabel(root, t().createRecipe.cancel);
    pressByLabel(root, t().createRecipe.save);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('disables save while a save is in flight', () => {
    const { root } = mount({ isSaving: true });

    const save = root.find((n) => n.props['accessibilityLabel'] === t().createRecipe.save && n.props['disabled'] !== undefined);

    expect(save.props['disabled']).toBe(true);
  });

  it('adds the status-bar inset only when there is no top navigation', () => {
    const paddingTop = (hasTopNavigation: boolean): number | undefined => {
      const { root } = mount({ hasTopNavigation, topInset: 40 });
      const styled = root.findAll((n) => StyleSheet.flatten(n.props['style'] as never)?.paddingTop !== undefined);
      return StyleSheet.flatten(styled[0]?.props['style'] as never)?.paddingTop as number | undefined;
    };

    expect(paddingTop(false)).toBeGreaterThan(40);
    expect(paddingTop(true)).toBeLessThan(40);
  });
});
