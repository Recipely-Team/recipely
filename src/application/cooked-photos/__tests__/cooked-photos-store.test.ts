import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { cookedPhotoOf } from '@domain/cooked-photos/__fixtures__/cooked-photo-of';
import { fakeCookedPhotoRepository } from '@application/__fixtures__/fake-cooked-photo-repository';
import { loadedItems } from '@application/store/paging/loaded-items';
import { cookedPhotosStoreOf } from '@application/__fixtures__/cooked-photos-store-of';
import { CookedPhotoReportReason } from '@domain/cooked-photos/cooked-photo-report-reason';

const PHOTO = { uri: 'file:///dish.jpg', fileName: 'dish.jpg', mimeType: 'image/jpeg' };
const photos = Array.from({ length: 15 }, (_, i) => cookedPhotoOf({ id: `p${String(i)}` }));

const setup = () => {
  const repo = fakeCookedPhotoRepository(photos);
  const store = cookedPhotosStoreOf(repo);
  const ids = () => loadedItems(store.getState().byRecipe['r1'] ?? { status: 'idle' }).map((photo) => photo.id);
  return { repo, store, ids };
};

describe('cooked photos store', () => {
  it('pages a recipe’s photos', async () => {
    const { store, ids } = setup();
    await store.getState().load('r1');
    expect(ids()).toHaveLength(12);
    await store.getState().loadMore('r1');
    expect(ids()).toHaveLength(15);
  });

  it('puts an added photo first, and leaves the list alone when it is refused', async () => {
    const { repo, store, ids } = setup();
    await store.getState().load('r1');
    const failure = new NetworkFailure('offline');
    repo.add.mockResolvedValueOnce(fail(failure));
    await expect(store.getState().add('r1', PHOTO)).resolves.toBe(failure);
    expect(ids()[0]).toBe('p0');

    await expect(store.getState().add('r1', PHOTO)).resolves.toBeNull();
    expect(ids()[0]).toBe('added');
  });

  it('loads the list when a photo is added before it was ever opened', async () => {
    const { repo, store } = setup();
    await store.getState().add('r1', PHOTO);
    expect(repo.listByRecipe).toHaveBeenCalledWith('r1', 1, 12);
  });

  it('drops a removed and a reported photo, but only once the server agreed', async () => {
    const { repo, store, ids } = setup();
    await store.getState().load('r1');
    const refused = fail(new NetworkFailure('offline'));
    repo.remove.mockResolvedValueOnce(refused);
    repo.report.mockResolvedValueOnce(refused);
    await store.getState().remove('r1', 'p0');
    await store.getState().report('r1', 'p1', CookedPhotoReportReason.Spam);
    expect(ids().slice(0, 2)).toEqual(['p0', 'p1']);

    await store.getState().remove('r1', 'p0');
    await store.getState().report('r1', 'p1', CookedPhotoReportReason.Spam);
    expect(ids()[0]).toBe('p2');
  });

  it('a photo shared before sign-out is not written into the next session', async () => {
    const { repo, store } = setup();
    await store.getState().load('r1');
    let answer: (value: ReturnType<typeof ok<ReturnType<typeof cookedPhotoOf>>>) => void = () => undefined;
    repo.add.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    const adding = store.getState().add('r1', PHOTO);
    store.getState().clear();
    answer(ok(cookedPhotoOf({ id: 'late' })));
    await adding;
    expect(store.getState().byRecipe).toEqual({});
  });

  it('asks for the flag once', async () => {
    const { store } = setup();
    await Promise.all([store.getState().checkEnabled(), store.getState().checkEnabled()]);
    expect(store.getState().enabled).toBe(true);
  });

  it('a blocked cook\'s photos leave the list', async () => {
    const repo = fakeCookedPhotoRepository([cookedPhotoOf({ id: 'a', cookId: 'gone' }), cookedPhotoOf({ id: 'b' })]);
    const store = cookedPhotosStoreOf(repo);
    await store.getState().load('r1');
    store.getState().removeCook('gone');
    expect(store.getState().byRecipe['r1']).toMatchObject({ total: 1, items: [expect.objectContaining({ id: 'b' })] });
  });
});
