import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { PickSource } from '@presentation/base/utils/pick-source';
import { recoveredPhotosStore } from '@presentation/base/photo-pick/recovered-photos-store';

const recovered = {
  note: { purpose: PhotoPickPurpose.RecipePhoto, source: PickSource.Camera, openedAt: 1, route: '/recipes/r1', subjectId: 'r1', keptUris: [], text: '', meal: null },
  photos: [{ uri: 'file://a.jpg', width: 10, height: 10 }],
};

beforeEach(() => recoveredPhotosStore.getState().clear());

describe('a photo that came back after a restart', () => {
  it('is never given to another recipe or another screen', () => {
    recoveredPhotosStore.getState().put(recovered);
    expect(recoveredPhotosStore.getState().take(PhotoPickPurpose.RecipePhoto, 'r2')).toBeNull();
    expect(recoveredPhotosStore.getState().take(PhotoPickPurpose.Avatar, 'r1')).toBeNull();
    expect(recoveredPhotosStore.getState().take(PhotoPickPurpose.RecipePhoto, 'r1')).toBe(recovered);
  });

  it('is handed over once, so two screens cannot both upload it', () => {
    recoveredPhotosStore.getState().put(recovered);
    recoveredPhotosStore.getState().take(PhotoPickPurpose.RecipePhoto, 'r1');
    expect(recoveredPhotosStore.getState().take(PhotoPickPurpose.RecipePhoto, 'r1')).toBeNull();
  });
});
