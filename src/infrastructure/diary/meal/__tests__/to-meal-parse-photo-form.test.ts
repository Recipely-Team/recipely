/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@infrastructure/network/upload/append-file-part', () => ({
  appendFilePart: jest.fn(async (formData: FormData, field: string, part: { fileName: string }) => {
    formData.append(field, part.fileName);
  }),
}));

import { toMealParsePhotoForm } from '@infrastructure/diary/meal/write/to-meal-parse-photo-form';

const photo = { uri: 'file:///tmp/plate.jpg', fileName: 'plate.jpg', mimeType: 'image/jpeg' };

describe('toMealParsePhotoForm', () => {
  it('sends the photo alone when there is no locale and no note', async () => {
    const form = await toMealParsePhotoForm({ ...photo, locale: null, note: null });

    expect([form.get('photo'), form.get('locale'), form.get('note')]).toEqual(['plate.jpg', null, null]);
  });

  it('carries the locale and the user’s note so the model reads the plate in their language', async () => {
    const form = await toMealParsePhotoForm({ ...photo, locale: 'tr', note: 'yarım porsiyon' });

    expect([form.get('locale'), form.get('note')]).toEqual(['tr', 'yarım porsiyon']);
  });
});
