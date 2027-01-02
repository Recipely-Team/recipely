/**
 * The symptom: the recipe editor's "Add photos" opened the library and nothing
 * else — there was no way to photograph the dish from inside the app, while
 * the avatar and a published recipe's photos both offered the camera.
 *
 * And a refused photo permission returned an empty list, which read as a
 * button that did nothing; once iOS has been answered it never asks again.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */

const mockAsk = jest.fn();
const mockLaunchCamera = jest.fn();
const mockLaunchLibrary = jest.fn();
const mockCameraPermission = jest.fn();
const mockLibraryPermission = jest.fn();
const mockShrink = jest.fn();

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: (...args: unknown[]) => mockCameraPermission(...args),
  requestMediaLibraryPermissionsAsync: (...args: unknown[]) => mockLibraryPermission(...args),
  launchCameraAsync: (...args: unknown[]) => mockLaunchCamera(...args),
  launchImageLibraryAsync: (...args: unknown[]) => mockLaunchLibrary(...args),
}));

jest.mock('@presentation/base/utils/ask-pick-source', () => ({
  askPickSource: (...args: unknown[]) => mockAsk(...args),
}));

jest.mock('@presentation/base/utils/shrink-for-upload', () => ({
  shrinkForUpload: (...args: unknown[]) => mockShrink(...args),
}));

import { Linking } from 'react-native';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { act } from 'react-test-renderer';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { useMediaPick } from '@presentation/app/create-recipe/hooks/use-media-pick';
import { PickSource } from '@presentation/base/utils/pick-source';
import { MediaType } from '@domain/recipes/media/media-type';
import { t } from '@presentation/i18n';

const CAPTURE = { uri: 'file://capture.jpg', width: 4032, height: 3024 };
const SHRUNK = 'file://shrunk.jpg';

beforeEach(() => {
  jest.clearAllMocks();
  toastStore.getState().clear();
  mockCameraPermission.mockResolvedValue({ granted: true });
  mockLibraryPermission.mockResolvedValue({ granted: true });
  mockLaunchCamera.mockResolvedValue({ canceled: false, assets: [CAPTURE] });
  mockShrink.mockResolvedValue(SHRUNK);
});

const reopen = () => ({ route: '/create-recipe', subjectId: null, keptUris: [] });

const pick = async (onAdd: jest.Mock, onSkip?: jest.Mock): Promise<void> => {
  let add!: () => Promise<void>;
  const Probe = (): null => {
    add = useMediaPick(reopen, onAdd, onSkip);
    return null;
  };
  renderComponent(<Probe />);
  await act(async () => {
    await add();
  });
};

