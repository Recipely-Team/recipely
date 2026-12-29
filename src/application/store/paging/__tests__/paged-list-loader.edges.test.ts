import { PagedListLoader } from '@application/store/paging/paged-list-loader';
import type { PagedList } from '@application/store/paging/paged-list';
import { NetworkFailure, type Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import { fail, ok } from '@core/result/result-helpers';
import type { Page } from '@domain/common/page';

interface Row {
  id: string;
}

const pageOf = (page: number, ids: string[], total: number, pageSize = 2): Result<Page<Row>, Failure> =>
  ok({ items: ids.map((id) => ({ id })), total, page, pageSize, hasMore: page * pageSize < total });

const makeLoader = () => {
  let list: PagedList<Row> = { status: 'idle' };
  const loader = new PagedListLoader<Row>(() => list, (next) => { list = next; }, (row) => row.id);
  return { loader, read: () => list, force: (next: PagedList<Row>) => { list = next; } };
};

const deferred = <T>() => {
  let settle: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => { settle = resolve; });
  return { promise, settle };
};

describe('PagedListLoader: edges', () => {
  it('asks for the page after the loaded one when the server never reported a page size', async () => {
    const { loader, read } = makeLoader();
    const fetch = jest.fn().mockResolvedValueOnce(pageOf(1, ['a'], 5, 0)).mockResolvedValueOnce(pageOf(2, ['b'], 5, 0));
    await loader.load(fetch);

    await loader.loadMore();

    expect(fetch).toHaveBeenLastCalledWith(2);
    expect(read().status).toBe('loaded');
  });

  it('drops a next page that lands after the list was reset', async () => {
    const { loader, read } = makeLoader();
    const fetch = jest.fn().mockResolvedValueOnce(pageOf(1, ['a', 'b'], 6));
    await loader.load(fetch);
    const next = deferred<Result<Page<Row>, Failure>>();
    fetch.mockReturnValueOnce(next.promise);

    const more = loader.loadMore();
    loader.reset();
    next.settle(pageOf(2, ['c', 'd'], 6));
    await more;

    expect(read().status).toBe('idle');
  });

  it('drops a next page that lands when the list is no longer loaded', async () => {
    const { loader, read, force } = makeLoader();
    const first = jest.fn().mockResolvedValueOnce(pageOf(1, ['a', 'b'], 6));
    await loader.load(first);
    const next = deferred<Result<Page<Row>, Failure>>();
    first.mockReturnValueOnce(next.promise);

    const more = loader.loadMore();
    force({ status: 'loading' });
    next.settle(pageOf(2, ['c', 'd'], 6));
    await more;

    expect(read().status).toBe('loading');
  });

  it('keeps the rows and says why when the next page cannot be read', async () => {
    const { loader, read } = makeLoader();
    const fetch = jest.fn().mockResolvedValueOnce(pageOf(1, ['a', 'b'], 6)).mockResolvedValueOnce(fail(new NetworkFailure('offline')));
    await loader.load(fetch);

    await loader.loadMore();

    const list = read();
    expect(list.status === 'loaded' && [list.items.length, list.isLoadingMore, list.moreFailure instanceof NetworkFailure]).toEqual([2, false, true]);
  });

  it('keeps the rows when a refresh of a loaded list fails', async () => {
    const { loader, read } = makeLoader();
    await loader.load(() => Promise.resolve(pageOf(1, ['a', 'b'], 2)));

    const failure = await loader.refresh(() => Promise.resolve(fail(new NetworkFailure('offline'))));

    expect(failure).toBeInstanceOf(NetworkFailure);
    const list = read();
    expect(list.status === 'loaded' && list.items.length).toBe(2);
  });

  it('answers null for a refresh that was overtaken by a reset', async () => {
    const { loader } = makeLoader();
    await loader.load(() => Promise.resolve(pageOf(1, ['a', 'b'], 2)));
    const slow = deferred<Result<Page<Row>, Failure>>();

    const refreshing = loader.refresh(() => slow.promise);
    loader.reset();
    slow.settle(fail(new NetworkFailure('offline')));

    expect(await refreshing).toBeNull();
  });

  it('answers null and loads from scratch when a refresh finds nothing loaded', async () => {
    const { loader, read } = makeLoader();

    expect(await loader.refresh(() => Promise.resolve(pageOf(1, ['a'], 1)))).toBeNull();
    expect(read().status).toBe('loaded');
  });

  it('leaves a list that is not loaded alone when a refresh fails after it changed state', async () => {
    const { loader, read, force } = makeLoader();
    await loader.load(() => Promise.resolve(pageOf(1, ['a', 'b'], 2)));
    const slow = deferred<Result<Page<Row>, Failure>>();

    const refreshing = loader.refresh(() => slow.promise);
    force({ status: 'loading' });
    slow.settle(fail(new NetworkFailure('offline')));

    expect(await refreshing).toBeInstanceOf(NetworkFailure);
    expect(read().status).toBe('loading');
  });

  it('does nothing when asked to remove, rewrite or upsert before a list loads', () => {
    const { loader, read } = makeLoader();

    loader.removeItem('a');
    loader.removeWhere(() => true);
    loader.rewriteItems((items) => items);
    loader.upsertItem({ id: 'a' });

    expect(read().status).toBe('idle');
  });
});
