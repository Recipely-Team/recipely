import { Platform } from 'react-native';
import { appendFilePart } from '@infrastructure/network/upload/append-file-part';

const part = { uri: 'file:///tmp/foto.heic', fileName: 'fotoğraf.heic', mimeType: 'image/heic' };

describe('appendFilePart', () => {
  const realOs = Platform.OS;
  const realFetch = global.fetch;
  afterEach(() => {
    Platform.OS = realOs;
    global.fetch = realFetch;
  });

  it('appends the { uri, name, type } descriptor React Native turns into a file part', async () => {
    Platform.OS = 'ios';
    const form = new FormData();
    const append = jest.spyOn(form, 'append');

    await appendFilePart(form, 'file', part);

    expect(append).toHaveBeenCalledWith('file', { uri: part.uri, name: part.fileName, type: part.mimeType });
  });

  it('on the web fetches the blob and appends a real Blob under the file name', async () => {
    Platform.OS = 'web';
    global.fetch = jest.fn(async () => ({ blob: async () => new Blob(['x'], { type: 'image/jpeg' }) })) as unknown as typeof fetch;
    const form = new FormData();

    await appendFilePart(form, 'file', part);

    const appended = form.get('file') as File;
    expect(appended.type).toBe('image/jpeg');
    expect(appended.name).toBe(part.fileName);
  });

  it('on the web gives a typeless blob the picked type', async () => {
    Platform.OS = 'web';
    global.fetch = jest.fn(async () => ({ blob: async () => new Blob(['x']) })) as unknown as typeof fetch;
    const form = new FormData();

    await appendFilePart(form, 'file', part);

    expect((form.get('file') as File).type).toBe('image/heic');
  });
});
