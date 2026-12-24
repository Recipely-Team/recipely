/** The assistant's proposed change: what it says was and will be, in the reader's words, and the two ways to decide. */
import { createStore } from 'zustand/vanilla';
import { RecipeChangeKind } from '@presentation/app/create-recipe/model/refine/recipe-change-kind';
import type { RecipeChangeType } from '@presentation/app/create-recipe/model/refine/recipe-change';
import { RefineProposalCard } from '@presentation/app/create-recipe/items/refine-proposal-card';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mount = (changes: readonly RecipeChangeType[]) => {
  const fns = { onAccept: jest.fn(), onReject: jest.fn() };
  return { ...renderComponent(<RefineProposalCard changes={changes} {...fns} />), fns };
};

describe('RefineProposalCard', () => {
  it('shows a changed value as "before → after" under its field name', () => {
    const { root } = mount([{ field: 'name', kind: RecipeChangeKind.Value, before: 'Menemen', after: 'Soğanlı menemen' }]);

    const texts = textContent(root);
    expect(texts).toContain(t().createRecipe.changeFields.name);
    expect(texts).toContain('Menemen → Soğanlı menemen');
  });

  it('says "not set" for a value that was empty or becomes empty', () => {
    const { root } = mount([{ field: 'name', kind: RecipeChangeKind.Value, before: '', after: 'Mantı' }]);

    expect(textContent(root)).toContain(`${t().createRecipe.changeEmptyValue} → Mantı`);
  });

  it('names a cuisine or category by its label, not its catalogue key', () => {
    const taxonomyStore = createStore(() => ({
      cuisines: [{ key: 'turkish', name: 'Türk mutfağı', emoji: '🇹🇷' }],
      categories: [{ key: 'breakfast', name: 'Kahvaltı', emoji: '🍳' }],
    }));
    const { root } = renderComponent(
      <RefineProposalCard
        changes={[
          { field: 'cuisine', kind: RecipeChangeKind.Value, before: '', after: 'turkish' },
          { field: 'category', kind: RecipeChangeKind.Value, before: 'unknown-key', after: 'breakfast' },
        ]}
        onAccept={jest.fn()}
        onReject={jest.fn()}
      />,
      { taxonomyStore } as never,
    );

    expect(textContent(root)).toEqual(expect.arrayContaining([`${t().createRecipe.changeEmptyValue} → Türk mutfağı`, 'unknown-key → Kahvaltı']));
  });

  it('shows list changes as removed lines with a minus and added lines with a plus', () => {
    const { root } = mount([{ field: 'ingredients', kind: RecipeChangeKind.List, removed: ['2 yumurta'], added: ['3 yumurta', '1 soğan'] }]);

    expect(textContent(root)).toEqual(expect.arrayContaining(['− 2 yumurta', '+ 3 yumurta', '+ 1 soğan']));
  });

  it('applies or discards from the two buttons, never both', () => {
    const { root, fns } = mount([{ field: 'name', kind: RecipeChangeKind.Value, before: 'a', after: 'b' }]);

    pressByLabel(root, t().createRecipe.proposalReject);
    expect(fns.onReject).toHaveBeenCalledTimes(1);
    expect(fns.onAccept).not.toHaveBeenCalled();

    pressByLabel(root, t().createRecipe.proposalAccept);
    expect(fns.onAccept).toHaveBeenCalledTimes(1);
  });

  it('labels a tips change with the Tips field name', () => {
    const { root } = mount([{ field: 'tips', kind: RecipeChangeKind.List, removed: [], added: ['Salt the water.'] }]);

    expect(textContent(root)).toContain(t().createRecipe.changeFields.tips);
  });
});
