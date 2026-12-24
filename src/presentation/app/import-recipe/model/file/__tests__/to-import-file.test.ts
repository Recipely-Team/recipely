import { ImportFileMimeType } from '@domain/recipes/import-file/import-file-mime-type';
import { toImportFile } from '@presentation/app/import-recipe/model/file/to-import-file';

const fileOf = (name: string, type: string, content = 'x'): File => new File([content], name, { type });

describe('toImportFile', () => {
  const originalCreate = URL.createObjectURL;

  beforeEach(() => {
    URL.createObjectURL = jest.fn(() => 'blob:page-1');
  });

  afterEach(() => {
    URL.createObjectURL = originalCreate;
  });

  it('carries the name, size and address of a picked page', () => {
    const page = toImportFile(fileOf('tarif.png', 'image/png', 'abcd'));

    expect(page).toEqual({ uri: 'blob:page-1', fileName: 'tarif.png', mimeType: 'image/png', sizeBytes: 4 });
  });

  it('reads a HEIC photo the browser left untyped from its extension', () => {
    expect(toImportFile(fileOf('IMG_0001.HEIC', '')).mimeType).toBe(ImportFileMimeType.Heic);
  });

  it('reads a PDF the browser left untyped from its extension', () => {
    expect(toImportFile(fileOf('tarif.pdf', '')).mimeType).toBe(ImportFileMimeType.Pdf);
  });

  it('keeps an empty type for a name with an extension nobody knows, so the batch refuses it', () => {
    expect(toImportFile(fileOf('notes.docx', '')).mimeType).toBe('');
  });

  it('keeps an empty type for a name with no extension at all', () => {
    expect(toImportFile(fileOf('tarif', '')).mimeType).toBe('');
  });

  it('trusts the type the browser gave over the extension', () => {
    expect(toImportFile(fileOf('photo.pdf', 'image/jpeg')).mimeType).toBe('image/jpeg');
  });
});
