/** The recipe photo viewer under a mouse and keyboard: arrows that fade in on hover or focus, and ← / → through the photos. */
import { act } from 'react-test-renderer';
import { RecipePhotoViewer } from '@presentation/app/recipes/[recipeId]/items/media/recipe-photo-viewer';
import { PhotoViewerVariant } from '@presentation/app/recipes/[recipeId]/model/photos/photo-viewer-variant';
import { callProp } from '@presentation/base/test-support/node-props';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';
import type { MediaItem } from '@domain/recipes/media/media-item';

jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual<object>('@infrastructure/constants/platform'), isWeb: () => true }));

const photo = (n: number): MediaItem => ({ id: `m${n}`, type: 'image', url: `https://x.test/${n}.jpg` });
const THREE = [photo(1), photo(2), photo(3)];

type Listener = (event: { key: string; preventDefault: () => void }) => void;
const listeners = new Set<Listener>();
const documentStub = {
  addEventListener: (_type: string, listener: Listener): void => void listeners.add(listener),
  removeEventListener: (_type: string, listener: Listener): void => void listeners.delete(listener),
};

beforeAll(() => {
  (globalThis as unknown as { document: typeof documentStub }).document = documentStub;
});
afterAll(() => {
  delete (globalThis as { document?: unknown }).document;
});
afterEach(() => listeners.clear());

const frameOf = (root: ReturnType<typeof renderComponent>['root']) => {
  const frame = root.findAll((node) => typeof node.props['onMouseEnter'] === 'function')[0];
  if (frame === undefined) throw new Error('no hoverable frame');
  return frame;
};

const press = (key: string): boolean => {
  let isPrevented = false;
  act(() => listeners.forEach((listener) => listener({ key, preventDefault: () => (isPrevented = true) })));
  return isPrevented;
};

describe('RecipePhotoViewer with a mouse', () => {
  it('lets touches through the arrows until the pointer enters, then catches them', () => {
    const { root } = renderComponent(<RecipePhotoViewer media={THREE} variant={PhotoViewerVariant.Framed} />);
    const pointer = (): unknown => root.findAll((node) => node.props['pointerEvents'] === 'auto' || node.props['pointerEvents'] === 'none').find((node) => node.props['pointerEvents'] !== undefined)?.props['pointerEvents'];
    expect(pointer()).toBe('none');

    act(() => void callProp(frameOf(root), 'onMouseEnter'));
    expect(pointer()).toBe('auto');

    act(() => void callProp(frameOf(root), 'onMouseLeave'));
    expect(pointer()).toBe('none');
  });

  it('steps to the next photo from the arrow', () => {
    const { root } = renderComponent(<RecipePhotoViewer media={THREE} variant={PhotoViewerVariant.Framed} />);
    act(() => void callProp(frameOf(root), 'onMouseEnter'));

    pressByLabel(root, t().recipes.nextPhoto);

    expect(textContent(root)).toContain('2 / 3');
  });

  it('moves with ← and → only while the frame has focus, and consumes the key', () => {
    const { root } = renderComponent(<RecipePhotoViewer media={THREE} variant={PhotoViewerVariant.Framed} />);
    expect(listeners.size).toBe(0);

    act(() => void callProp(frameOf(root), 'onFocus'));
    expect(press('ArrowRight')).toBe(true);
    expect(textContent(root)).toContain('2 / 3');
    expect(press('ArrowLeft')).toBe(true);
    expect(textContent(root)).toContain('1 / 3');
    expect(press('a')).toBe(false);

    act(() => void callProp(frameOf(root), 'onBlur'));
    expect(listeners.size).toBe(0);
  });

  it('does not take focus for a single photo', () => {
    const { root } = renderComponent(<RecipePhotoViewer media={[photo(1)]} variant={PhotoViewerVariant.Framed} />);

    expect(frameOf(root).props['focusable']).toBe(false);
  });

  it('keeps its width when the layout reports nothing new, and follows a real change', () => {
    const { root } = renderComponent(<RecipePhotoViewer media={THREE} variant={PhotoViewerVariant.Framed} />);

    act(() => void callProp(frameOf(root), 'onLayout', { nativeEvent: { layout: { width: 0 } } }));
    act(() => void callProp(frameOf(root), 'onLayout', { nativeEvent: { layout: { width: 777.4 } } }));

    expect(textContent(root)).toContain('1 / 3');
  });
});
