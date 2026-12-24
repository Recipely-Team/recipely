/** The cooked-photos pieces: the wide grid with its measure-then-draw tiles and "load more", and each control's pressed look. */
import { cookedPhotoOf } from '@domain/cooked-photos/__fixtures__/cooked-photo-of';
import { CookedPhotosGrid, type CookedPhotosGridProps } from '@presentation/app/recipes/[recipeId]/body/cooked-photos/cooked-photos-grid';
import { AddCookedPhotoTile } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/add-cooked-photo-tile';
import { CookedPhotoCaption } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/cooked-photo-caption';
import { CookedPhotoDraftForm } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/cooked-photo-draft-form';
import { CookedPhotoTile } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/cooked-photo-tile';
import { CookedPhotosEmptyCard } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/cooked-photos-empty-card';
import { SheetButton } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/sheet-button';
import { CookedPhotoDraftStatus } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-draft-status';
import type { CookedPhotoDraft } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-draft';
import { act } from 'react-test-renderer';
import { callProp } from '@presentation/base/test-support/node-props';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const styleKey = (root: ReturnType<typeof renderComponent>['root'], pressed: boolean): string => JSON.stringify(resolvePressStyles(root, { pressed }));

describe('CookedPhotosGrid', () => {
  const photos = [cookedPhotoOf({ id: 'a', cookDisplayName: 'Elif K.' }), cookedPhotoOf({ id: 'b', cookId: 'me', cookDisplayName: 'Me' })];
  const mount = (overrides: Partial<CookedPhotosGridProps> = {}) => {
    const props: CookedPhotosGridProps = { photos, userId: 'me', hasMore: false, isLoadingMore: false, onAdd: jest.fn(), onOpen: jest.fn(), onLoadMore: jest.fn(), ...overrides };
    const rendered = renderComponent(<CookedPhotosGrid {...props} />);
    return { ...rendered, props };
  };
  const measure = (root: ReturnType<typeof renderComponent>['root'], width: number): void => {
    const node = root.findAll((candidate) => typeof candidate.props['onLayout'] === 'function')[0];
    if (node === undefined) throw new Error('nothing measures itself');
    act(() => void callProp(node, 'onLayout', { nativeEvent: { layout: { width } } }));
  };

  it('draws no tiles until its width is known', () => {
    const { root } = mount();

    expect(textContent(root)).not.toContain('Elif K.');
  });

  it('draws "add yours" first and then every photo, naming the viewer’s own as "You"', () => {
    const { root } = mount();
    measure(root, 900);

    expect(textContent(root)).toEqual(expect.arrayContaining([t().cookedPhotos.add, 'Elif K.', t().cookedPhotos.you]));
  });

  it('opens the tapped photo by its position and adds from the first tile', () => {
    const { root, props } = mount();
    measure(root, 900);

    pressByLabel(root, t().cookedPhotos.photoBy.replace('{name}', t().cookedPhotos.you));
    pressByText(root, t().cookedPhotos.add);

    expect(props.onOpen).toHaveBeenCalledWith(1);
    expect(props.onAdd).toHaveBeenCalledTimes(1);
  });

  it('offers "load more" only when the backend has more, and says it is loading while it is', () => {
    expect(textContent(mount().root)).not.toContain(t().cookedPhotos.loadMore);

    const more = mount({ hasMore: true });
    pressByText(more.root, t().cookedPhotos.loadMore);
    expect(more.props.onLoadMore).toHaveBeenCalledTimes(1);

    const busy = mount({ hasMore: true, isLoadingMore: true });
    expect(textContent(busy.root)).toContain(t().common.loading);
  });

  it('dims "load more" while pressed', () => {
    const { root } = mount({ hasMore: true });

    expect(styleKey(root, true)).not.toBe(styleKey(root, false));
  });
});

describe('cooked-photo controls', () => {
  it('dims the photo tile, add tile, empty-card button and caption action while pressed', () => {
    const tile = renderComponent(<CookedPhotoTile photo={cookedPhotoOf()} isOwn={false} width={120} onPress={jest.fn()} />).root;
    const add = renderComponent(<AddCookedPhotoTile width={120} onPress={jest.fn()} />).root;
    const empty = renderComponent(<CookedPhotosEmptyCard onAdd={jest.fn()} />).root;
    const caption = renderComponent(<CookedPhotoCaption photo={cookedPhotoOf()} isOwn actionLabel="Delete" onAction={jest.fn()} />).root;

    for (const root of [tile, add, empty, caption]) expect(styleKey(root, true)).not.toBe(styleKey(root, false));
  });

  it('shows "You" in the caption for the viewer’s own photo and the cook’s name otherwise', () => {
    expect(textContent(renderComponent(<CookedPhotoCaption photo={cookedPhotoOf()} isOwn actionLabel="x" onAction={jest.fn()} />).root)).toContain(t().cookedPhotos.you);
    expect(textContent(renderComponent(<CookedPhotoCaption photo={cookedPhotoOf()} isOwn={false} actionLabel="x" onAction={jest.fn()} />).root)).toContain('Elif K.');
  });

  it('draws a disabled sheet button dimmer than a pressed one, and primary or secondary by role', () => {
    const disabled = renderComponent(<SheetButton label="Share" onPress={jest.fn()} isPrimary disabled />).root;
    const enabled = renderComponent(<SheetButton label="Share" onPress={jest.fn()} isPrimary={false} />).root;

    expect(styleKey(disabled, true)).toBe(styleKey(disabled, false));
    expect(styleKey(enabled, true)).not.toBe(styleKey(enabled, false));
  });
});

describe('CookedPhotoDraftForm', () => {
  const draftOf = (status: CookedPhotoDraft['status'], message: string | null = null): CookedPhotoDraft =>
    ({ photo: { uri: 'file:///dish.jpg', mimeType: 'image/jpeg' }, status, message }) as unknown as CookedPhotoDraft;
  const mount = (draft: CookedPhotoDraft) => {
    const fns = { onChooseAnother: jest.fn(), onShare: jest.fn() };
    return { ...renderComponent(<CookedPhotoDraftForm draft={draft} {...fns} />), fns };
  };

  it('shows the note and both actions for a photo ready to share', () => {
    const { root, fns } = mount(draftOf(CookedPhotoDraftStatus.Ready));

    expect(textContent(root)).toContain(t().cookedPhotos.note);
    pressByText(root, t().cookedPhotos.share);
    expect(fns.onShare).toHaveBeenCalledTimes(1);
  });

  it('says it is checking and disables both actions meanwhile', () => {
    const { root } = mount(draftOf(CookedPhotoDraftStatus.Checking));

    expect(textContent(root)).toContain(t().cookedPhotos.checking);
    expect(root.findAll((node) => (node.props['accessibilityState'] as { disabled?: boolean } | undefined)?.disabled === true).length).toBeGreaterThan(0);
  });

  it('shows the reason and no share button once the photo was refused', () => {
    const { root } = mount(draftOf(CookedPhotoDraftStatus.Rejected, 'That photo is not food.'));

    expect(textContent(root)).toContain('That photo is not food.');
    expect(textContent(root)).not.toContain(t().cookedPhotos.share);
    expect(textContent(root)).toContain(t().cookedPhotos.chooseAnother);
  });
});
