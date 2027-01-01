/**
 * The symptom: on an Android phone short of memory the system closes Recipely while the camera or
 * gallery is open. The app came back on its first page and the photo was gone, without a word.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockCamera = jest.fn();
const mockLibrary = jest.fn();
const mockPending = jest.fn();
const mockFile = jest.fn();
const mockUpright = jest.fn();
let mockIsAndroid = true;
jest.mock('expo-image-picker', () => ({
  launchCameraAsync: (...a: unknown[]) => mockCamera(...a),
  launchImageLibraryAsync: (...a: unknown[]) => mockLibrary(...a),
  getPendingResultAsync: () => mockPending(),
}));
jest.mock('expo-image-manipulator', () => ({ SaveFormat: { JPEG: 'jpeg' }, manipulateAsync: (...a: unknown[]) => mockUpright(...a) }));
jest.mock('@presentation/base/photo-pick/newest-camera-file', () => ({ newestCameraFile: (...a: unknown[]) => mockFile(...a) }));
jest.mock('@infrastructure/constants/platform', () => ({
  ...jest.requireActual<object>('@infrastructure/constants/platform'),
  isAndroid: () => mockIsAndroid,
}));
const mockPrefs = { current: null as unknown };
jest.mock('@application/storage/get-preference-store', () => ({ getPreferenceStore: () => mockPrefs.current }));

import { FakePreferenceStore } from '@application/__fixtures__/fake-preference-store';
import { PreferenceSlot } from '@domain/storage/preference-slot';
import { launchPhotoPicker } from '@presentation/base/photo-pick/launch-photo-picker';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { takeLostPhotos } from '@presentation/base/photo-pick/take-lost-photos';
import { PickSource } from '@presentation/base/utils/pick-source';

const NOW = 1_800_000_000_000;
const TARGET = {
  purpose: PhotoPickPurpose.Fridge,
  route: '/fridge',
  subjectId: null,
  keptUris: ['file://first.jpg'],
  text: 'the milk is old',
};
const saved = (source: PickSource) => ({ ...TARGET, source, openedAt: NOW, meal: null });
const UPRIGHT = { uri: 'file://upright.jpg', width: 30, height: 40 };
const SHOT = { uri: 'file://shot.jpg', width: 40, height: 30 };
const PICKED = { canceled: false, assets: [{ ...SHOT, fileSize: 9 }] };
/** The app is closed while the picker is open: nobody ever answers the promise. */
const closedWhilePicking = (source: PickSource): void => {
  mockCamera.mockReturnValue(new Promise(() => undefined));
  mockLibrary.mockReturnValue(new Promise(() => undefined));
  void launchPhotoPicker(source, {}, TARGET);
};
const settle = async (): Promise<void> => {
  await jest.advanceTimersByTimeAsync(0);
};

beforeEach(() => {
  jest.resetAllMocks();
  jest.useFakeTimers({ now: NOW });
  mockUpright.mockResolvedValue(UPRIGHT);
  mockIsAndroid = true;
  mockPrefs.current = new FakePreferenceStore();
});
afterEach(() => jest.useRealTimers());

