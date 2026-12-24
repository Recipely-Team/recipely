/**
 * CollectionStrip (My Recipes › Saved): the New collection tile first, one tile per collection
 * with its count, a tap opens the collection, New collection opens the name sheet, and nothing
 * shows before the list is read. Runs on a real collections store over the fake repository.
 */
import { act, type ReactTestInstance } from 'react-test-renderer';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import { ok } from '@core/result/result-helpers';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
import { fakeCollectionRepository } from '@application/__fixtures__/fake-collection-repository';
import { configureCollectionsStore } from '@application/collections/list/collections-store';
import { ListCollectionsUseCase } from '@application/collections/list/list-collections-use-case';
import { CreateCollectionUseCase } from '@application/collections/edit/create-collection-use-case';
import { RenameCollectionUseCase } from '@application/collections/edit/rename-collection-use-case';
import { DeleteCollectionUseCase } from '@application/collections/edit/delete-collection-use-case';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { CollectionStrip } from '@presentation/app/my-recipes/body/collection-strip';
import { t } from '@presentation/i18n';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
  // Runs the focus callback once on mount, as a first focus does.
  useFocusEffect: (effect: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(() => effect(), [effect]),
}));

const tr = t();

const storeOver = (repo: ReturnType<typeof fakeCollectionRepository>) =>
  configureCollectionsStore({
    list: new ListCollectionsUseCase(repo),
    create: new CreateCollectionUseCase(repo),
    rename: new RenameCollectionUseCase(repo),
    remove: new DeleteCollectionUseCase(repo),
    onChanged: jest.fn(),
  });

const renderStrip = async (collections: readonly CollectionEntity[], isExpanded = false, hasMore = false) => {
  const repo = fakeCollectionRepository(collections);
  if (hasMore) repo.list.mockImplementation(async (page, pageSize) => ok({ items: collections, total: collections.length + 1, page, pageSize, hasMore: true }));
  const collectionsStore = storeOver(repo);
  const { root } = renderComponent(<CollectionStrip isExpanded={isExpanded} />, { collectionsStore } as unknown as Partial<ApplicationStores>);
  await act(async () => undefined);
  return { root, repo, collectionsStore };
};

const pressableWithText = (scope: ReactTestInstance, label: string): ReactTestInstance => {
  const found = scope.findAll((n) => typeof n.props['onPress'] === 'function' && n.props['accessibilityRole'] === 'button' && textContent(n).includes(label));
  if (found[0] === undefined) throw new Error(`no pressable reads "${label}"`);
  return found[0];
};

const isNameSheetOpen = (root: ReactTestInstance): boolean =>
  root.findAll((n) => n.props['title'] === tr.collections.newCollection && n.props['visible'] === true).length > 0;

beforeEach(() => mockPush.mockClear());

describe('CollectionStrip', () => {
  it('shows the New collection tile first, then each collection with its recipe count', async () => {
    const { root } = await renderStrip([
      collectionOf({ id: 'c-1', name: 'Weeknight', recipeCount: 3 }),
      collectionOf({ id: 'c-2', name: 'Soups', recipeCount: 1 }),
    ]);

    const text = textContent(root);
    expect(text.indexOf(tr.collections.newCollection)).toBeGreaterThan(-1);
    expect(text.indexOf(tr.collections.newCollection)).toBeLessThan(text.indexOf('Weeknight'));
    expect(text).toEqual(expect.arrayContaining(['Weeknight', '3 recipes', 'Soups', '1 recipe']));
  });

  it('reads the collections when the page comes into focus', async () => {
    const { repo } = await renderStrip([collectionOf()]);

    expect(repo.list).toHaveBeenCalledWith(1, expect.any(Number));
  });

  it('opens the collection page for the tapped tile', async () => {
    const { root } = await renderStrip([collectionOf({ id: 'c-7', name: 'Soups', recipeCount: 1 })]);

    act(() => (pressableWithText(root, 'Soups').props['onPress'] as () => void)());

    expect(mockPush).toHaveBeenCalledWith(RoutePaths.collection('c-7'));
  });

  it('New collection opens the name sheet, and a made collection joins the strip', async () => {
    const { root, repo } = await renderStrip([collectionOf({ id: 'c-1', name: 'Weeknight' })]);
    expect(isNameSheetOpen(root)).toBe(false);

    act(() => (pressableWithText(root, tr.collections.newCollection).props['onPress'] as () => void)());
    expect(isNameSheetOpen(root)).toBe(true);
    const field = root.find((n) => n.props['accessibilityLabel'] === tr.collections.nameLabel && typeof n.props['onChangeText'] === 'function');
    act(() => (field.props['onChangeText'] as (text: string) => void)('Desserts'));
    const sheet = root.findAll((n) => n.props['title'] === tr.collections.newCollection && n.props['visible'] === true)[0]!;
    await act(async () => (pressableWithText(sheet, tr.collections.create).props['onPress'] as () => void)());

    expect(repo.create).toHaveBeenCalled();
    expect(isNameSheetOpen(root)).toBe(false);
    expect(textContent(root)).toContain('Desserts');
  });

  it('shows nothing until the collections have been read', async () => {
    const repo = fakeCollectionRepository([collectionOf({ name: 'Weeknight' })]);
    repo.list.mockReturnValue(new Promise(() => undefined));
    const { root } = renderComponent(<CollectionStrip isExpanded={false} />, { collectionsStore: storeOver(repo) } as unknown as Partial<ApplicationStores>);
    await act(async () => undefined);

    expect(textContent(root)).not.toContain(tr.collections.title);
    expect(textContent(root)).not.toContain(tr.collections.newCollection);
  });

  it('wraps the tiles on an expanded width and offers See all while more collections wait', async () => {
    const { root, repo } = await renderStrip([collectionOf({ id: 'c-1', name: 'Weeknight' })], true, true);
    expect(textContent(root)).toContain(tr.collections.seeAll);

    await act(async () => (pressableWithText(root, tr.collections.seeAll).props['onPress'] as () => void)());

    expect(repo.list).toHaveBeenLastCalledWith(2, expect.any(Number));
  });

  it('shows no See all on an expanded width once every collection is loaded', async () => {
    const { root } = await renderStrip([collectionOf({ id: 'c-1', name: 'Weeknight' })], true);

    expect(textContent(root)).toContain('Weeknight');
    expect(textContent(root)).not.toContain(tr.collections.seeAll);
  });

  it('dims See all while pressed', async () => {
    const { root } = await renderStrip([collectionOf()], true, true);

    expect(resolvePressStyles(root, { pressed: true }).length).toBeGreaterThan(0);
  });
});
