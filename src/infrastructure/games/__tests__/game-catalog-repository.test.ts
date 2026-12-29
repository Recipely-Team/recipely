import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { ApiRoutes } from '@infrastructure/constants/api/api-routes';
import { GameCatalogRepository } from '@infrastructure/games/game-catalog-repository';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';

const repoAnswering = (value: ReturnType<AxiosHttpClient['get']>) => {
  const get = jest.fn().mockReturnValue(value);
  return { repo: new GameCatalogRepository({ get } as unknown as AxiosHttpClient), get };
};
const row = { id: 'kitchen-dash', url: 'https://recipely-kitchen-dash.pages.dev', orientation: 'landscape', coverUrl: 'https://recipely-kitchen-dash.pages.dev/cover.jpg', name: 'Kitchen Dash', blurb: 'Run.', kind: 'Platformer' };

describe('GameCatalogRepository', () => {
  it('reads the live games from GET /games', async () => {
    const { repo, get } = repoAnswering(Promise.resolve(ok({ games: [row] })));
    expect(await repo.list()).toEqual(ok([row]));
    expect(get).toHaveBeenCalledWith(ApiRoutes.games.catalog);
  });

  it('drops a row that is not an https game, keeps the rest, and reads a missing orientation as portrait', async () => {
    const { repo } = repoAnswering(
      Promise.resolve(ok({ games: [{ ...row, url: 'http://evil.example' }, { ...row, id: '' }, { ...row, id: 'new-game', orientation: 'sideways' }] })),
    );
    expect(await repo.list()).toEqual(ok([{ ...row, id: 'new-game', orientation: 'portrait' }]));
  });

  it('survives a missing list and passes a network failure through', async () => {
    expect(await repoAnswering(Promise.resolve(ok({}))).repo.list()).toEqual(ok([]));
    const failure = new NetworkFailure('offline');
    expect(await repoAnswering(Promise.resolve(fail(failure))).repo.list()).toEqual(fail(failure));
  });

  it('reads a missing blurb or kind as empty text instead of dropping the game', async () => {
    const { repo } = repoAnswering(Promise.resolve(ok({ games: [{ ...row, blurb: undefined, kind: 42 }] })));

    expect(await repo.list()).toEqual(ok([{ ...row, blurb: '', kind: '' }]));
  });

  it.each([
    ['a cover that is not https', { coverUrl: 'http://cdn.example/cover.jpg' }],
    ['an empty name', { name: '' }],
    ['a missing url', { url: undefined }],
  ])('drops a game with %s', async (_name, overrides) => {
    const { repo } = repoAnswering(Promise.resolve(ok({ games: [{ ...row, ...overrides }] })));

    expect(await repo.list()).toEqual(ok([]));
  });
});
