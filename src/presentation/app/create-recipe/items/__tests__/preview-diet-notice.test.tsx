import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { GUEST_DIET_KEY } from '@application/diet/diet-profile-of';
import { dietStore } from '@application/diet/diet-store';
import { DietProfile } from '@domain/diet/diet-profile';
import { PreviewDietNotice } from '@presentation/app/create-recipe/items/preview-diet-notice';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import { emptyEditable } from '@presentation/app/create-recipe/model/drafting/empty-editable';
import { recipeToEditable } from '@presentation/app/create-recipe/model/drafting/recipe-to-editable';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const words = (recipe: EditableRecipe): string => textContent(renderComponent(<PreviewDietNotice recipe={recipe} />).root).join('|');
const written = recipeToEditable(
  recipeEntityOf({ ingredients: ['4 eggs', '1 onion'], contents: [{ line: 0, food: 'egg', kinds: ['eggs'] }] }),
  [],
);

describe('PreviewDietNotice', () => {
  beforeEach(() => dietStore.setState({ byPerson: { [GUEST_DIET_KEY]: DietProfile.empty.withAvoided('eggs', true) } }));
  afterEach(() => dietStore.setState({ byPerson: {} }));

  it('warns about what the AI put in before the recipe is published', () => {
    expect(words(written)).toContain(`4 eggs (${t().diet.kinds.eggs})`);
    expect(words(written)).not.toContain(t().diet.edited);
  });

  it('once a line is edited it never says nothing was found', () => {
    const edited = words({ ...written, ingredients: ['4 large eggs', '1 onion'] });
    expect(edited).toContain(t().diet.edited);
    expect(edited).not.toContain(t().diet.nothing);
  });

  it('says a recipe nobody read was not checked, and nothing about an empty one', () => {
    expect(words({ ...emptyEditable(), ingredients: ['4 eggs'] })).toContain(t().diet.unread);
    expect(words(emptyEditable())).toBe('');
  });
});
