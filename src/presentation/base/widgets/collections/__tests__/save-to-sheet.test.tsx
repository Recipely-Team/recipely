/**
 * SaveToSheet: hidden while closed; open, the locked Saved row and one checkbox per collection
 * with its tick; a tap files or unfiles; New collection swaps in the name form; Done closes.
 */
import { act, type ReactTestInstance } from 'react-test-renderer';
import { create } from 'zustand';
import { UnknownFailure } from '@core/failure';
import { ok } from '@core/result/result-helpers';
import type { CollectionChoice } from '@domain/collections/collection-choice';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
import { StoreStatus } from '@application/store/store-status';
import type { SaveToStore } from '@application/collections/filing/save-to-store-contract';
import type { ApplicationStores } from '@application/di/application-stores';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { SaveToSheet } from '@presentation/base/widgets/collections/save-to-sheet';
import { t } from '@presentation/i18n';

jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

const tr = t();

const choices: CollectionChoice[] = [
  { collection: collectionOf({ id: 'c-1', name: 'Weeknight', recipeCount: 3 }), holdsRecipe: true },
  { collection: collectionOf({ id: 'c-2', name: 'Soups', recipeCount: 0 }), holdsRecipe: false },
];

const storeOf = (isOpen: boolean, pending: ReadonlySet<string> = new Set()) =>
  create<SaveToStore>(() => ({
    recipeId: isOpen ? 'r-1' : null,
    isOpen,
    choices: { status: StoreStatus.Loaded, items: choices, page: 1, total: choices.length, hasMore: false, isLoadingMore: false, moreFailure: null },
    pending,
    open: jest.fn(async () => undefined),
    offer: jest.fn(async () => true),
    loadMore: jest.fn(async () => undefined),
    toggle: jest.fn(async () => null),
    createAndFile: jest.fn(async (name: string) => ok(collectionOf({ id: 'c-new', name }))),
    fileByName: jest.fn(),
    close: jest.fn(),
    clear: jest.fn(),
  }));

const renderSheet = async (isOpen = true, pending?: ReadonlySet<string>) => {
  const saveToStore = storeOf(isOpen, pending);
  const { root } = renderComponent(<SaveToSheet />, { saveToStore } as unknown as Partial<ApplicationStores>);
  // The icon font loads asynchronously; let it settle inside act.
  await act(async () => undefined);
  return { root, saveToStore };
};

/** The checkbox row whose accessible name starts with `name`. */
const checkbox = (root: ReactTestInstance, name: string): ReactTestInstance => {
  const found = root.findAll((n) => n.props['accessibilityRole'] === 'checkbox' && String(n.props['accessibilityLabel']).startsWith(`${name}, `));
  if (found[0] === undefined) throw new Error(`no checkbox for "${name}"`);
  return found[0];
};

/** New collection is an action, not something to tick: a button with no checked state. */
const actionRow = (root: ReactTestInstance, name: string): ReactTestInstance => {
  const found = root.findAll((n) => n.props['accessibilityRole'] === 'button' && String(n.props['accessibilityLabel']).startsWith(`${name}, `));
  if (found[0] === undefined) throw new Error(`no action row for "${name}"`);
  return found[0];
};

const checkboxNames = (root: ReactTestInstance): string[] => [
  ...new Set(root.findAll((n) => n.props['accessibilityRole'] === 'checkbox').map((n) => String(n.props['accessibilityLabel']))),
];

const pressableWithText = (scope: ReactTestInstance, label: string): ReactTestInstance => {
  const found = scope.findAll((n) => typeof n.props['onPress'] === 'function' && n.props['accessibilityRole'] === 'button' && textContent(n).includes(label));
  if (found[0] === undefined) throw new Error(`no pressable reads "${label}"`);
  return found[0];
};

const press = async (node: ReactTestInstance): Promise<void> => {
  await act(async () => (node.props['onPress'] as () => void)());
};

beforeEach(() => jest.clearAllMocks());

