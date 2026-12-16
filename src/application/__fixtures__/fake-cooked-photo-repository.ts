import { ok } from '@core/result/result-helpers';
import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import type { CookedPhotoRepositoryInterface } from '@domain/cooked-photos/cooked-photo-repository-interface';
import { cookedPhotoOf } from '@domain/cooked-photos/__fixtures__/cooked-photo-of';

type Port = CookedPhotoRepositoryInterface;

/** A backend holding `photos`, paged as the real one is. Every method is a `jest.fn` a test can re-answer. */
export const fakeCookedPhotoRepository = (photos: readonly CookedPhotoEntity[] = []): jest.Mocked<CookedPhotoRepositoryInterface> => ({
  listByRecipe: jest.fn(async (_recipeId: string, page: number, pageSize: number) =>
    ok({
      items: photos.slice((page - 1) * pageSize, page * pageSize),
      total: photos.length,
      page,
      pageSize,
      hasMore: page * pageSize < photos.length,
    }),
  ),
  add: jest.fn<ReturnType<Port['add']>, Parameters<Port['add']>>(async () => ok(cookedPhotoOf({ id: 'added' }))),
  remove: jest.fn<ReturnType<Port['remove']>, Parameters<Port['remove']>>(async () => ok(undefined)),
  report: jest.fn<ReturnType<Port['report']>, Parameters<Port['report']>>(async () => ok(undefined)),
});
