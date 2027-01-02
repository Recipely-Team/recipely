/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockCameraPerm = jest.fn();
const mockLibraryPerm = jest.fn();
const mockLaunchCamera = jest.fn();
const mockLaunchLibrary = jest.fn();
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: (...a: unknown[]) => mockCameraPerm(...a),
  requestMediaLibraryPermissionsAsync: (...a: unknown[]) => mockLibraryPerm(...a),
  launchCameraAsync: (...a: unknown[]) => mockLaunchCamera(...a),
  launchImageLibraryAsync: (...a: unknown[]) => mockLaunchLibrary(...a),
}));
jest.mock('@presentation/base/utils/shrink-for-upload', () => ({
  shrinkForUpload: jest.fn(async ({ uri }: { uri: string }) => `${uri}.small.jpg`),
}));
jest.mock('@presentation/base/feedback/photo-pick-feedback', () => ({
  PhotoPickFeedback: { permissionDenied: jest.fn(), failed: jest.fn() },
}));

import { act } from 'react-test-renderer';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { PhotoPickFeedback } from '@presentation/base/feedback/photo-pick-feedback';
import { PickSource } from '@presentation/base/utils/pick-source';
import { useFridgePhotoPick } from '@presentation/app/fridge/hooks/use-fridge-photo-pick';

const asset = (n: number) => ({ uri: `file:///a${n}.jpg`, width: 4000, height: 3000 });

/** A screen already holding `count` of the three photos a scan takes. */
const holding = (count: number) => ({
  photos: Array.from({ length: count }, (_, i) => ({ uri: `file:///held${i}.jpg`, fileName: `h${i}.jpg`, mimeType: 'image/jpeg' })),
  note: '',
});

describe('useFridgePhotoPick', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCameraPerm.mockResolvedValue({ granted: true });
    mockLibraryPerm.mockResolvedValue({ granted: true });
  });

  it('returns nothing and opens no picker when there is no room', async () => {
    const hook = renderHookIn(() => useFridgePhotoPick());
    await expect(hook.current(PickSource.Library, holding(3 - 0))).resolves.toEqual([]);
    expect(mockLaunchLibrary).not.toHaveBeenCalled();
  });

  it('shrinks and names a camera photo for upload', async () => {
    mockLaunchCamera.mockResolvedValue({ canceled: false, assets: [asset(1)] });
    const hook = renderHookIn(() => useFridgePhotoPick());
    let photos: Awaited<ReturnType<typeof hook.current>> = [];
    await act(async () => {
      photos = await hook.current(PickSource.Camera, holding(3 - 3));
    });
    expect(photos).toHaveLength(1);
    expect(photos[0]?.uri).toBe('file:///a1.jpg.small.jpg');
    expect(photos[0]?.fileName).toMatch(/^fridge-\d+-0\.jpg$/);
    expect(photos[0]?.mimeType).toBe('image/jpeg');
  });

  it('lets the library pick several photos but never more than the room left', async () => {
    mockLaunchLibrary.mockResolvedValue({ canceled: false, assets: [asset(1), asset(2), asset(3)] });
    const hook = renderHookIn(() => useFridgePhotoPick());
    let photos: Awaited<ReturnType<typeof hook.current>> = [];
    await act(async () => {
      photos = await hook.current(PickSource.Library, holding(3 - 2));
    });
    expect(mockLaunchLibrary.mock.calls[0]?.[0]).toMatchObject({ allowsMultipleSelection: true, selectionLimit: 2 });
    expect(photos).toHaveLength(2);
  });

  it('asks the library for a single photo when only one fits', async () => {
    mockLaunchLibrary.mockResolvedValue({ canceled: true, assets: [] });
    const hook = renderHookIn(() => useFridgePhotoPick());
    await act(async () => {
      await hook.current(PickSource.Library, holding(3 - 1));
    });
    expect(mockLaunchLibrary.mock.calls[0]?.[0]).toMatchObject({ allowsMultipleSelection: false });
  });

  it('picks nothing when the user cancels the picker', async () => {
    mockLaunchCamera.mockResolvedValue({ canceled: true, assets: [] });
    const hook = renderHookIn(() => useFridgePhotoPick());
    await expect(hook.current(PickSource.Camera, holding(3 - 3))).resolves.toEqual([]);
    expect(PhotoPickFeedback.failed).not.toHaveBeenCalled();
  });

  it('tells the user when camera permission is refused and opens no camera', async () => {
    mockCameraPerm.mockResolvedValue({ granted: false });
    const hook = renderHookIn(() => useFridgePhotoPick());
    await expect(hook.current(PickSource.Camera, holding(3 - 3))).resolves.toEqual([]);
    expect(PhotoPickFeedback.permissionDenied).toHaveBeenCalledTimes(1);
    expect(mockLaunchCamera).not.toHaveBeenCalled();
  });

  it('tells the user when library permission is refused', async () => {
    mockLibraryPerm.mockResolvedValue({ granted: false });
    const hook = renderHookIn(() => useFridgePhotoPick());
    await expect(hook.current(PickSource.Library, holding(3 - 3))).resolves.toEqual([]);
    expect(PhotoPickFeedback.permissionDenied).toHaveBeenCalledTimes(1);
  });

  it('reports a failed pick instead of throwing', async () => {
    mockLaunchCamera.mockRejectedValue(new Error('camera busy'));
    const hook = renderHookIn(() => useFridgePhotoPick());
    await expect(hook.current(PickSource.Camera, holding(3 - 3))).resolves.toEqual([]);
    expect(PhotoPickFeedback.failed).toHaveBeenCalledTimes(1);
  });

  it('ignores a second tap while a picker is open, then works again after it closes', async () => {
    let finish!: (value: unknown) => void;
    mockLaunchCamera.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    const hook = renderHookIn(() => useFridgePhotoPick());
    const first = hook.current(PickSource.Camera, holding(3 - 3));
    await expect(hook.current(PickSource.Camera, holding(3 - 3))).resolves.toEqual([]);
    finish({ canceled: true, assets: [] });
    await first;
    mockLaunchCamera.mockResolvedValueOnce({ canceled: false, assets: [asset(1)] });
    await expect(hook.current(PickSource.Camera, holding(3 - 3))).resolves.toHaveLength(1);
  });
});
