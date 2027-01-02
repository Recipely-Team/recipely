/** The photo editor grid: first-photo drop zone, the cover and the rest, and the skipped-file notice. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockAdd = jest.fn(async () => undefined);
let mockIsWeb = false;
let mockOnSkip: ((count: number) => void) | undefined;
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual<object>('@infrastructure/constants/platform'), isWeb: () => mockIsWeb }));
jest.mock('@presentation/app/create-recipe/hooks/use-media-pick', () => ({
  useMediaPick: (_onBeforePick: unknown, _onAdd: unknown, onSkip?: (count: number) => void) => {
    mockOnSkip = onSkip;
    return mockAdd;
  },
}));

import { act } from 'react-test-renderer';
import { MediaType } from '@domain/recipes/media/media-type';
import type { MediaItem } from '@domain/recipes/media/media-item';
import { MediaPicker } from '@presentation/app/create-recipe/items/photos/media-picker';
import { PhotoDropZone } from '@presentation/app/create-recipe/items/photos/photo-drop-zone';
import { PhotoGridAddTile } from '@presentation/app/create-recipe/items/photos/photo-grid-add-tile';
import { PhotoGridTile } from '@presentation/app/create-recipe/items/photos/photo-grid-tile';
import { callProp } from '@presentation/base/test-support/node-props';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const GRID_WIDTH = 330;
const photo = (n: number): MediaItem => ({ type: MediaType.Image, url: `https://cdn.example/${String(n)}.jpg` });

const layOut = (root: ReturnType<typeof renderComponent>['root']): void => {
  const grid = root.find((n) => typeof n.props['onLayout'] === 'function');
  act(() => callProp(grid, 'onLayout', { nativeEvent: { layout: { width: GRID_WIDTH } } }));
};

describe('MediaPicker', () => {
  beforeEach(() => mockAdd.mockClear());

  it('shows only the drop zone before any photo, and picking starts from it', () => {
    const { root } = renderComponent(<MediaPicker onBeforePick={jest.fn()} media={[]} onAdd={jest.fn()} onRemove={jest.fn()} onSetCover={jest.fn()} />);

    pressByLabel(root, t().mediaPicker.add);

    expect(mockAdd).toHaveBeenCalledTimes(1);
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().mediaPicker.more)).toHaveLength(0);
  });

  it('draws nothing in the grid until it has been measured, then every photo and an Add tile', () => {
    const { root } = renderComponent(<MediaPicker onBeforePick={jest.fn()} media={[photo(1), photo(2), photo(3)]} onAdd={jest.fn()} onRemove={jest.fn()} onSetCover={jest.fn()} />);
    expect(root.findAllByType(PhotoGridTile)).toHaveLength(0);

    layOut(root);

    expect(root.findAllByType(PhotoGridTile)).toHaveLength(3);
    pressByLabel(root, t().mediaPicker.more);
    expect(mockAdd).toHaveBeenCalledTimes(1);
  });

  it('marks the first photo as the cover and lets the others take its place', () => {
    const onSetCover = jest.fn();
    const onRemove = jest.fn();
    const { root } = renderComponent(<MediaPicker onBeforePick={jest.fn()} media={[photo(1), photo(2), photo(3)]} onAdd={jest.fn()} onRemove={onRemove} onSetCover={onSetCover} />);
    layOut(root);

    expect(textContent(root).filter((text) => text === t().mediaPicker.cover)).toHaveLength(1);
    pressByLabel(root, t().mediaPicker.setCover, 1);
    pressByLabel(root, t().mediaPicker.remove, 0);

    expect(onSetCover).toHaveBeenCalledWith(2);
    expect(onRemove).toHaveBeenCalledWith(0);
  });

  it('says some files were skipped, and clears the note after a clean pick', () => {
    const { root } = renderComponent(<MediaPicker onBeforePick={jest.fn()} media={[]} onAdd={jest.fn()} onRemove={jest.fn()} onSetCover={jest.fn()} />);
    expect(textContent(root)).not.toContain(t().mediaPicker.rejected);

    act(() => mockOnSkip?.(2));
    expect(textContent(root)).toContain(t().mediaPicker.rejected);

    act(() => mockOnSkip?.(0));
    expect(textContent(root)).not.toContain(t().mediaPicker.rejected);
  });
});

describe('PhotoGridTile', () => {
  it('has no Set cover on the cover itself, and its Remove still works', () => {
    const onRemove = jest.fn();
    const { root } = renderComponent(<PhotoGridTile url="https://cdn.example/1.jpg" isCover size={100} x={0} y={0} onRemove={onRemove} onSetCover={jest.fn()} />);

    pressByLabel(root, t().mediaPicker.remove);

    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().mediaPicker.setCover)).toHaveLength(0);
    expect(textContent(root)).toContain(t().mediaPicker.cover);
  });
});

describe('PhotoGridAddTile and PhotoDropZone', () => {
  it('each press picks photos', () => {
    const addTile = jest.fn();
    const zone = jest.fn();
    const tile = renderComponent(<PhotoGridAddTile size={80} x={0} y={0} onPress={addTile} />);
    const dropZone = renderComponent(<PhotoDropZone onPress={zone} />);

    pressByText(tile.root, t().mediaPicker.more);
    pressByLabel(dropZone.root, t().mediaPicker.add);

    expect(addTile).toHaveBeenCalledTimes(1);
    expect(zone).toHaveBeenCalledTimes(1);
    expect(textContent(dropZone.root)).toContain(t().mediaPicker.hintWithCamera);
  });

  it('offers no camera hint on the web, where there is no camera sheet', () => {
    mockIsWeb = true;
    const { root } = renderComponent(<PhotoDropZone onPress={jest.fn()} />);
    mockIsWeb = false;

    expect(textContent(root)).toContain(t().mediaPicker.hint);
    expect(textContent(root)).not.toContain(t().mediaPicker.hintWithCamera);
  });
});
