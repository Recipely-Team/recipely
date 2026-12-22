/**
 * CollectionCover: a bookmark when the collection has no photos; otherwise one photo per cover,
 * up to four.
 */
import { act, type ReactTestInstance } from 'react-test-renderer';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { CollectionCover } from '@presentation/base/widgets/collections/collection-cover';
import { RecipeImage } from '@presentation/base/widgets/media/recipe-image';

const renderCover = async (covers: readonly string[]) => {
  const { root } = renderComponent(<CollectionCover covers={covers} style={{ width: 120 }} iconSize={24} />);
  await act(async () => undefined);
  return root;
};

const photoUris = (root: ReactTestInstance): unknown[] => root.findAllByType(RecipeImage).map((n) => n.props['uri']);
const hasBookmark = (root: ReactTestInstance): boolean => root.findAll((n) => n.props['name'] === 'bookmark-outline').length > 0;

const uris = (n: number): string[] => Array.from({ length: n }, (_, i) => `https://img.example/${i}.jpg`);

describe('CollectionCover', () => {
  it('shows a bookmark and no photo for a collection without covers', async () => {
    const root = await renderCover([]);

    expect(hasBookmark(root)).toBe(true);
    expect(photoUris(root)).toHaveLength(0);
  });

  it.each([1, 2, 3, 4])('shows %i photo(s) for %i cover(s)', async (count) => {
    const root = await renderCover(uris(count));

    expect(photoUris(root)).toEqual(uris(count));
    expect(hasBookmark(root)).toBe(false);
  });

  it('shows no more than four photos', async () => {
    const root = await renderCover(uris(6));

    expect(photoUris(root)).toEqual(uris(4));
  });
});
