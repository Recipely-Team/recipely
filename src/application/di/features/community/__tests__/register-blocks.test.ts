import type { Container } from '@core/di/container';
import { registerBlocks } from '@application/di/features/community/register-blocks';
import { fakeBlockRepository } from '@application/__fixtures__/fake-block-repository';

/** A block must reach every list already on screen, or the person stays visible until a reload. */
const setup = () => {
  const actions = { removeAuthor: jest.fn(), clear: jest.fn(), removeCook: jest.fn(), applyBlock: jest.fn() };
  const holder = { getState: () => actions };
  const { blocksStore } = registerBlocks(
    { resolve: () => fakeBlockRepository() } as unknown as Container,
    { commentsStore: holder, cookedPhotosStore: holder, creatorProfileStore: holder } as unknown as Parameters<typeof registerBlocks>[1],
  );
  return { actions, blocksStore };
};

describe('registerBlocks', () => {
  it('a blocked person leaves loaded comments, photos and their open page', async () => {
    const { actions, blocksStore } = setup();
    await blocksStore.getState().block('u-1');
    expect(actions.removeAuthor).toHaveBeenCalledWith('u-1');
    expect(actions.removeCook).toHaveBeenCalledWith('u-1');
    expect(actions.applyBlock).toHaveBeenCalledWith('u-1', true);
    expect(actions.clear).not.toHaveBeenCalled();
  });

  it('unblocking drops the threads that left them out, so they are read again', async () => {
    const { actions, blocksStore } = setup();
    await blocksStore.getState().unblock('u-1');
    expect(actions.clear).toHaveBeenCalledTimes(1);
    expect(actions.applyBlock).toHaveBeenCalledWith('u-1', false);
  });
});
