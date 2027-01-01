/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
const mockAsk = jest.fn();
jest.mock('@presentation/base/utils/ask-pick-source', () => ({ askPickSource: (...args: unknown[]) => mockAsk(...args) }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showWarningToast: jest.fn() }));

import * as ImagePicker from 'expo-image-picker';
import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { ErrorMessageKey, NetworkFailure, ValidationFailure } from '@core/failure';
import type { ApplicationStores } from '@application/di/application-stores';
import { showWarningToast } from '@presentation/base/feedback/show-toast';
import { failureContent } from '@presentation/base/errors/failure-lookups';
import { PickSource } from '@presentation/base/utils/pick-source';
import { bringPhotoBack } from '@presentation/base/photo-pick/__fixtures__/bring-photo-back';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { t } from '@presentation/i18n';
import { CookedPhotoDraftStatus } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-draft-status';
import { useCookedPhotoDraft } from '@presentation/app/recipes/[recipeId]/hooks/cooked-photos/use-cooked-photo-draft';

const picker = jest.mocked(ImagePicker);
const asset = { assets: [{ uri: 'file:///cooked/soup.PNG', width: 100, height: 100 }], canceled: false } as never;

const mount = (add: jest.Mock = jest.fn(async () => null)) => {
  const cookedPhotosStore = createStore(() => ({ add }));
  const onShared = jest.fn();
  const hook = renderHookIn(() => useCookedPhotoDraft('soup', onShared), { cookedPhotosStore } as unknown as Partial<ApplicationStores>);
  return { hook, add, onShared };
};

const pickPhoto = (hook: ReturnType<typeof mount>['hook']) => act(async () => hook.current.pick());

describe('a cooked photo taken before Android closed the app', () => {
  it('waits on its own recipe, ready to share, and is not sent by itself', () => {
    bringPhotoBack({ purpose: PhotoPickPurpose.CookedPhoto, subjectId: 'soup' });
    const { hook, add } = mount();
    expect(hook.current.draft).toMatchObject({ status: CookedPhotoDraftStatus.Ready, photo: { uri: 'file:///back.jpg' } });
    expect(add).not.toHaveBeenCalled();
  });

  it('never shows on another recipe', () => {
    bringPhotoBack({ purpose: PhotoPickPurpose.CookedPhoto, subjectId: 'salad' });
    expect(mount().hook.current.draft).toBeNull();
  });
});

describe('useCookedPhotoDraft', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAsk.mockResolvedValue(PickSource.Library);
    picker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: true } as never);
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true } as never);
    picker.launchImageLibraryAsync.mockResolvedValue(asset);
    picker.launchCameraAsync.mockResolvedValue(asset);
  });

  describe('picking', () => {
    it('holds the chosen library photo as ready, named after its type', async () => {
      const { hook } = mount();

      await pickPhoto(hook);

      expect(hook.current.draft).toMatchObject({
        status: CookedPhotoDraftStatus.Ready,
        message: null,
        photo: { uri: 'file:///cooked/soup.PNG', mimeType: 'image/png' },
      });
      expect(hook.current.draft?.photo.fileName).toMatch(/^cooked-\d+\.png$/);
    });

    it('uses the camera when the user chose it', async () => {
      mockAsk.mockResolvedValue(PickSource.Camera);
      const { hook } = mount();

      await pickPhoto(hook);

      expect(picker.requestCameraPermissionsAsync).toHaveBeenCalled();
      expect(picker.launchCameraAsync).toHaveBeenCalled();
      expect(picker.launchImageLibraryAsync).not.toHaveBeenCalled();
      expect(hook.current.draft).not.toBeNull();
    });

    it('does nothing when the user dismissed the question', async () => {
      mockAsk.mockResolvedValue(null);
      const { hook } = mount();

      await pickPhoto(hook);

      expect(picker.requestMediaLibraryPermissionsAsync).not.toHaveBeenCalled();
      expect(hook.current.draft).toBeNull();
    });

    it('warns instead of opening the picker when permission was refused', async () => {
      picker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: false } as never);
      const { hook } = mount();

      await pickPhoto(hook);

      expect(showWarningToast).toHaveBeenCalledWith(t().recipes.photoPermissionDenied);
      expect(picker.launchImageLibraryAsync).not.toHaveBeenCalled();
      expect(hook.current.draft).toBeNull();
    });

    it.each([
      ['cancelled', { canceled: true, assets: null }],
      ['empty', { canceled: false, assets: [] }],
    ])('keeps no photo when the picker came back %s', async (_name, result) => {
      picker.launchImageLibraryAsync.mockResolvedValue(result as never);
      const { hook } = mount();

      await pickPhoto(hook);

      expect(hook.current.draft).toBeNull();
    });
  });

  describe('sharing', () => {
    it('does nothing before a photo is picked', async () => {
      const { hook, add } = mount();

      await act(async () => hook.current.share());

      expect(add).not.toHaveBeenCalled();
    });

    it('adds the photo to the recipe, clears the draft and tells the page', async () => {
      const { hook, add, onShared } = mount();
      await pickPhoto(hook);

      await act(async () => hook.current.share());

      expect(add).toHaveBeenCalledWith('soup', expect.objectContaining({ uri: 'file:///cooked/soup.PNG' }));
      expect(hook.current.draft).toBeNull();
      expect(onShared).toHaveBeenCalled();
    });

    it('is checking while the server decides', async () => {
      let finish: (value: null) => void = () => undefined;
      const { hook } = mount(jest.fn(() => new Promise<null>((resolve) => { finish = resolve; })));
      await pickPhoto(hook);

      act(() => void hook.current.share());
      expect(hook.current.draft?.status).toBe(CookedPhotoDraftStatus.Checking);

      await act(async () => finish(null));
    });

    it('lets the same picture be tried again after a failure that is not about the picture', async () => {
      const failure = new NetworkFailure('offline');
      const { hook, onShared } = mount(jest.fn(async () => failure));
      await pickPhoto(hook);

      await act(async () => hook.current.share());

      expect(hook.current.draft).toMatchObject({ status: CookedPhotoDraftStatus.Failed, message: failureContent(t(), failure).body });
      expect(onShared).not.toHaveBeenCalled();
    });

    it('says the picture was rejected when the server will not show it, so only another one helps', async () => {
      const failure = new ValidationFailure('rejected', undefined, ErrorMessageKey.photoRejected);
      const { hook } = mount(jest.fn(async () => failure));
      await pickPhoto(hook);

      await act(async () => hook.current.share());

      expect(hook.current.draft?.status).toBe(CookedPhotoDraftStatus.Rejected);
    });
  });

  describe('while the server checks', () => {
    it('ignores a second share, a new pick and a discard', async () => {
      let finish: (value: null) => void = () => undefined;
      const { hook, add } = mount(jest.fn(() => new Promise<null>((resolve) => { finish = resolve; })));
      await pickPhoto(hook);
      act(() => void hook.current.share());
      picker.launchImageLibraryAsync.mockClear();

      await act(async () => hook.current.share());
      await pickPhoto(hook);
      act(() => hook.current.discard());

      expect(add).toHaveBeenCalledTimes(1);
      expect(picker.launchImageLibraryAsync).not.toHaveBeenCalled();
      expect(hook.current.draft?.status).toBe(CookedPhotoDraftStatus.Checking);

      await act(async () => finish(null));
    });
  });

  it('drops the photo on discard', async () => {
    const { hook } = mount();
    await pickPhoto(hook);

    act(() => hook.current.discard());

    expect(hook.current.draft).toBeNull();
  });
});
