/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@infrastructure/network/upload/append-file-part', () => ({
  appendFilePart: jest.fn(async (formData: FormData, field: string, part: { fileName: string }) => {
    formData.append(field, part.fileName);
  }),
}));

import { toFridgeScanForm } from '@infrastructure/fridge/write/to-fridge-scan-form';

const photo = (fileName: string) => ({ uri: `file:///tmp/${fileName}`, fileName, mimeType: 'image/jpeg' });

describe('toFridgeScanForm', () => {
  it('sends every photo under photos, in order, and nothing else when there is no locale and no note', async () => {
    const form = await toFridgeScanForm({ photos: [photo('top.jpg'), photo('door.jpg')], locale: null, note: null });

    expect(form.getAll('photos')).toEqual(['top.jpg', 'door.jpg']);
    expect([form.get('locale'), form.get('note')]).toEqual([null, null]);
  });

  it('carries the language the ingredients should come back in, and the user’s note', async () => {
    const form = await toFridgeScanForm({ photos: [photo('top.jpg')], locale: 'tr', note: 'sadece üst raf' });

    expect([form.get('locale'), form.get('note')]).toEqual(['tr', 'sadece üst raf']);
  });
});