describe('useMediaPick', () => {
  it('skips a file over the size cap, keeps the rest, and says how many stayed out', async () => {
    mockAsk.mockResolvedValue(PickSource.Library);
    const huge = { uri: 'file://huge.jpg', width: 8000, height: 6000, fileSize: 40 * 1024 * 1024 };
    const fine = { uri: 'file://fine.jpg', width: 4032, height: 3024, fileSize: 3 * 1024 * 1024 };
    mockLaunchLibrary.mockResolvedValue({ canceled: false, assets: [huge, fine] });
    const onAdd = jest.fn();
    const onSkip = jest.fn();

    await pick(onAdd, onSkip);

    expect(mockShrink).toHaveBeenCalledTimes(1);
    expect(mockShrink).toHaveBeenCalledWith({ uri: fine.uri, width: fine.width, height: fine.height });
    expect(onAdd).toHaveBeenCalledWith([{ type: MediaType.Image, url: SHRUNK }]);
    expect(onSkip).toHaveBeenCalledWith(1);
  });

  it('lets the cook photograph the dish, and adds the shrunk capture', async () => {
    mockAsk.mockResolvedValue(PickSource.Camera);
    const onAdd = jest.fn();

    await pick(onAdd);

    expect(mockLaunchCamera).toHaveBeenCalledTimes(1);
    expect(mockLaunchLibrary).not.toHaveBeenCalled();
    expect(mockShrink).toHaveBeenCalledWith(CAPTURE);
    expect(onAdd).toHaveBeenCalledWith([{ type: MediaType.Image, url: SHRUNK }]);
  });

  it('adds nothing when the source question is backed out of', async () => {
    mockAsk.mockResolvedValue(null);
    const onAdd = jest.fn();

    await pick(onAdd);

    expect(mockLaunchCamera).not.toHaveBeenCalled();
    expect(mockLaunchLibrary).not.toHaveBeenCalled();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('says a refused library out loud instead of doing nothing', async () => {
    mockAsk.mockResolvedValue(PickSource.Library);
    mockLibraryPermission.mockResolvedValue({ granted: false });
    const show = jest.spyOn(toastStore.getState(), 'show');
    const onAdd = jest.fn();

    await pick(onAdd);

    expect(mockLaunchLibrary).not.toHaveBeenCalled();
    expect(show).toHaveBeenCalledWith(expect.objectContaining({ message: t().recipes.photoPermissionDenied }));
    show.mockRestore();
  });

  it('says a picker that throws out loud', async () => {
    mockAsk.mockResolvedValue(PickSource.Camera);
    mockLaunchCamera.mockRejectedValue(new Error('camera unavailable'));
    const show = jest.spyOn(toastStore.getState(), 'show');
    const onAdd = jest.fn();

    await pick(onAdd);

    expect(show).toHaveBeenCalledWith(expect.objectContaining({ message: t().recipes.photoAddFailed }));
    expect(onAdd).not.toHaveBeenCalled();
    show.mockRestore();
  });

  it('says a refused camera out loud and offers the way to Settings', async () => {
    mockAsk.mockResolvedValue(PickSource.Camera);
    mockCameraPermission.mockResolvedValue({ granted: false });
    const show = jest.spyOn(toastStore.getState(), 'show');
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    const onAdd = jest.fn();

    await pick(onAdd);

    expect(mockLaunchCamera).not.toHaveBeenCalled();
    expect(onAdd).not.toHaveBeenCalled();
    const toast = show.mock.calls[0]?.[0];
    expect(toast?.actionLabel).toBe(t().common.openSettings);
    toast?.onAction?.();
    expect(openSettings).toHaveBeenCalledTimes(1);

    show.mockRestore();
    openSettings.mockRestore();
  });

  it('adds nothing and says nothing when the camera is closed without taking a photo', async () => {
    mockAsk.mockResolvedValue(PickSource.Camera);
    mockLaunchCamera.mockResolvedValue({ canceled: true, assets: [] });
    const onAdd = jest.fn();
    const onSkip = jest.fn();

    await pick(onAdd, onSkip);

    expect(onAdd).not.toHaveBeenCalled();
    expect(onSkip).not.toHaveBeenCalled();
    expect(toastStore.getState().toasts).toHaveLength(0);
  });

  it('adds nothing, but still reports the skipped files, when every picked file is over the cap', async () => {
    mockAsk.mockResolvedValue(PickSource.Library);
    const huge = { uri: 'file://huge.jpg', width: 8000, height: 6000, fileSize: 40 * 1024 * 1024 };
    mockLaunchLibrary.mockResolvedValue({ canceled: false, assets: [huge, huge] });
    const onAdd = jest.fn();
    const onSkip = jest.fn();

    await pick(onAdd, onSkip);

    expect(onAdd).not.toHaveBeenCalled();
    expect(onSkip).toHaveBeenCalledWith(2);
  });

  it('ignores a second tap while the first pick is still in flight', async () => {
    let finishAsking: (source: string) => void = () => undefined;
    mockAsk.mockImplementationOnce(() => new Promise((resolve) => { finishAsking = resolve; }));
    let add!: () => Promise<void>;
    const Probe = (): null => {
      add = useMediaPick(reopen, jest.fn());
      return null;
    };
    renderComponent(<Probe />);

    let first!: Promise<void>;
    await act(async () => {
      first = add();
      await add();
    });
    finishAsking(PickSource.Camera);
    await act(async () => {
      await first;
    });

    expect(mockAsk).toHaveBeenCalledTimes(1);
  });
});
