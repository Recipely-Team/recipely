import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import type { RecipeDto } from '@infrastructure/recipes/dtos/recipe-dto';
import { RecipeRepository } from '@infrastructure/recipes/recipe-repository';
import { ImportFileBatch } from '@domain/recipes/import-file/import-file-batch';
import { ImportFileMimeType } from '@domain/recipes/import-file/import-file-mime-type';

interface Call { method?: string; url?: string; data?: unknown; params?: unknown }

const DTO: RecipeDto = {
  id: 'r1', name: 'Menemen', cuisine: 'TURKISH', category: 'BREAKFAST', difficulty: 'EASY', ingredients: ['2 yumurta'], instructions: ['Pişir'],
  prepTimeMinutes: 5, cookTimeMinutes: 10, servings: 2, caloriesPerServing: 200, image: '', rating: 0, tags: [], mealType: [], ownerId: 'o1',
  likeCount: 0, likedByMe: true, commentCount: 0, createdAt: '2026-09-01T00:00:00.000Z', updatedAt: '2026-09-01T00:00:00.000Z', viewCount: 0,
  isPublished: false, moderationStatus: 'unreviewed',
};

const answering = (answer: Result<unknown, unknown>) => {
  const calls: Call[] = [];
  const http = withHttpVerbs(jest.fn((config: Call) => { calls.push(config); return Promise.resolve(answer); }));
  return { repo: new RecipeRepository(http), calls };
};

const uploading = (answer: Result<unknown, unknown>) => {
  const uploads: { url: string; timeout?: number }[] = [];
  const http = {
    uploadMultipart: jest.fn((url: string, _form: FormData, onProgress?: (e: { loaded: number; total: number }) => void, timeout?: number) => {
      onProgress?.({ loaded: 1, total: 4 });
      uploads.push({ url, ...(timeout === undefined ? {} : { timeout }) });
      return Promise.resolve(answer);
    }),
  } as unknown as AxiosHttpClient;
  return { repo: new RecipeRepository(http), uploads };
};

describe('RecipeRepository.listMyRecipes', () => {
  it('asks for the requested page of my recipes', async () => {
    const { repo, calls } = answering(ok({ items: [], total: 0, page: 3, pageSize: 20, hasMore: false }));

    const result = await repo.listMyRecipes(3);

    expect(calls[0]).toMatchObject({ method: 'GET', url: '/me/recipes', params: { page: 3, pageSize: 20 } });
    expect(result.ok && result.value.page).toBe(3);
  });

  it('asks for the first page when none is given', async () => {
    const { repo, calls } = answering(ok({ items: [], total: 0, page: 1, pageSize: 20, hasMore: false }));

    await repo.listMyRecipes();

    expect(calls[0]?.params).toMatchObject({ page: 1 });
  });
});

describe('RecipeRepository.getRecipe', () => {
  it('answers the recipe with whether the viewer liked it', async () => {
    const { repo } = answering(ok(DTO));

    const result = await repo.getRecipe('r1');

    expect(result.ok && [result.value.recipe.name, result.value.likedByMe]).toEqual(['Menemen', true]);
  });

  it('treats a missing likedByMe as not liked (a guest read)', async () => {
    const { likedByMe: _omitted, ...guest } = DTO;
    const { repo } = answering(ok(guest));

    const result = await repo.getRecipe('r1');

    expect(result.ok && result.value.likedByMe).toBe(false);
  });

  it('refuses a recipe the server answers without a name', async () => {
    const { repo } = answering(ok({ ...DTO, name: '' }));

    expect((await repo.getRecipe('r1')).ok).toBe(false);
  });
});

