/**
 * The cuisine / category picker: the backend list once the taxonomy store is ready, the bundled
 * catalogue before that (so it is never empty), the chosen option marked, and a pick reports and closes.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { createStore } from 'zustand/vanilla';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import type { TaxonomyItem } from '@domain/recipes/taxonomy/taxonomy-item';
import { TaxonomyPickerKind } from '@presentation/app/create-recipe/model/taxonomy-picker-kind';
import { TaxonomyPickerSheet } from '@presentation/app/create-recipe/sheets/taxonomy-picker-sheet';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const remote = (name: string): TaxonomyItem => ({ key: name.toUpperCase(), name, emoji: '🍲' });

const mount = (kind: TaxonomyPickerKind, taxonomy: { status: string; cuisines: TaxonomyItem[]; categories: TaxonomyItem[] }, selected: string | null = null) => {
  const fns = { onSelect: jest.fn(), onClose: jest.fn() };
  const taxonomyStore = createStore(() => taxonomy);
  return { fns, ...renderComponent(<TaxonomyPickerSheet visible kind={kind} selected={selected} {...fns} />, { taxonomyStore } as unknown as Partial<ApplicationStores>) };
};

describe('TaxonomyPickerSheet', () => {
  it('lists the backend cuisines once the taxonomy is ready', () => {
    const { root } = mount(TaxonomyPickerKind.Cuisine, { status: StoreStatus.Ready, cuisines: [remote('Ottoman'), remote('Korean')], categories: [] });

    expect(textContent(root)).toEqual(expect.arrayContaining([t().createRecipe.pickCuisineTitle, 'Ottoman', 'Korean']));
  });

  it('falls back to the bundled cuisines while the taxonomy has not loaded', () => {
    const { root } = mount(TaxonomyPickerKind.Cuisine, { status: StoreStatus.Loading, cuisines: [], categories: [] });

    expect(textContent(root)).toContain(t().cuisineNames['TURKISH']);
  });

  it('falls back to the bundled cuisines when the ready taxonomy has none', () => {
    const { root } = mount(TaxonomyPickerKind.Cuisine, { status: StoreStatus.Ready, cuisines: [], categories: [remote('Brunch')] });

    expect(textContent(root)).toContain(t().cuisineNames['TURKISH']);
    expect(textContent(root)).not.toContain('Brunch');
  });

  it('lists the backend categories under the category title', () => {
    const { root } = mount(TaxonomyPickerKind.Category, { status: StoreStatus.Ready, cuisines: [remote('Ottoman')], categories: [remote('Brunch')] });

    expect(textContent(root)).toEqual(expect.arrayContaining([t().createRecipe.pickCategoryTitle, 'Brunch']));
    expect(textContent(root)).not.toContain('Ottoman');
  });

  it('falls back to the bundled categories when none came from the backend', () => {
    const { root } = mount(TaxonomyPickerKind.Category, { status: StoreStatus.Error, cuisines: [], categories: [] });

    expect(textContent(root)).toContain(t().categoryNames['BREAKFAST']);
  });

  it('reports the tapped option and closes', () => {
    const { root, fns } = mount(TaxonomyPickerKind.Cuisine, { status: StoreStatus.Ready, cuisines: [remote('Ottoman')], categories: [] });

    pressByLabel(root, 'Ottoman');

    expect(fns.onSelect).toHaveBeenCalledWith('OTTOMAN');
    expect(fns.onClose).toHaveBeenCalledTimes(1);
  });

  it('marks only the chosen option', () => {
    const { root } = mount(TaxonomyPickerKind.Cuisine, { status: StoreStatus.Ready, cuisines: [remote('Ottoman'), remote('Korean')], categories: [] }, 'KOREAN');
    const borderOf = (label: string) =>
      flatStyle(root.findAll((n) => n.props['accessibilityLabel'] === label && n.props['accessibilityRole'] === 'button')[0]?.props['style']).borderColor;

    expect(borderOf('Korean')).not.toBe(borderOf('Ottoman'));
  });
});