describe('a photo taken while Android had closed the app', () => {
  it('is found on disk, upright, with what it was for, the earlier photos and the typed text', async () => {
    closedWhilePicking(PickSource.Camera);
    await settle();
    mockFile.mockReturnValue('file://cache/raw.jpg');
    await expect(takeLostPhotos()).resolves.toEqual({ note: saved(PickSource.Camera), photos: [UPRIGHT] });
    expect(mockFile).toHaveBeenCalledWith(NOW);
    expect(mockPending).not.toHaveBeenCalled();
  });

  it('still reopens the screen with the earlier photos when no shot was saved', async () => {
    closedWhilePicking(PickSource.Camera);
    await settle();
    mockFile.mockReturnValue(null);
    await expect(takeLostPhotos()).resolves.toEqual({ note: saved(PickSource.Camera), photos: [] });
  });

  it('still brings back the earlier photos and the text when the shot cannot be read', async () => {
    closedWhilePicking(PickSource.Camera);
    await settle();
    mockFile.mockReturnValue('file://cache/broken.jpg');
    mockUpright.mockRejectedValue(new Error('out of memory'));
    await expect(takeLostPhotos()).resolves.toEqual({ note: saved(PickSource.Camera), photos: [] });
  });

  it('is left alone when the app is opened much later', async () => {
    closedWhilePicking(PickSource.Camera);
    await settle();
    mockFile.mockReturnValue('file://cache/raw.jpg');
    jest.setSystemTime(NOW + 31 * 60 * 1000);
    await expect(takeLostPhotos()).resolves.toBeNull();
  });

  it('never gives back a profile photo, which may be one the user turned down', async () => {
    mockCamera.mockReturnValue(new Promise(() => undefined));
    void launchPhotoPicker(PickSource.Camera, {}, { purpose: PhotoPickPurpose.Avatar, route: '/profile', subjectId: null });
    await settle();
    mockFile.mockReturnValue('file://cache/raw.jpg');
    await expect(takeLostPhotos()).resolves.toMatchObject({ note: { route: '/profile' }, photos: [] });
  });

  it('is acted on once: the next start finds nothing', async () => {
    closedWhilePicking(PickSource.Camera);
    await settle();
    mockFile.mockReturnValue('file://cache/raw.jpg');
    await takeLostPhotos();
    await expect(takeLostPhotos()).resolves.toBeNull();
  });
});

describe('a gallery pick made while Android had closed the app', () => {
  it('comes back when Expo still has it', async () => {
    closedWhilePicking(PickSource.Library);
    await settle();
    mockPending.mockResolvedValue(PICKED);
    await expect(takeLostPhotos()).resolves.toEqual({ note: saved(PickSource.Library), photos: [SHOT] });
  });

  it.each([null, { canceled: true, assets: null }, { code: 'ERR', message: 'gone' }])(
    'reopens the screen without a photo when Expo answers %j',
    async (answer) => {
      closedWhilePicking(PickSource.Library);
      await settle();
      mockPending.mockResolvedValue(answer);
      await expect(takeLostPhotos()).resolves.toEqual({ note: saved(PickSource.Library), photos: [] });
    },
  );
});

describe('an ordinary pick', () => {
  it.each([
    ['a photo', () => mockLibrary.mockResolvedValue(PICKED)],
    ['a cancel', () => mockLibrary.mockResolvedValue({ canceled: true, assets: null })],
    ['an error', () => mockLibrary.mockRejectedValue(new Error('no gallery'))],
  ])('leaves no note behind after %s, so a later start does not act on it', async (_name, answer) => {
    answer();
    await launchPhotoPicker(PickSource.Library, {}, TARGET).catch(() => undefined);
    await expect(takeLostPhotos()).resolves.toBeNull();
    expect(mockFile).not.toHaveBeenCalled();
    expect(mockPending).not.toHaveBeenCalled();
  });

  it('writes nothing down on an iPhone, which never closes the app under its own picker', async () => {
    mockIsAndroid = false;
    mockCamera.mockResolvedValue(PICKED);
    const prefs = new FakePreferenceStore();
    mockPrefs.current = prefs;
    const save = jest.spyOn(prefs, 'set');
    await launchPhotoPicker(PickSource.Camera, {}, TARGET);
    expect(save).not.toHaveBeenCalled();
  });
});

describe('a note it cannot read', () => {
  it.each(['{', '7', '{"purpose":"gone","route":"/x"}', '{"purpose":"fridge","source":"camera","openedAt":1}'])('is ignored: %s', async (raw) => {
    await (mockPrefs.current as FakePreferenceStore).set(PreferenceSlot.PhotoPickNote, raw);
    await expect(takeLostPhotos()).resolves.toBeNull();
  });
});
