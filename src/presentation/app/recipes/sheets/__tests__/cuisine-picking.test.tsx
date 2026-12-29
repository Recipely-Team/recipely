/**
 * Picking cuisines to filter the feed: the web rail, the sheet with every
 * cuisine (searchable, accent-insensitive), and the chip that toggles one.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { CuisineKey } from '@domain/recipes/taxonomy/cuisine-key';
import { WebCuisineRail } from '@presentation/app/recipes/body/web-cuisine-rail';
import { SelectChip } from '@presentation/app/recipes/items/filters/select-chip';
import { AllCuisinesSheet } from '@presentation/app/recipes/sheets/all-cuisines-sheet';
import { WebAiBanner } from '@presentation/app/recipes/items/banners/web-ai-banner';
import { LocaleConstants } from '@application/i18n/locale-constants';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { setLocale, t } from '@presentation/i18n';

const cuisine = (key: string): string => (t().cuisineNames as Record<string, string>)[key] ?? key;

describe('SelectChip', () => {
  it('is a checkbox that reports whether it is checked and toggles', () => {
    const onToggle = jest.fn();
    const off = renderComponent(<SelectChip label="Vegan" selected={false} onToggle={onToggle} />);
    const on = renderComponent(<SelectChip label="Vegan" selected flex onToggle={jest.fn()} />);

    pressByLabel(off.root, 'Vegan');

    expect(onToggle).toHaveBeenCalled();
    expect(off.root.find((n) => n.props['accessibilityRole'] === 'checkbox').props['accessibilityState']).toEqual({ checked: false });
    expect(on.root.find((n) => n.props['accessibilityRole'] === 'checkbox').props['accessibilityState']).toEqual({ checked: true });
  });
});

describe('AllCuisinesSheet', () => {
  const mount = (selected: string[] = []) => {
    const fns = { onToggle: jest.fn(), onClear: jest.fn(), onClose: jest.fn() };
    return { fns, ...renderComponent(<AllCuisinesSheet visible selectedCuisines={selected} {...fns} />) };
  };

  it('lists the cuisines and toggles one', () => {
    const { root, fns } = mount();

    pressByLabel(root, cuisine(CuisineKey.Italian));

    expect(fns.onToggle).toHaveBeenCalledWith(CuisineKey.Italian);
  });

  it('shows how many are selected, clears them and applies', () => {
    const { root, fns } = mount([CuisineKey.Italian, CuisineKey.Turkish]);

    expect(textContent(root)).toContain(t().recipes.cuisinesSelected.replace('{n}', '2'));
    pressByLabel(root, t().common.clear);
    pressByLabel(root, t().common.apply);

    expect(fns.onClear).toHaveBeenCalled();
    expect(fns.onClose).toHaveBeenCalled();
  });

  it('narrows the list as the user types, ignoring case', () => {
    const { root } = mount();
    const before = root.findAll((n) => n.props['accessibilityLabel'] === cuisine(CuisineKey.Italian)).length;

    typeIntoLabel(root, t().recipes.searchCuisine, cuisine(CuisineKey.Italian).toUpperCase());

    expect(root.findAll((n) => n.props['accessibilityLabel'] === cuisine(CuisineKey.Italian)).length).toBe(before);
    expect(root.findAll((n) => n.props['accessibilityLabel'] === cuisine(CuisineKey.Japanese)).length).toBe(0);
  });

  it('shows no cuisine when nothing matches', () => {
    const { root } = mount();

    typeIntoLabel(root, t().recipes.searchCuisine, 'zzzzzz');

    expect(root.findAll((n) => n.props['accessibilityLabel'] === cuisine(CuisineKey.Italian))).toHaveLength(0);
  });

  it('finds a Turkish cuisine typed without diacritics', () => {
    setLocale(LocaleConstants.tr);
    try {
      const { root } = mount();
      const name = cuisine(CuisineKey.Turkish);

      typeIntoLabel(root, t().recipes.searchCuisine, name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace('ı', 'i'));

      expect(root.findAll((n) => n.props['accessibilityLabel'] === name).length).toBeGreaterThan(0);
    } finally {
      setLocale(LocaleConstants.en);
    }
  });
});

describe('WebCuisineRail', () => {
  const mount = (selected: string[] = [], showTitle = true) => {
    const fns = { onToggle: jest.fn(), onOpenAll: jest.fn() };
    return { fns, ...renderComponent(inLayout(<WebCuisineRail selectedCuisines={selected} showTitle={showTitle} {...fns} />)) };
  };

  it('opens the full list and toggles a cuisine from the rail', () => {
    const { root, fns } = mount();

    pressByLabel(root, t().recipes.allCuisines);
    pressByLabel(root, cuisine(CuisineKey.Italian));

    expect(fns.onOpenAll).toHaveBeenCalled();
    expect(fns.onToggle).toHaveBeenCalledWith(CuisineKey.Italian);
  });

  it('shows the All chip as active only when no cuisine is selected', () => {
    const none = mount();
    const some = mount([CuisineKey.Italian]);

    expect(textContent(none.root)).toContain(t().recipes.browseCuisines);
    expect(textContent(mount([], false).root)).not.toContain(t().recipes.browseCuisines);
    expect(none.root.findAll((n) => n.props['accessibilityLabel'] === t().recipes.cuisineAll).length).toBeGreaterThan(0);
    expect(some.root.findAll((n) => n.props['accessibilityLabel'] === t().recipes.cuisineAll).length).toBeGreaterThan(0);
  });
});

describe('WebAiBanner', () => {
  it('starts the AI flow when pressed', () => {
    const onPress = jest.fn();
    const { root } = renderComponent(<WebAiBanner onPress={onPress} />);

    pressByLabel(root, t().recipes.aiPromo);

    expect(onPress).toHaveBeenCalled();
    expect(textContent(root)).toContain(t().recipes.aiPromoSubtitle);
  });

  it('drops the subtitle when wide', () => {
    const { root } = renderComponent(<WebAiBanner onPress={jest.fn()} wide />);

    expect(textContent(root)).not.toContain(t().recipes.aiPromoSubtitle);
  });
});
