/** The delete confirmation: cancel or confirm, an inline failure, and a busy state that cannot be pressed twice. */
import { DeleteRecipeSheet, type DeleteRecipeSheetProps } from '@presentation/app/recipes/[recipeId]/sheets/delete-recipe-sheet';
import { pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mount = (overrides: Partial<DeleteRecipeSheetProps> = {}) => {
  const fns = { onClose: jest.fn(), onConfirm: jest.fn() };
  return { ...renderComponent(<DeleteRecipeSheet visible deleteError={null} isDeleting={false} {...fns} {...overrides} />), fns };
};

describe('DeleteRecipeSheet', () => {
  it('asks before deleting, and cancel or confirm each do only their own thing', () => {
    const { root, fns } = mount();

    expect(textContent(root)).toContain(t().myRecipes.deleteConfirm);
    pressByText(root, t().common.cancel);
    expect(fns.onClose).toHaveBeenCalledTimes(1);
    expect(fns.onConfirm).not.toHaveBeenCalled();

    pressByText(root, t().myRecipes.deleteRecipe);
    expect(fns.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('shows a failed delete inside the sheet, and nothing when there is none', () => {
    expect(textContent(mount({ deleteError: 'Could not delete it' }).root)).toContain('Could not delete it');
    expect(textContent(mount().root)).not.toContain('Could not delete it');
  });

  it('says it is loading and disables the delete button while deleting', () => {
    const { root } = mount({ isDeleting: true });

    expect(textContent(root)).toContain(t().common.loading);
    const button = root.findAll((n) => n.props['accessibilityRole'] === 'button' && (n.props['accessibilityState'] as { busy?: boolean } | undefined)?.busy === true)[0];
    expect(button?.props['disabled']).toBe(true);
  });

  it('dims the buttons while pressed', () => {
    const { root } = mount();

    expect(JSON.stringify(resolvePressStyles(root, { pressed: true }))).not.toBe(JSON.stringify(resolvePressStyles(root, { pressed: false })));
  });
});
