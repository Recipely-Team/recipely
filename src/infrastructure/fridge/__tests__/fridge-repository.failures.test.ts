import { NetworkFailure } from '@core/failure';
import { FridgeDiet } from '@domain/fridge/ideas/fridge-diet';
import { FridgeRepository } from '@infrastructure/fridge/fridge-repository';
import { failingHttp } from '@infrastructure/network/http/__fixtures__/failing-http';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import { fail } from '@core/result/result-helpers';

/** A client whose every verb, and its multipart upload, answers the failure. */
const offline = (): AxiosHttpClient => ({
  ...failingHttp(),
  uploadMultipart: jest.fn(() => Promise.resolve(fail(new NetworkFailure('offline')))),
}) as unknown as AxiosHttpClient;

describe('FridgeRepository when the request fails', () => {
  it('scan hands the failure to the caller instead of an empty ingredient list', async () => {
    const result = await new FridgeRepository(offline()).scan({ photos: [], locale: 'tr', note: null });

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });

  it('suggestIdeas hands the failure to the caller instead of an empty idea list', async () => {
    const result = await new FridgeRepository(offline()).suggestIdeas({
      ingredients: ['yumurta'], maxMinutes: null, diet: FridgeDiet.None, servings: 2, exclude: [], locale: 'tr',
    });

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });
});
