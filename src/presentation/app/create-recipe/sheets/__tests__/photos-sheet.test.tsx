/** The cover-photo sheet: closed until asked, and Done closes it. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);

import { PhotosSheet } from '@presentation/app/create-recipe/sheets/photos-sheet';
import { pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mount = (visible: boolean) => {
  const fns = { onBeforePick: jest.fn(), onAdd: jest.fn(), onRemove: jest.fn(), onSetCover: jest.fn(), onClose: jest.fn() };
  return { fns, ...renderComponent(<PhotosSheet visible={visible} media={[]} {...fns} />) };
};

describe('PhotosSheet', () => {
  it('shows its title and Done when open', () => {
    const { root } = mount(true);

    expect(textContent(root)).toEqual(expect.arrayContaining([t().createRecipe.photosTitle, t().createRecipe.donePhotos]));
  });

  it('shows nothing while closed', () => {
    expect(textContent(mount(false).root)).not.toContain(t().createRecipe.photosTitle);
  });

  it('closes from Done', () => {
    const { root, fns } = mount(true);

    pressByText(root, t().createRecipe.donePhotos);

    expect(fns.onClose).toHaveBeenCalledTimes(1);
  });
});
