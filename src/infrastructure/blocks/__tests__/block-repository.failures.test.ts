import { NetworkFailure } from '@core/failure';
import { BlockRepository } from '@infrastructure/blocks/block-repository';
import { failingHttp } from '@infrastructure/network/http/__fixtures__/failing-http';

describe('BlockRepository when the request fails', () => {
  it.each([
    ['list', (r: BlockRepository) => r.list(1, 20)],
    ['block', (r: BlockRepository) => r.block('u-1')],
    ['unblock', (r: BlockRepository) => r.unblock('u-1')],
  ])('%s hands the failure to the caller, so the screen can say the block did not happen', async (_name, call) => {
    const result = await call(new BlockRepository(failingHttp()));

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });
});