describe('RecipeRepository media and imports', () => {
  it('uploads a photo as multipart and answers the stored media item', async () => {
    const { repo, uploads } = uploading(ok({ id: 'm1', type: 'image', url: 'https://img/1.jpg' }));

    const result = await repo.addRecipePhoto('r1', 'file:///a.jpg', 'a.jpg', 'image/jpeg');

    expect(uploads[0]?.url).toContain('r1');
    expect(result).toEqual({ ok: true, value: { id: 'm1', type: 'image', url: 'https://img/1.jpg' } });
  });

  it('answers the failure when the photo is refused', async () => {
    const { repo } = uploading(fail(new NetworkFailure('offline')));

    expect((await repo.addRecipePhoto('r1', 'file:///a.jpg', 'a.jpg', 'image/jpeg')).ok).toBe(false);
  });

  it('removes a photo of a recipe', async () => {
    const { repo, calls } = answering(ok(undefined));

    expect((await repo.removeRecipePhoto('r1', 'm1')).ok).toBe(true);
    expect(calls[0]).toMatchObject({ method: 'DELETE' });
  });

  it('removes the cover and answers the new one', async () => {
    const { repo } = answering(ok({ image: 'https://img/2.jpg', removedMediaIds: ['m1'] }));

    expect(await repo.removeRecipeCover('r1')).toEqual({ ok: true, value: { image: 'https://img/2.jpg', removedMediaIds: ['m1'] } });
  });

  it('updates a recipe and answers it', async () => {
    const { repo, calls } = answering(ok(DTO));

    const result = await repo.updateRecipe('r1', { name: 'Yeni' } as never);

    expect(calls[0]).toMatchObject({ method: 'PATCH' });
    expect(result.ok).toBe(true);
  });

  it('deletes a recipe', async () => {
    const { repo, calls } = answering(ok(undefined));

    expect((await repo.deleteRecipe('r1')).ok).toBe(true);
    expect(calls[0]).toMatchObject({ method: 'DELETE', url: '/recipes/r1' });
  });

  it('queues an import link and reads the job', async () => {
    const job = { id: 'j1', status: 'queued', draftId: null, errorKey: null, queuePosition: 2, createdAt: 'x', updatedAt: 'x' };
    const { repo, calls } = answering(ok(job));

    const queued = await repo.enqueueInstagramImport('https://instagram.com/p/x');
    const read = await repo.getImportJob('j1');

    expect(calls[0]?.data).toEqual({ url: 'https://instagram.com/p/x' });
    expect(queued.ok && queued.value.id).toBe('j1');
    expect(read.ok && read.value.queuePosition).toBe(2);
  });

  it('reads an unknown job status as still running instead of failing', async () => {
    const { repo } = answering(ok({ id: 'j1', status: 'brand_new_state', draftId: null, errorKey: null, createdAt: 'x', updatedAt: 'x' }));

    const read = await repo.getImportJob('j1');

    expect(read.ok && [read.value.status, read.value.queuePosition]).toEqual(['running', null]);
  });

  it('reads photos into a draft on the long file-import budget', async () => {
    const batch = ImportFileBatch.create([{ uri: 'file:///a.jpg', fileName: 'a.jpg', mimeType: ImportFileMimeType.Jpeg, sizeBytes: null }]);
    if (!batch.ok) throw new Error('batch');
    const { repo, uploads } = uploading(ok({ draftId: 'd1' }));

    const result = await repo.importRecipeFromFiles(batch.value, 'not');

    expect(result).toEqual({ ok: true, value: { draftId: 'd1' } });
    expect(uploads[0]?.timeout).toBeGreaterThan(60_000);
  });
});

describe('RecipeRepository.createRecipe progress', () => {
  it('reports upload progress to the caller', async () => {
    const { repo } = uploading(ok(DTO));
    const progress = jest.fn();

    await repo.createRecipe({ name: { en: 'x' }, media: [] } as never, progress);

    expect(progress).toHaveBeenCalledWith(1, 4);
  });
});

describe('RecipeRepository failures', () => {
  it.each([
    ['listActiveRecipes', (r: RecipeRepository) => r.listActiveRecipes()],
    ['listMyRecipes', (r: RecipeRepository) => r.listMyRecipes()],
    ['getRecipe', (r: RecipeRepository) => r.getRecipe('r1')],
    ['removeRecipePhoto', (r: RecipeRepository) => r.removeRecipePhoto('r1', 'm')],
    ['removeRecipeCover', (r: RecipeRepository) => r.removeRecipeCover('r1')],
    ['updateRecipe', (r: RecipeRepository) => r.updateRecipe('r1', {} as never)],
    ['deleteRecipe', (r: RecipeRepository) => r.deleteRecipe('r1')],
    ['generateRecipe', (r: RecipeRepository) => r.generateRecipe('çorba')],
    ['enqueueInstagramImport', (r: RecipeRepository) => r.enqueueInstagramImport('https://x')],
    ['getImportJob', (r: RecipeRepository) => r.getImportJob('j')],
    ['publishRecipe', (r: RecipeRepository) => r.publishRecipe('r1')],
    ['unpublishRecipe', (r: RecipeRepository) => r.unpublishRecipe('r1')],
  ])('%s passes the network failure through', async (_name, call) => {
    const { repo } = answering(fail(new NetworkFailure('offline')));

    const result = await call(repo);

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });

  it('createRecipe, importRecipeFromFiles pass the upload failure through', async () => {
    const { repo } = uploading(fail(new NetworkFailure('offline')));
    const batch = ImportFileBatch.create([{ uri: 'file:///a.jpg', fileName: 'a.jpg', mimeType: ImportFileMimeType.Jpeg, sizeBytes: null }]);
    if (!batch.ok) throw new Error('batch');

    expect((await repo.createRecipe({ name: { en: 'x' }, media: [] } as never)).ok).toBe(false);
    expect((await repo.importRecipeFromFiles(batch.value, null)).ok).toBe(false);
  });
});
