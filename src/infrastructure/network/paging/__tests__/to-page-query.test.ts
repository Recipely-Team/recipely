import { toPageQuery } from '@infrastructure/network/paging/to-page-query';

describe('toPageQuery', () => {
  it('asks for the first page when none is requested', () => {
    expect(toPageQuery({ pageSize: 20 })).toEqual({ page: 1, pageSize: 20 });
  });

  it('carries the requested page to the query', () => {
    expect(toPageQuery({ page: 4, pageSize: 20 })).toEqual({ page: 4, pageSize: 20 });
  });
});
