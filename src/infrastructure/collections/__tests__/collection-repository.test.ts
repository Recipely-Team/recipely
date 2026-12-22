import { ConflictFailure, ErrorMessageKey } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { CollectionName } from '@domain/collections/collection-name';
import { Difficulty } from '@domain/recipes/difficulty';
import { CuisineKey } from '@domain/recipes/taxonomy/cuisine-key';
import { RecipeCategory } from '@domain/recipes/taxonomy/recipe-category';
import { CollectionRepository } from '@infrastructure/collections/collection-repository';
import type { CollectionDto } from '@infrastructure/collections/dtos/collection-dto';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import type { RecipeListItemDto } from '@infrastructure/recipes/dtos/recipe-list-item-dto';

const dto = (overrides: Partial<CollectionDto> = {}): CollectionDto => ({
  id: 'c-1', name: 'Weeknight', recipeCount: 2, covers: ['a.jpg'], createdAt: '2026-12-20T10:00:00.000Z', ...overrides,
});

const recipe = (id: string): RecipeListItemDto => ({
  id, name: `Recipe ${id}`, image: '', cuisine: CuisineKey.Italian, category: RecipeCategory.Dinner, difficulty: Difficulty.Easy,
  totalTimeMinutes: 15, rating: 4, moderationStatus: 'approved', likeCount: 0, likedByMe: false, commentCount: 0, viewCount: 0,
});

const cleaned = (raw: string): CollectionName => {
  const name = CollectionName.create(raw);
  if (!name.ok) throw new Error(name.failure.message);
  return name.value;
};

const setup = (answer: unknown) => {
  const request = jest.fn(async (_config: unknown) => answer);
  return { repo: new CollectionRepository(withHttpVerbs(request) as unknown as AxiosHttpClient), request };
};

describe('CollectionRepository', () => {
  it('asks for the requested page without a recipeId and reads the envelope, dropping unreadable rows', async () => {
    const { repo, request } = setup(ok({ items: [dto(), dto({ id: 'c-2', name: '' })], total: 41, page: 2, pageSize: 20 }));
    const result = await repo.list(2, 20);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', url: '/me/collections', params: { page: 2, pageSize: 20 } }));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toMatchObject({ total: 41, page: 2, hasMore: true });
      expect(result.value.items.map((c) => c.id)).toEqual(['c-1']);
      expect(result.value.items[0]!.createdAt.toISOString()).toBe('2026-12-20T10:00:00.000Z');
    }
  });

  it('asks the Save to rows about the recipe and reads a missing hasRecipe as not holding it', async () => {
    const { repo, request } = setup(ok({ items: [dto({ hasRecipe: true }), dto({ id: 'c-2' })], total: 2, page: 1, pageSize: 20 }));
    const result = await repo.listChoices('r-9', 1, 20);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ url: '/me/collections', params: { page: 1, pageSize: 20, recipeId: 'r-9' } }));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.items.map((c) => [c.collection.id, c.holdsRecipe])).toEqual([['c-1', true], ['c-2', false]]);
  });

  it('reads one collection from its encoded route', async () => {
    const { repo, request } = setup(ok(dto({ id: 'c/1' })));
    const result = await repo.get('c/1');
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', url: '/me/collections/c%2F1' }));
    expect(result.ok && result.value.id).toBe('c/1');
  });

  it('creates with POST and the cleaned name as the body', async () => {
    const { repo, request } = setup(ok(dto({ name: 'Sunday baking' })));
    const result = await repo.create(cleaned('  Sunday   baking '));
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', url: '/me/collections', data: { name: 'Sunday baking' } }));
    expect(result.ok && result.value.name).toBe('Sunday baking');
  });

  it('renames with PATCH on the encoded route and the cleaned name as the body', async () => {
    const { repo, request } = setup(ok(dto({ id: 'c/1', name: 'Soups' })));
    await repo.rename('c/1', cleaned(' Soups '));
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'PATCH', url: '/me/collections/c%2F1', data: { name: 'Soups' } }));
  });

  it('deletes with DELETE on the encoded route', async () => {
    const { repo, request } = setup(ok(undefined));
    expect((await repo.delete('c/1')).ok).toBe(true);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'DELETE', url: '/me/collections/c%2F1' }));
  });

  it('files a recipe with PUT and takes it out with DELETE, both ids encoded', async () => {
    const { repo, request } = setup(ok(undefined));
    expect((await repo.addRecipe('c/1', 'r 2')).ok).toBe(true);
    expect((await repo.removeRecipe('c/1', 'r 2')).ok).toBe(true);
    expect(request).toHaveBeenNthCalledWith(1, expect.objectContaining({ method: 'PUT', url: '/me/collections/c%2F1/recipes/r%202' }));
    expect(request).toHaveBeenNthCalledWith(2, expect.objectContaining({ method: 'DELETE', url: '/me/collections/c%2F1/recipes/r%202' }));
  });

  it('asks for the requested page of a collection\'s recipes', async () => {
    const { repo, request } = setup(ok({ items: [recipe('r-1'), recipe('r-2')], total: 22, page: 2, pageSize: 20 }));
    const result = await repo.listRecipes('c/1', 2, 20);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', url: '/me/collections/c%2F1/recipes', params: { page: 2, pageSize: 20 } }));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.items.map((r) => r.id)).toEqual(['r-1', 'r-2']);
      expect(result.value.hasMore).toBe(false);
    }
  });

  it('passes a server refusal through untouched', async () => {
    const taken = new ConflictFailure('taken', 'name', ErrorMessageKey.collectionNameTaken);
    const { repo } = setup(fail(taken));
    expect(await repo.create(cleaned('Soups'))).toEqual(fail(taken));
    expect(await repo.list(1, 20)).toEqual(fail(taken));
    expect(await repo.addRecipe('c-1', 'r-1')).toEqual(fail(taken));
  });
});
