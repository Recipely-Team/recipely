import { fail, ok } from '@shared-kernel/core';
import { NetworkFailure } from '@core/failure';
import { CookedPhotoReportReason } from '@domain/cooked-photos/cooked-photo-report-reason';
import { CookedPhotoRepository } from '@infrastructure/cooked-photos/cooked-photo-repository';
import type { CookedPhotoDto } from '@infrastructure/cooked-photos/dtos/cooked-photo-dto';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';

const dto: CookedPhotoDto = {
  id: 'p1',
  url: 'https://cdn.example.test/p1.jpg',
  recipeId: 'r/1',
  cookId: 'c1',
  cookDisplayName: 'Elif K.',
  cookPhotoUrl: null,
  createdAt: '2026-12-16T10:00:00.000Z',
};

const setup = (answer: unknown) => {
  const request = jest.fn(async () => answer);
  const uploadMultipart = jest.fn(async (_url: string, _form: FormData) => answer);
  const http = Object.assign(withHttpVerbs(request), { uploadMultipart }) as unknown as AxiosHttpClient;
  return { repo: new CookedPhotoRepository(http), request, uploadMultipart };
};

describe('CookedPhotoRepository', () => {
  it('asks for the requested page and reads the envelope', async () => {
    const { repo, request } = setup(ok({ items: [dto, { ...dto, id: '' }], total: 30, page: 2, pageSize: 12 }));
    const result = await repo.listByRecipe('r/1', 2, 12);

    expect(request).toHaveBeenCalledWith(expect.objectContaining({ url: '/recipes/r%2F1/cooked-photos', params: { page: 2, pageSize: 12 } }));
    if (!result.ok) throw new Error('expected a page');
    expect(result.value).toMatchObject({ total: 30, page: 2, hasMore: true });
    expect(result.value.items.map((photo) => photo.id)).toEqual(['p1']);
    expect(result.value.items[0]!.createdAt).toEqual(new Date(dto.createdAt));
  });

  it('sends the picture in the field the backend reads', async () => {
    const append = jest.spyOn(FormData.prototype, 'append');
    const { repo, uploadMultipart } = setup(ok(dto));
    const result = await repo.add('r1', { uri: 'file:///dish.jpg', fileName: 'dish.jpg', mimeType: 'image/jpeg' });

    expect(uploadMultipart).toHaveBeenCalledWith('/recipes/r1/cooked-photos', expect.any(FormData), undefined, expect.any(Number));
    expect(append.mock.calls[0]![0]).toBe('photo');
    expect(result.ok && result.value.id).toBe('p1');
    append.mockRestore();
  });

  it('removes a photo and reports one with its reason', async () => {
    const { repo, request } = setup(ok(undefined));
    expect((await repo.remove('r1', 'p1')).ok).toBe(true);
    expect((await repo.report('r1', 'p1', CookedPhotoReportReason.StolenPhoto)).ok).toBe(true);

    expect(request).toHaveBeenNthCalledWith(1, expect.objectContaining({ method: 'DELETE', url: '/recipes/r1/cooked-photos/p1' }));
    expect(request).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ method: 'POST', url: '/recipes/r1/cooked-photos/p1/report', data: { reason: 'stolen_photo' } }),
    );
  });

  it('hands every failure back', async () => {
    const failure = fail(new NetworkFailure('offline'));
    const { repo } = setup(failure);
    const photo = { uri: 'file:///dish.jpg', fileName: 'dish.jpg', mimeType: 'image/jpeg' };
    await expect(repo.listByRecipe('r1', 1, 12)).resolves.toEqual(failure);
    await expect(repo.add('r1', photo)).resolves.toEqual(failure);
    await expect(repo.remove('r1', 'p1')).resolves.toEqual(failure);
    await expect(repo.report('r1', 'p1', CookedPhotoReportReason.Spam)).resolves.toEqual(failure);
  });
});
