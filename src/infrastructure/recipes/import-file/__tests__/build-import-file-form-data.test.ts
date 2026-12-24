/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@infrastructure/network/upload/append-file-part', () => ({
  appendFilePart: jest.fn(async (formData: FormData, field: string, part: { fileName: string }) => {
    formData.append(field, part.fileName);
  }),
}));

import { ImportFileBatch } from '@domain/recipes/import-file/import-file-batch';
import { buildImportFileFormData } from '@infrastructure/recipes/import-file/build-import-file-form-data';

const batchOf = (...names: string[]): ImportFileBatch => {
  const batch = ImportFileBatch.create(names.map((fileName) => ({ uri: `file:///tmp/${fileName}`, fileName, mimeType: 'image/jpeg', sizeBytes: 1000 })));
  if (!batch.ok) throw new Error(batch.failure.message);
  return batch.value;
};

describe('buildImportFileFormData', () => {
  it('sends every file under the files field, in the order the user picked them', async () => {
    const form = await buildImportFileFormData(batchOf('a.jpg', 'b.jpg'));

    expect(form.getAll('files')).toEqual(['a.jpg', 'b.jpg']);
  });

  it('leaves the note out when there is none', async () => {
    const form = await buildImportFileFormData(batchOf('a.jpg'));

    expect(form.get('note')).toBeNull();
  });

  it('carries the note, in any language, when the user wrote one', async () => {
    const form = await buildImportFileFormData(batchOf('a.jpg'), 'tuzu azalt, şekersiz');

    expect(form.get('note')).toBe('tuzu azalt, şekersiz');
  });
});
