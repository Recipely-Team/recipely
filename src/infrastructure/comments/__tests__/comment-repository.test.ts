import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { CommentEntity } from '@domain/comments/comment-entity';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import type { CommentDto } from '@infrastructure/comments/dtos/comment-dto';
import { CommentRepository } from '@infrastructure/comments/comment-repository';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';
import type { PageDto } from '@infrastructure/network/paging/page-dto';

const validDto: CommentDto = {
  id: 'c1',
  body: 'Looks delicious!',
  moderationStatus: 'approved',
  recipeId: 'recipe-3',
  authorId: 'author-9',
  authorDisplayName: 'Ada Lovelace',
  authorPhotoUrl: 'https://cdn.recipely.io/avatars/ada.webp',
  createdAt: '2026-05-11T12:00:00.000Z',
  updatedAt: '2026-05-11T12:00:00.000Z',
  likeCount: 7,
  likedByMe: true,
};

interface RequestCall {
  method?: string;
  url?: string;
  data?: unknown;
  params?: unknown;
}

const makeHttp = (
  result: Result<unknown, unknown>,
): { http: AxiosHttpClient; calls: RequestCall[] } => {
  const calls: RequestCall[] = [];
  const stub = withHttpVerbs(jest.fn((config: RequestCall) => {
      calls.push(config);
      return Promise.resolve(result);
    }));
  return { http: stub, calls };
};

const makePageDto = (items: CommentDto[]): PageDto<CommentDto> => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 20,
});

describe('CommentRepository.like', () => {
  it('issues POST to the comment like endpoint and returns ok on success', async () => {
    const { http, calls } = makeHttp(ok(undefined));
    const repo = new CommentRepository(http);

    const r = await repo.like('recipe-3', 'comment-7');

    expect(r.ok).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.method).toBe('POST');
    expect(calls[0]!.url).toBe('/recipes/recipe-3/comments/comment-7/like');
  });

  it('propagates the AxiosHttpClient failure unchanged', async () => {
    const failure = new NetworkFailure('offline');
    const { http } = makeHttp(fail(failure));
    const repo = new CommentRepository(http);

    const r = await repo.like('recipe-3', 'comment-7');

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.failure).toBe(failure);
  });

  it('encodes recipe and comment ids in the URL', async () => {
    const { http, calls } = makeHttp(ok(undefined));
    const repo = new CommentRepository(http);

    await repo.like('recipe/3 a', 'comment#7');

    expect(calls[0]!.url).toBe('/recipes/recipe%2F3%20a/comments/comment%237/like');
  });
});

describe('CommentRepository.unlike', () => {
  it('issues DELETE to the comment like endpoint and returns ok on success', async () => {
    const { http, calls } = makeHttp(ok(undefined));
    const repo = new CommentRepository(http);

    const r = await repo.unlike('recipe-3', 'comment-7');

    expect(r.ok).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.method).toBe('DELETE');
    expect(calls[0]!.url).toBe('/recipes/recipe-3/comments/comment-7/like');
  });

  it('propagates the AxiosHttpClient failure unchanged', async () => {
    const failure = new NetworkFailure('offline');
    const { http } = makeHttp(fail(failure));
    const repo = new CommentRepository(http);

    const r = await repo.unlike('recipe-3', 'comment-7');

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.failure).toBe(failure);
  });
});

