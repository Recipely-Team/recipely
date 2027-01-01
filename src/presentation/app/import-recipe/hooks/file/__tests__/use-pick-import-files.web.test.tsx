/**
 * The web half runs here against a hand-written `document`: the repo's web
 * Jest project is an allow-list, and the hook only needs an input element.
 */
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { usePickImportFiles } from '@presentation/app/import-recipe/hooks/file/use-pick-import-files.web';
import { PickSource } from '@presentation/base/utils/pick-source';
import type { ImportFile } from '@domain/recipes/import-file/import-file';

interface FakeInput {
  type: string;
  multiple: boolean;
  accept: string;
  files: unknown[] | null;
  onchange: (() => void) | null;
  click: jest.Mock;
  listeners: Record<string, () => void>;
  addEventListener: (type: string, fn: () => void) => void;
}

const target = globalThis as unknown as { document?: unknown };
const originalDocument = target.document;
const originalCreateObjectUrl = URL.createObjectURL;
let input: FakeInput;

beforeEach(() => {
  input = { type: '', multiple: false, accept: '', files: null, onchange: null, click: jest.fn(), listeners: {}, addEventListener: (type, fn) => void (input.listeners[type] = fn) };
  target.document = { createElement: () => input };
  URL.createObjectURL = jest.fn(() => 'blob:fake');
});
afterEach(() => {
  target.document = originalDocument;
  URL.createObjectURL = originalCreateObjectUrl;
});

const NOTHING_YET = { pageUris: [], note: '' };

describe('usePickImportFiles (web)', () => {
  it('opens a multiple-file input that accepts photos and PDFs', () => {
    const pick = renderHookIn(() => usePickImportFiles());
    void pick.current(PickSource.Library, NOTHING_YET);
    expect(input.type).toBe('file');
    expect(input.multiple).toBe(true);
    expect(input.accept).toContain('application/pdf');
    expect(input.accept).toContain('image/jpeg');
    expect(input.click).toHaveBeenCalledTimes(1);
  });

  it('resolves the chosen files as pages', async () => {
    const pick = renderHookIn(() => usePickImportFiles());
    const promise: Promise<ImportFile[]> = pick.current(PickSource.Library, NOTHING_YET);
    input.files = [{ name: 'tarif.jpg', type: 'image/jpeg', size: 10 }];
    input.onchange?.();
    const files = await promise;
    expect(files.map((f) => f.fileName)).toEqual(['tarif.jpg']);
  });

  it('resolves empty when the dialog is cancelled', async () => {
    const pick = renderHookIn(() => usePickImportFiles());
    const promise = pick.current(PickSource.Library, NOTHING_YET);
    input.listeners['cancel']?.();
    await expect(promise).resolves.toEqual([]);
  });

  it('resolves empty when the input reports no files', async () => {
    const pick = renderHookIn(() => usePickImportFiles());
    const promise = pick.current(PickSource.Library, NOTHING_YET);
    input.files = null;
    input.onchange?.();
    await expect(promise).resolves.toEqual([]);
  });
});
