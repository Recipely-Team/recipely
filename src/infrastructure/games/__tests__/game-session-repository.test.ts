import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { GameSessionRepository } from '@infrastructure/games/game-session-repository';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';

const setup = (answer: unknown) => {
  const request = jest.fn(async (_config: unknown) => answer);
  return { repo: new GameSessionRepository(withHttpVerbs(request) as unknown as AxiosHttpClient), request };
};

describe('GameSessionRepository.open', () => {
  it('opens a session for the game, URL-encoding its id, and keeps only the token and its lifetime', async () => {
    const { repo, request } = setup(ok({ token: 'tok', expiresIn: 600, playerId: 'p1' }));

    const result = await repo.open('tiny diner/1');

    expect(result).toEqual(ok({ token: 'tok', expiresIn: 600 }));
    expect(JSON.stringify(request.mock.calls)).toContain('/games/tiny%20diner%2F1/session');
  });

  it('passes the failure through when the server refuses', async () => {
    const failure = new NetworkFailure('offline');
    const { repo } = setup(fail(failure));

    await expect(repo.open('tiny-diner')).resolves.toEqual(fail(failure));
  });
});