describe('CommentRepository.listByRecipe — like mapping', () => {
  // One comment with an empty body used to fail the page and blank the whole thread.
  it('skips an unreadable comment and keeps the rest of the thread', async () => {
    const { http } = makeHttp(ok(makePageDto([validDto, { ...validDto, id: 'c-empty', body: '' }])));
    const repo = new CommentRepository(http);

    const r = await repo.listByRecipe('recipe-3', 1, 20);

    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.items.map(({ comment }) => comment.id)).toEqual([validDto.id]);
  });

  it('maps likeCount and likedByMe from the DTO', async () => {
    const { http } = makeHttp(ok(makePageDto([validDto])));
    const repo = new CommentRepository(http);

    const r = await repo.listByRecipe('recipe-3', 1, 20);

    expect(r.ok).toBe(true);
    if (r.ok) {
      const { comment, likedByMe } = r.value.items[0]!;
      expect(comment).toBeInstanceOf(CommentEntity);
      expect(comment.likeCount).toBe(7);
      expect(likedByMe).toBe(true);
    }
  });

  it('defaults likeCount to 0 and likedByMe to false when the DTO omits them', async () => {
    const partial = { ...validDto } as Partial<CommentDto>;
    delete partial.likeCount;
    delete partial.likedByMe;
    const { http } = makeHttp(ok(makePageDto([partial as CommentDto])));
    const repo = new CommentRepository(http);

    const r = await repo.listByRecipe('recipe-3', 1, 20);

    expect(r.ok).toBe(true);
    if (r.ok) {
      const { comment, likedByMe } = r.value.items[0]!;
      expect(comment.likeCount).toBe(0);
      expect(likedByMe).toBe(false);
    }
  });

  it('encodes the recipe id in the list URL', async () => {
    const { http, calls } = makeHttp(ok(makePageDto([])));
    const repo = new CommentRepository(http);

    await repo.listByRecipe('recipe/3 a', 1, 20);

    expect(calls[0]!.url).toBe('/recipes/recipe%2F3%20a/comments');
  });

  it('reports a comment with the reason the backend reads', async () => {
    const { http, calls } = makeHttp(ok(undefined));
    const result = await new CommentRepository(http).report('r/1', 'c/1', 'harassment');
    expect(result.ok).toBe(true);
    expect(calls[0]).toMatchObject({ method: 'POST', url: '/recipes/r%2F1/comments/c%2F1/report', data: { reason: 'harassment' } });
  });
});

describe('CommentRepository failures and writes', () => {
  const offline = fail(new NetworkFailure('offline'));

  it('adds a comment and answers it as an entity', async () => {
    const { http, calls } = makeHttp(ok(validDto));

    const r = await new CommentRepository(http).add('recipe-3', 'Çok güzel');

    expect(calls[0]).toMatchObject({ method: 'POST', data: { body: 'Çok güzel' } });
    expect(r.ok && r.value.id).toBe('c1');
  });

  it('removes a comment', async () => {
    const { http, calls } = makeHttp(ok(undefined));

    expect((await new CommentRepository(http).remove('recipe-3', 'c1')).ok).toBe(true);
    expect(calls[0]?.method).toBe('DELETE');
  });

  it('reports a comment with the reason', async () => {
    const { http, calls } = makeHttp(ok(undefined));

    expect((await new CommentRepository(http).report('recipe-3', 'c1', 'spam' as never)).ok).toBe(true);
    expect(calls[0]?.data).toEqual({ reason: 'spam' });
  });

  it.each([
    ['listByRecipe', (r: CommentRepository) => r.listByRecipe('recipe-3', 1, 20)],
    ['add', (r: CommentRepository) => r.add('recipe-3', 'x')],
    ['remove', (r: CommentRepository) => r.remove('recipe-3', 'c1')],
    ['report', (r: CommentRepository) => r.report('recipe-3', 'c1', 'spam' as never)],
    ['like', (r: CommentRepository) => r.like('recipe-3', 'c1')],
    ['unlike', (r: CommentRepository) => r.unlike('recipe-3', 'c1')],
  ])('%s passes the network failure through', async (_name, call) => {
    const { http } = makeHttp(offline);

    const result = await call(new CommentRepository(http));

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });

  it('refuses to add a comment the server answers with no author', async () => {
    const { http } = makeHttp(ok({ ...validDto, authorId: '' }));

    expect((await new CommentRepository(http).add('recipe-3', 'x')).ok).toBe(false);
  });
});
