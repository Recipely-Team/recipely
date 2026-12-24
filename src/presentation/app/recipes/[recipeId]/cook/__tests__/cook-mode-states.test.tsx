import { act, type ReactTestInstance } from 'react-test-renderer';
import { create } from 'zustand';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import { configureStepProgressStore } from '@application/recipes/cooking/step-progress-store';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { t } from '@presentation/i18n';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { spacing } from '@presentation/base/theme';
import { CookModeScreen } from '@presentation/app/recipes/[recipeId]/cook';
import { PageTitle } from '@presentation/base/widgets/head/page-title';

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ recipeId: 'r1' }),
  useRouter: () => ({ back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: () => true }),
}));
jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn(() => Promise.resolve()),
  deactivateKeepAwake: jest.fn(() => Promise.resolve()),
}));
jest.mock('@presentation/app/recipes/[recipeId]/items/shopping/add-to-shopping-button', () => ({
  AddToShoppingButton: jest.fn(() => null),
}));

type Entry = { status: string; [key: string]: unknown } | undefined;

const setup = (entry: Entry, wide = false) => {
  const load = jest.fn();
  const stores = {
    stepProgressStore: configureStepProgressStore(),
    recipeDetailStore: create(() => ({ byId: entry === undefined ? {} : { r1: entry }, load })),
    recipeAuthoringStore: create(() => ({ findById: () => undefined })),
  } as unknown as Partial<ApplicationStores>;
  const screen = <CookModeScreen />;
  const { root } = renderComponent(wide ? inLayout(screen) : screen, stores);
  return { root, load };
};

const loaded = (instructions: string[], ingredients?: string[]): Entry => ({
  status: StoreStatus.Loaded,
  recipe: recipeEntityOf({ id: 'r1', name: 'Soup', instructions, ...(ingredients === undefined ? {} : { ingredients }) }),
  likedByMe: false,
  fetchedAt: 0,
});

const pressText = (root: ReactTestInstance, text: string): void => {
  const label = root.findAllByType('Text').find((n) => n.children.includes(text));
  let node: ReactTestInstance | null = label ?? null;
  while (node !== null && typeof node.props['onPress'] !== 'function') node = node.parent;
  if (node === null) throw new Error(`no pressable "${text}"`);
  const target = node;
  act(() => (target.props['onPress'] as () => void)());
};

describe('CookModeScreen states', () => {
  it('loads a recipe it was opened cold on and shows no recipe name meanwhile', () => {
    const { root, load } = setup(undefined);

    expect(load).toHaveBeenCalledWith('r1');
    expect(root.findByType(PageTitle).props['subject']).toBeUndefined();
  });

  it('names the page after the recipe once it is ready', () => {
    const { root } = setup(loaded(['Chop', 'Cook']));

    expect(root.findByType(PageTitle).props['subject']).toBe('Soup');
  });

  it('tells the cook there are no steps instead of showing an empty step pane', () => {
    const { root } = setup(loaded([]));

    expect(textContent(root)).toContain(t().cookMode.noSteps);
  });

  it('offers to try again after the recipe failed to load, and asks the store again', () => {
    const { root, load } = setup({ status: StoreStatus.Error, failure: new NetworkFailure('offline') });

    pressText(root, t().common.retry);

    expect(load).toHaveBeenCalledWith('r1');
  });

  it('uses a plain vertical rhythm, with no safe-area padding, when the top navigation is showing', () => {
    const paddingOf = (root: ReactTestInstance): { top: unknown; bottom: unknown } => {
      const node = root.findAll((n) => typeof n.props['style'] === 'object' && flatStyle(n.props['style']).paddingTop !== undefined && flatStyle(n.props['style']).paddingBottom !== undefined)[0];
      const style = flatStyle(node?.props['style']);
      return { top: style.paddingTop, bottom: style.paddingBottom };
    };

    const wide = paddingOf(setup(loaded(['Chop']), true).root);
    const phone = paddingOf(setup(loaded(['Chop'])).root);

    expect(wide).toEqual({ top: spacing.lg, bottom: spacing.lg });
    expect(phone.top).not.toBe(spacing.lg);
  });
});
