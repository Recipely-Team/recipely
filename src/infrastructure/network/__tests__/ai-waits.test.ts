/**
 * Publishing went public on the server while the app, which had hung up after ten seconds,
 * still said "Only you can see this recipe".
 *
 * The backend answers these only after asking a model, and a slow provider plus its fallback
 * take up to a minute and a half. A request missing here gives up on work that succeeds.
 */
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import { AI_REQUEST_TIMEOUT_MS } from '@infrastructure/constants/api/api-timeouts';
import { CommentRepository } from '@infrastructure/comments/comment-repository';
import { CookedPhotoRepository } from '@infrastructure/cooked-photos/cooked-photo-repository';
import { FridgeRepository } from '@infrastructure/fridge/fridge-repository';
import { FoodDiaryRepository } from '@infrastructure/diary/food-diary-repository';
import { RecipeRepository } from '@infrastructure/recipes/recipe-repository';

jest.mock('@infrastructure/network/upload/append-file-part', () => ({ appendFilePart: jest.fn(async () => undefined) }));

const photo = { uri: 'file:///a.jpg', fileName: 'a.jpg', mimeType: 'image/jpeg' };

/** The wait each call asked for: `{ timeout }` on a plain request, the fourth argument on an upload. */
const waitOf = async (call: (http: AxiosHttpClient) => Promise<unknown>): Promise<unknown> => {
  let wait: unknown = 'the default';
  const refused = { ok: false, failure: {} };
  const http = {
    post: async (_url: string, _body: unknown, config?: { timeout?: number }) => {
      wait = config?.timeout ?? wait;
      return refused;
    },
    uploadMultipart: async (_url: string, _form: unknown, _onProgress: unknown, timeout?: number) => {
      wait = timeout ?? wait;
      return refused;
    },
  } as unknown as AxiosHttpClient;
  await call(http);
  return wait;
};

it.each<readonly [string, (http: AxiosHttpClient) => Promise<unknown>]>([
  ['publishing a recipe', (http) => new RecipeRepository(http).publishRecipe('r1')],
  ['generating a recipe', (http) => new RecipeRepository(http).generateRecipe('soup')],
  ['refining a recipe', (http) => new RecipeRepository(http).refineRecipe({} as never, 'spicier', [])],
  ['adding a photo to a recipe', (http) => new RecipeRepository(http).addRecipePhoto('r1', photo.uri, photo.fileName, photo.mimeType)],
  ['posting a comment', (http) => new CommentRepository(http).add('r1', 'Lovely')],
  ['posting a cooked photo', (http) => new CookedPhotoRepository(http).add('r1', photo as never)],
  ['reading a meal', (http) => new FoodDiaryRepository(http).parseMeal({ text: 'two eggs' } as never)],
  ['fridge ideas', (http) => new FridgeRepository(http).suggestIdeas({ ingredients: ['egg'], maxMinutes: null, diet: 'NONE', servings: 2, exclude: [], locale: null } as never)],
])('%s waits as long as the AI behind it may take', async (_what, call) => {
  expect(await waitOf(call)).toBe(AI_REQUEST_TIMEOUT_MS);
});
