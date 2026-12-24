/** The hero card's buttons: View recipe always, Save only when the screen can save, reading Saved once it is. */
import { WebHeroActionRow } from '@presentation/app/recipes/items/hero/web-hero-action-row';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

describe('WebHeroActionRow', () => {
  it('opens the recipe from View recipe', () => {
    const onView = jest.fn();
    const { root } = renderComponent(<WebHeroActionRow onView={onView} />);

    pressByLabel(root, t().recipes.viewRecipe);

    expect(onView).toHaveBeenCalledTimes(1);
  });

  it('offers no Save button when saving is not wired', () => {
    const { root } = renderComponent(<WebHeroActionRow onView={jest.fn()} />);

    expect(textContent(root)).toEqual([t().recipes.viewRecipe]);
  });

  it('offers Save, which saves, for a recipe the viewer has not saved', () => {
    const onSave = jest.fn();
    const { root } = renderComponent(<WebHeroActionRow onView={jest.fn()} onSave={onSave} />);

    pressByLabel(root, t().recipes.save);

    expect(textContent(root)).toContain(t().recipes.save);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('reads Saved for a recipe the viewer has already saved', () => {
    const { root } = renderComponent(<WebHeroActionRow onView={jest.fn()} onSave={jest.fn()} savedByMe />);

    expect(textContent(root)).toContain(t().recipes.saved);
    expect(textContent(root)).not.toContain(t().recipes.save);
  });
});
