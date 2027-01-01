/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPicker = {
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
};
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: (...a: unknown[]) => mockPicker.requestCameraPermissionsAsync(...a),
  requestMediaLibraryPermissionsAsync: (...a: unknown[]) => mockPicker.requestMediaLibraryPermissionsAsync(...a),
  launchCameraAsync: (...a: unknown[]) => mockPicker.launchCameraAsync(...a),
  launchImageLibraryAsync: (...a: unknown[]) => mockPicker.launchImageLibraryAsync(...a),
}));
const mockAsk = jest.fn();
jest.mock('@presentation/base/utils/ask-pick-source', () => ({ askPickSource: (...a: unknown[]) => mockAsk(...a) }));
jest.mock('@presentation/base/utils/shrink-for-upload', () => ({ shrinkForUpload: jest.fn(async (photo: { uri: string }) => photo.uri) }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showSuccessToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { Failure } from '@shared-kernel/core';
import { NetworkFailure } from '@core/failure';
import type { ApplicationStores } from '@application/di/application-stores';
import { PickSource } from '@presentation/base/utils/pick-source';
import { showSuccessToast } from '@presentation/base/feedback/show-toast';
import { bringPhotoBack } from '@presentation/base/photo-pick/__fixtures__/bring-photo-back';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { t } from '@presentation/i18n';
import { useAvatarUpload } from '@presentation/base/hooks/profile/use-avatar-upload';

const PHOTO = { canceled: false, assets: [{ uri: 'file://me.jpg', width: 800, height: 800 }] };

const mount = () => {
  const uploadAvatar = jest.fn(async (..._args: unknown[]) => null as Failure | null);
  const hook = renderHookIn(useAvatarUpload, { authStore: createStore(() => ({ uploadAvatar })) } as unknown as Partial<ApplicationStores>);
  return { hook, uploadAvatar };
};

describe('a profile photo taken before Android closed the app', () => {
  it('is uploaded when the profile opens again, and only once', async () => {
    bringPhotoBack({ purpose: PhotoPickPurpose.Avatar });
    const profile = mount();
    const editProfile = mount();
    await act(async () => undefined);
    expect(profile.uploadAvatar.mock.calls.length + editProfile.uploadAvatar.mock.calls.length).toBe(1);
    expect(showSuccessToast).toHaveBeenCalledWith(t().profile.photoUploadSuccess);
  });
});

describe('useAvatarUpload sources', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPicker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true });
    mockPicker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: true });
    mockPicker.launchCameraAsync.mockResolvedValue(PHOTO);
    mockPicker.launchImageLibraryAsync.mockResolvedValue(PHOTO);
  });

  it('takes the photo with the camera when that was chosen, and uploads it', async () => {
    mockAsk.mockResolvedValue(PickSource.Camera);
    const { hook, uploadAvatar } = mount();

    await act(async () => hook.current.pickAndUpload());

    expect(mockPicker.requestCameraPermissionsAsync).toHaveBeenCalled();
    expect(mockPicker.launchCameraAsync).toHaveBeenCalledTimes(1);
    expect(mockPicker.launchImageLibraryAsync).not.toHaveBeenCalled();
    expect(uploadAvatar).toHaveBeenCalledWith('file://me.jpg', expect.any(String), expect.any(String));
    expect(showSuccessToast).toHaveBeenCalledWith(t().profile.photoUploadSuccess);
  });

  it.each([
    ['camera', PickSource.Camera, 'requestCameraPermissionsAsync'],
    ['library', PickSource.Library, 'requestMediaLibraryPermissionsAsync'],
  ] as const)('says the permission was denied, and opens no picker, for the %s', async (_name, source, permission) => {
    mockAsk.mockResolvedValue(source);
    mockPicker[permission].mockResolvedValue({ granted: false });
    const { hook, uploadAvatar } = mount();

    await act(async () => hook.current.pickAndUpload());

    expect(hook.current.uploadError).toBe(t().profile.photoPermissionDenied);
    expect(mockPicker.launchCameraAsync).not.toHaveBeenCalled();
    expect(mockPicker.launchImageLibraryAsync).not.toHaveBeenCalled();
    expect(uploadAvatar).not.toHaveBeenCalled();
  });

  it('does nothing when the user dismissed the source question', async () => {
    mockAsk.mockResolvedValue(null);
    const { hook } = mount();

    await act(async () => hook.current.pickAndUpload());

    expect(mockPicker.requestMediaLibraryPermissionsAsync).not.toHaveBeenCalled();
  });

  it('uploads nothing when the user backed out of the picker', async () => {
    mockAsk.mockResolvedValue(PickSource.Library);
    mockPicker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: [] });
    const { hook, uploadAvatar } = mount();

    await act(async () => hook.current.pickAndUpload());

    expect(uploadAvatar).not.toHaveBeenCalled();
    expect(hook.current.isUploading).toBe(false);
  });

  it('shows the generic failure when the server refused for a reason the app has no wording for, and the user can dismiss it', async () => {
    mockAsk.mockResolvedValue(PickSource.Library);
    const { hook, uploadAvatar } = mount();
    uploadAvatar.mockResolvedValue(new NetworkFailure('offline'));

    await act(async () => hook.current.pickAndUpload());
    expect(hook.current.uploadError).toBe(t().profile.photoUploadFailed);
    act(() => hook.current.onDismissUploadError());

    expect(hook.current.uploadError).toBeNull();
    expect(showSuccessToast).not.toHaveBeenCalled();
  });
});
