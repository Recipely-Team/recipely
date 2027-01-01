/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockCameraPerm = jest.fn();
const mockLibraryPerm = jest.fn();
const mockLaunchCamera = jest.fn();
const mockLaunchLibrary = jest.fn();
const mockGetDocument = jest.fn();
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: (...a: unknown[]) => mockCameraPerm(...a),
  requestMediaLibraryPermissionsAsync: (...a: unknown[]) => mockLibraryPerm(...a),
  launchCameraAsync: (...a: unknown[]) => mockLaunchCamera(...a),
  launchImageLibraryAsync: (...a: unknown[]) => mockLaunchLibrary(...a),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: (...a: unknown[]) => mockGetDocument(...a) }));
jest.mock('@presentation/base/utils/shrink-for-upload', () => ({
  shrinkForUpload: jest.fn(async ({ uri }: { uri: string }) => `${uri}.small`),
}));
jest.mock('@presentation/base/feedback/photo-pick-feedback', () => ({
  PhotoPickFeedback: { permissionDenied: jest.fn(), failed: jest.fn() },
}));

import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { PhotoPickFeedback } from '@presentation/base/feedback/photo-pick-feedback';
import { PickSource } from '@presentation/base/utils/pick-source';
import { usePickImportFiles } from '@presentation/app/import-recipe/hooks/file/use-pick-import-files';

const asset = (n: number) => ({ uri: `file:///a${n}.heic`, width: 4000, height: 3000 });

const NOTHING_YET = { pageUris: [], note: '' };

describe('usePickImportFiles (phone)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCameraPerm.mockResolvedValue({ granted: true });
    mockLibraryPerm.mockResolvedValue({ granted: true });
  });

  it('returns library photos in tap order as shrunk JPEG pages', async () => {
    mockLaunchLibrary.mockResolvedValue({ canceled: false, assets: [asset(1), asset(2)] });
    const pick = renderHookIn(() => usePickImportFiles());
    const files = await pick.current(PickSource.Library, NOTHING_YET);
    expect(files.map((f) => f.uri)).toEqual(['file:///a1.heic.small', 'file:///a2.heic.small']);
    expect(files.every((f) => f.mimeType === 'image/jpeg' && f.fileName.endsWith('.jpg') && f.sizeBytes === null)).toBe(true);
    expect(new Set(files.map((f) => f.fileName)).size).toBe(2);
  });

  it('takes a camera photo', async () => {
    mockLaunchCamera.mockResolvedValue({ canceled: false, assets: [asset(1)] });
    const pick = renderHookIn(() => usePickImportFiles());
    await expect(pick.current(PickSource.Camera, NOTHING_YET)).resolves.toHaveLength(1);
    expect(mockLaunchLibrary).not.toHaveBeenCalled();
  });

  it('returns nothing when the picker is cancelled', async () => {
    mockLaunchLibrary.mockResolvedValue({ canceled: true, assets: [] });
    const pick = renderHookIn(() => usePickImportFiles());
    await expect(pick.current(PickSource.Library, NOTHING_YET)).resolves.toEqual([]);
  });

  it.each([[PickSource.Camera], [PickSource.Library]])('explains a refused %s permission and picks nothing', async (source) => {
    mockCameraPerm.mockResolvedValue({ granted: false });
    mockLibraryPerm.mockResolvedValue({ granted: false });
    const pick = renderHookIn(() => usePickImportFiles());
    await expect(pick.current(source, NOTHING_YET)).resolves.toEqual([]);
    expect(PhotoPickFeedback.permissionDenied).toHaveBeenCalledTimes(1);
  });

  it('reports a picker that throws instead of crashing', async () => {
    mockLaunchLibrary.mockRejectedValue(new Error('boom'));
    const pick = renderHookIn(() => usePickImportFiles());
    await expect(pick.current(PickSource.Library, NOTHING_YET)).resolves.toEqual([]);
    expect(PhotoPickFeedback.failed).toHaveBeenCalledTimes(1);
  });

  it('keeps a PDF whose size is unknown as a null size', async () => {
    mockGetDocument.mockResolvedValue({ canceled: false, assets: [{ uri: 'file://r.pdf', name: 'r.pdf' }] });
    const pick = renderHookIn(() => usePickImportFiles());
    const files = await pick.current(PickSource.File, NOTHING_YET);
    expect(files[0]?.sizeBytes).toBeNull();
  });

  it('returns nothing for a PDF dialog with an empty result', async () => {
    mockGetDocument.mockResolvedValue({ canceled: false, assets: [] });
    const pick = renderHookIn(() => usePickImportFiles());
    await expect(pick.current(PickSource.File, NOTHING_YET)).resolves.toEqual([]);
  });

  it('ignores a second pick while one is open', async () => {
    let finish!: (v: unknown) => void;
    mockLaunchLibrary.mockReturnValueOnce(new Promise((r) => (finish = r)));
    const pick = renderHookIn(() => usePickImportFiles());
    const first = pick.current(PickSource.Library, NOTHING_YET);
    await expect(pick.current(PickSource.Library, NOTHING_YET)).resolves.toEqual([]);
    finish({ canceled: true, assets: [] });
    await first;
  });
});