describe('SaveToSheet', () => {
  it('shows nothing while closed', async () => {
    const { root } = await renderSheet(false);

    expect(textContent(root)).not.toContain(tr.collections.saveTo);
    expect(checkboxNames(root)).toHaveLength(0);
  });

  it('shows Saved as a ticked row that cannot be unticked', async () => {
    const { root } = await renderSheet();

    const saved = checkbox(root, tr.collections.allSaved);
    expect(saved.props['accessibilityState']).toEqual({ checked: true, disabled: true });
  });

  it('lists every collection as a checkbox ticked when it already holds the recipe', async () => {
    const { root } = await renderSheet();

    expect(checkbox(root, 'Weeknight').props['accessibilityState']).toEqual({ checked: true, disabled: false });
    expect(checkbox(root, 'Soups').props['accessibilityState']).toEqual({ checked: false, disabled: false });
    expect(textContent(root)).toEqual(expect.arrayContaining(['3 recipes', '0 recipes']));
  });

  it('a tap on a collection files or unfiles the recipe there', async () => {
    const { root, saveToStore } = await renderSheet();

    await press(checkbox(root, 'Soups'));

    expect(saveToStore.getState().toggle).toHaveBeenCalledWith('c-2');
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('a refused tick tells the user with a toast', async () => {
    const failure = new UnknownFailure('offline');
    const { root, saveToStore } = await renderSheet();
    jest.mocked(saveToStore.getState().toggle).mockResolvedValue(failure);

    await press(checkbox(root, 'Soups'));

    expect(showErrorToast).toHaveBeenCalledWith(failure);
  });

  it('a row whose tick is on its way cannot be tapped again', async () => {
    const { root } = await renderSheet(true, new Set(['c-2']));

    expect(checkbox(root, 'Soups').props['accessibilityState']).toEqual({ checked: false, disabled: true });
  });

  it('New collection swaps in the name form; Create makes and files it, then the list comes back', async () => {
    const { root, saveToStore } = await renderSheet();

    await press(actionRow(root, tr.collections.newCollection));
    expect(checkboxNames(root)).toHaveLength(0);
    const field = root.find((n) => n.props['accessibilityLabel'] === tr.collections.nameLabel && typeof n.props['onChangeText'] === 'function');
    act(() => (field.props['onChangeText'] as (text: string) => void)('Desserts'));
    await press(pressableWithText(root, tr.collections.create));

    expect(saveToStore.getState().createAndFile).toHaveBeenCalledWith('Desserts');
    expect(textContent(root)).toContain(tr.collections.saveTo);
    expect(checkbox(root, 'Weeknight')).toBeDefined();
  });

  it('Cancel on the name form goes back to the list without making anything', async () => {
    const { root, saveToStore } = await renderSheet();

    await press(actionRow(root, tr.collections.newCollection));
    await press(pressableWithText(root, tr.collections.cancel));

    expect(saveToStore.getState().createAndFile).not.toHaveBeenCalled();
    expect(checkbox(root, 'Soups')).toBeDefined();
  });

  it('Done closes the sheet', async () => {
    const { root, saveToStore } = await renderSheet();

    await press(pressableWithText(root, tr.collections.done));

    expect(saveToStore.getState().close).toHaveBeenCalled();
  });
});

describe('SaveToSheet — the list while it loads, fails or pages', () => {
  const renderWith = async (overrides: Partial<SaveToStore>) => {
    const saveToStore = create<SaveToStore>((_set, _get) => ({ ...storeOf(true).getState(), ...overrides }));
    const { root } = renderComponent(<SaveToSheet />, { saveToStore } as unknown as Partial<ApplicationStores>);
    await act(async () => undefined);
    return { root, saveToStore };
  };
  const loaded = { status: StoreStatus.Loaded, items: choices, page: 1, total: 5, hasMore: true, isLoadingMore: false, moreFailure: null } as const;

  it('shows only the locked Saved row while the collections are loading', async () => {
    const { root } = await renderWith({ choices: { status: StoreStatus.Loading } as SaveToStore['choices'] });

    expect(checkboxNames(root)).toHaveLength(1);
  });

  it('offers a retry when the collections failed to load, and reopens for this recipe', async () => {
    const { root, saveToStore } = await renderWith({ choices: { status: StoreStatus.Error, failure: new UnknownFailure('x') } as SaveToStore['choices'] });

    await press(pressableWithText(root, tr.errors.retry));

    expect(saveToStore.getState().open).toHaveBeenCalledWith('r-1');
  });

  it('asks for the next page at the end of the list and retries a failed page', async () => {
    const { root, saveToStore } = await renderWith({ choices: { ...loaded, moreFailure: new UnknownFailure('x') } as SaveToStore['choices'] });

    const list = root.find((n) => typeof n.props['onEndReached'] === 'function');
    await act(async () => (list.props['onEndReached'] as () => void)());
    await press(pressableWithText(root, tr.errors.retry));

    expect(saveToStore.getState().loadMore).toHaveBeenCalledTimes(2);
  });

  it('keeps the name form open with the failure when the collection could not be made', async () => {
    const { root, saveToStore } = await renderWith({ createAndFile: jest.fn(async () => ({ ok: false, failure: new UnknownFailure('x') })) as unknown as SaveToStore['createAndFile'] });

    await press(actionRow(root, tr.collections.newCollection));
    const field = root.find((n) => n.props['accessibilityLabel'] === tr.collections.nameLabel && typeof n.props['onChangeText'] === 'function');
    act(() => (field.props['onChangeText'] as (text: string) => void)('Desserts'));
    await press(pressableWithText(root, tr.collections.create));

    expect(saveToStore.getState().createAndFile).toHaveBeenCalledWith('Desserts');
    expect(textContent(root)).toContain(tr.collections.newCollection);
    expect(checkboxNames(root)).toHaveLength(0);
  });
});

