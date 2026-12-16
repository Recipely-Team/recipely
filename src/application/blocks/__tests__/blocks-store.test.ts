import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { loadedItems } from '@application/store/paging/loaded-items';
import { StoreStatus } from '@application/store/store-status';
import { blocksStoreOf } from '@application/__fixtures__/blocks-store-of';
import { fakeBlockRepository } from '@application/__fixtures__/fake-block-repository';
import { blockedPersonOf } from '@domain/blocks/__fixtures__/blocked-person-of';

const people = (count: number) => Array.from({ length: count }, (_, i) => blockedPersonOf({ id: `u-${i}` }));

const setup = (count = 25) => {
  const repo = fakeBlockRepository(people(count));
  const onChanged = jest.fn();
  return { repo, onChanged, store: blocksStoreOf(repo, onChanged) };
};

describe('blocks store', () => {
  it('pages the list', async () => {
    const { store } = setup();
    await store.getState().load();
    await store.getState().loadMore();
    expect(loadedItems(store.getState().people)).toHaveLength(25);
  });

  it('a refused block changes nothing and says why', async () => {
    const { repo, store, onChanged } = setup();
    const offline = new NetworkFailure('offline');
    repo.block.mockResolvedValueOnce(fail(offline));
    expect(await store.getState().block('u-9')).toBe(offline);
    expect(onChanged).not.toHaveBeenCalled();
    expect(store.getState().changes).toBe(0);
  });

  it('an unblocked person leaves the list, and lists that hid them are told', async () => {
    const { store, onChanged } = setup(2);
    await store.getState().load();
    expect(await store.getState().unblock('u-0')).toBeNull();
    expect(loadedItems(store.getState().people).map((p) => p.id)).toEqual(['u-1']);
    expect(onChanged).toHaveBeenCalledWith('u-0', false);
    expect(store.getState().changes).toBe(1);
  });

  it('a block answered after sign-out does not touch the next session', async () => {
    const { repo, store, onChanged } = setup();
    let answer: (value: ReturnType<typeof ok<void>>) => void = () => undefined;
    repo.block.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    const blocking = store.getState().block('u-9');
    store.getState().clear();
    answer(ok(undefined));
    expect(await blocking).toBeNull();
    expect(onChanged).not.toHaveBeenCalled();
    expect(store.getState().people).toEqual({ status: StoreStatus.Idle });
  });
});
