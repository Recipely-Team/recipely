/** The cooked-photo viewer: stepping through, paging ahead, the dialog on a wide window and the one action each viewer gets. */
import { useState } from 'react';
import { act } from 'react-test-renderer';
import { cookedPhotoOf } from '@domain/cooked-photos/__fixtures__/cooked-photo-of';
import { CookedPhotoViewer, type CookedPhotoViewerProps } from '@presentation/app/recipes/[recipeId]/sheets/cooked-photos/cooked-photo-viewer';
import { PhotoPager } from '@presentation/app/recipes/[recipeId]/items/media/photo-pager';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { callProp } from '@presentation/base/test-support/node-props';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual<object>('@infrastructure/constants/platform'), isWeb: () => true }));

type Listener = (event: { key: string; preventDefault: () => void }) => void;
const listeners = new Set<Listener>();
beforeAll(() => {
  (globalThis as unknown as { document: unknown }).document = {
    addEventListener: (_type: string, listener: Listener): void => void listeners.add(listener),
    removeEventListener: (_type: string, listener: Listener): void => void listeners.delete(listener),
  };
});
afterAll(() => {
  delete (globalThis as { document?: unknown }).document;
});
afterEach(() => listeners.clear());

const photos = [1, 2, 3, 4, 5].map((n) => cookedPhotoOf({ id: `p${n}`, url: `https://cdn.example.test/p${n}.jpg`, cookId: n === 2 ? 'me' : 'cook-1', cookDisplayName: `Cook ${n}` }));

const props = (overrides: Partial<CookedPhotoViewerProps> = {}): CookedPhotoViewerProps => ({
  recipeId: 'recipe-1',
  photos,
  total: 5,
  initialIndex: 0,
  userId: 'me',
  isRecipeOwner: false,
  onLoadMore: jest.fn(),
  onSignInToReport: jest.fn(),
  onClose: jest.fn(),
  ...overrides,
});

const mount = (viewer: CookedPhotoViewerProps, wide = false) => {
  const element = <CookedPhotoViewer {...viewer} />;
  const rendered = renderComponent(wide ? inLayout(element) : element);
  const frame = rendered.root.findAll((node) => typeof node.props['onLayout'] === 'function')[0];
  if (frame !== undefined) act(() => void callProp(frame, 'onLayout', { nativeEvent: { layout: { width: 360, height: 480 } } }));
  return rendered;
};

const swipeTo = (root: ReturnType<typeof renderComponent>['root'], index: number): void => {
  act(() => void callProp(root.findByType(PhotoPager), 'onSwipe', index));
};

describe('CookedPhotoViewer', () => {
  it('shows nothing when there are no photos to show', () => {
    const { renderer } = mount(props({ photos: [], total: 0 }));

    expect(JSON.stringify(renderer.toJSON())).not.toContain(t().common.close);
  });

  it('counts the open photo out of everything the recipe has, not just what is loaded', () => {
    const { root } = mount(props({ total: 12, initialIndex: 1 }));

    expect(textContent(root)).toContain(t().photoViewer.counter.replace('{i}', '2').replace('{n}', '12'));
  });

  it('closes from the close button', () => {
    const viewer = props();
    const { root } = mount(viewer);

    pressByLabel(root, t().common.close);

    expect(viewer.onClose).toHaveBeenCalledTimes(1);
  });

  it('asks for the next page when a swipe gets within two photos of the loaded end', () => {
    const viewer = props();
    const { root } = mount(viewer);

    swipeTo(root, 1);
    expect(viewer.onLoadMore).not.toHaveBeenCalled();
    swipeTo(root, 3);
    expect(viewer.onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('ignores a swipe past either end', () => {
    const viewer = props();
    const { root } = mount(viewer);

    swipeTo(root, -1);
    swipeTo(root, 5);

    expect(textContent(root)).toContain(t().photoViewer.counter.replace('{i}', '1').replace('{n}', '5'));
    expect(viewer.onLoadMore).not.toHaveBeenCalled();
  });

  it('steps with the arrows on a wide window and with the keyboard on the web', () => {
    const { root } = mount(props(), true);

    pressByLabel(root, t().recipes.nextPhoto);
    expect(textContent(root)).toContain(t().photoViewer.counter.replace('{i}', '2').replace('{n}', '5'));

    act(() => listeners.forEach((listener) => listener({ key: 'ArrowRight', preventDefault: jest.fn() })));
    expect(textContent(root)).toContain(t().photoViewer.counter.replace('{i}', '3').replace('{n}', '5'));
  });

  it('closes a wide dialog from its backdrop', () => {
    const viewer = props();
    const { root } = mount(viewer, true);

    const backdrop = root.findAll((node) => typeof node.props['onPress'] === 'function' && node.props['accessible'] === false)[0];
    if (backdrop === undefined) throw new Error('no backdrop');
    act(() => void callProp(backdrop, 'onPress'));

    expect(viewer.onClose).toHaveBeenCalledTimes(1);
  });

  it('offers a guest the sign-in prompt instead of the report sheet', () => {
    const viewer = props({ userId: null });
    const { root } = mount(viewer);

    pressByText(root, t().cookedPhotos.report);

    expect(viewer.onSignInToReport).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['the cook, who deletes', { initialIndex: 1 }, 'delete'],
    ['the recipe owner, who removes', { isRecipeOwner: true }, 'remove'],
    ['anyone else, who reports', {}, 'report'],
  ] as const)('offers %s', (_who, overrides, action) => {
    const { root } = mount(props(overrides));

    expect(textContent(root)).toContain(t().cookedPhotos[action]);
  });

  it('opens the confirm sheet for the cook’s own photo', () => {
    const { root } = mount(props({ initialIndex: 1 }));

    pressByText(root, t().cookedPhotos.delete);

    expect(textContent(root)).toContain(t().cookedPhotos.deleteTitle);
  });

  it('clamps to the last photo when the loaded list shrinks under the open one', () => {
    let shrink: () => void = () => undefined;
    const Host = (): React.JSX.Element => {
      const [count, setCount] = useState(5);
      shrink = () => setCount(3);
      return <CookedPhotoViewer {...props({ initialIndex: 4 })} photos={photos.slice(0, count)} total={count} />;
    };
    const { root } = renderComponent(<Host />);
    expect(textContent(root)).toContain(t().photoViewer.counter.replace('{i}', '5').replace('{n}', '5'));

    act(() => shrink());

    expect(textContent(root)).toContain(t().photoViewer.counter.replace('{i}', '3').replace('{n}', '3'));
  });
});
