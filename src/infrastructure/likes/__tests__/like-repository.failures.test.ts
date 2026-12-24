import { NetworkFailure } from '@core/failure';
import { LikeRepository } from '@infrastructure/likes/like-repository';
import { failingHttp } from '@infrastructure/network/http/__fixtures__/failing-http';

describe('LikeRepository when the request fails', () => {
  it.each([
    ['like', (r: LikeRepository) => r.like('r-1')],
    ['unlike', (r: LikeRepository) => r.unlike('r-1')],
    ['listLiked', (r: LikeRepository) => r.listLiked(1)],
  ])('%s hands the failure to the caller, so the heart can roll back', async (_name, call) => {
    const result = await call(new LikeRepository(failingHttp()));

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });
});
