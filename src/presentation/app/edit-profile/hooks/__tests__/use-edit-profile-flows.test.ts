/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockGoBack = jest.fn();
jest.mock('@presentation/base/hooks/navigation/use-go-back-or-home', () => ({ useGoBackOrHome: () => mockGoBack }));
const mockGuard = { release: jest.fn(), ask: (() => undefined) as () => void };
jest.mock('@presentation/base/hooks/navigation/use-leave-guard', () => ({
  useLeaveGuard: (_shouldAsk: boolean, onAsk: () => void) => {
    mockGuard.ask = onAsk;
    return { release: mockGuard.release };
  },
}));
const mockAvatar = { pickAndUpload: jest.fn(async () => undefined), isUploading: false, uploadError: null as string | null, onDismissUploadError: jest.fn() };
jest.mock('@presentation/base/hooks/profile/use-avatar-upload', () => ({ useAvatarUpload: () => mockAvatar }));
let mockUser: { displayName: string; bio: string; photoUrl: string | null } | null = { displayName: 'Ayşe', bio: 'Cook', photoUrl: null };
jest.mock('@presentation/base/hooks/auth/use-signed-in-user', () => ({ useSignedInUser: () => mockUser }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showSuccessToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { Failure } from '@shared-kernel/core';
import { NetworkFailure } from '@core/failure';
import type { ApplicationStores } from '@application/di/application-stores';
import { failureToastMessage } from '@presentation/base/errors/failure-lookups';
import { showSuccessToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { t } from '@presentation/i18n';
import { EditProfileSaveOutcome } from '@presentation/app/edit-profile/model/edit-profile-save-outcome';
import { useEditProfile } from '@presentation/app/edit-profile/hooks/use-edit-profile';

const mount = () => {
  const updateProfile = jest.fn(async (_input: unknown) => null as Failure | null);
  const authStore = createStore(() => ({ updateProfile }));
  const hook = renderHookIn(useEditProfile, { authStore } as unknown as Partial<ApplicationStores>);
  return { hook, updateProfile };
};

describe('useEditProfile flows', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUser = { displayName: 'Ayşe', bio: 'Cook', photoUrl: null };
    mockAvatar.uploadError = null;
  });

  it('starts empty and unchanged for a viewer with no profile loaded yet', () => {
    mockUser = null;

    const { hook } = mount();

    expect(hook.current).toMatchObject({ displayName: '', bio: '', isDirty: false, saveEnabled: false, photoUri: undefined });
  });

  it('opens the photo picker and upload', () => {
    const { hook } = mount();

    hook.current.onPickAvatar();

    expect(mockAvatar.pickAndUpload).toHaveBeenCalled();
  });

  describe('saving', () => {
    it('sends the trimmed text, thanks the user and goes back', async () => {
      const { hook, updateProfile } = mount();
      act(() => hook.current.onChangeName('  Ayşe Usta  '));

      const outcome = await act(async () => hook.current.onSave());

      expect(outcome).toBe(EditProfileSaveOutcome.Saved);
      expect(updateProfile).toHaveBeenCalledWith({ displayName: 'Ayşe Usta', bio: 'Cook' });
      expect(showSuccessToast).toHaveBeenCalledWith(t().editProfile.saved);
      expect(mockGoBack).toHaveBeenCalled();
    });

    it('shows a dialog and stays when the server refused', async () => {
      const failure = new NetworkFailure('offline');
      const { hook, updateProfile } = mount();
      updateProfile.mockResolvedValue(failure);
      act(() => hook.current.onChangeBio('New bio'));

      const outcome = await act(async () => hook.current.onSave());

      expect(outcome).toBe(EditProfileSaveOutcome.Failed);
      expect(hook.current.errorDialog).toBe(failureToastMessage(t(), failure));
      expect(mockGoBack).not.toHaveBeenCalled();
      expect(hook.current.isSaving).toBe(false);
    });

    it('closes the dialog and the avatar error together', async () => {
      mockAvatar.uploadError = 'upload failed';
      const { hook } = mount();

      expect(hook.current.errorDialog).toBe('upload failed');
      act(() => hook.current.onCloseErrorDialog());

      expect(mockAvatar.onDismissUploadError).toHaveBeenCalled();
    });

    it('refuses a second save while the first is in flight', async () => {
      let finish: (failure: Failure | null) => void = () => undefined;
      const { hook, updateProfile } = mount();
      updateProfile.mockImplementation(() => new Promise<Failure | null>((resolve) => { finish = resolve; }));
      act(() => hook.current.onChangeBio('New bio'));

      act(() => void hook.current.onSave());
      const second = await act(async () => hook.current.onSave());
      await act(async () => finish(null));

      expect(second).toBe(EditProfileSaveOutcome.Busy);
      expect(updateProfile).toHaveBeenCalledTimes(1);
    });

    it('saves nothing for a blank name or unchanged text', async () => {
      const { hook, updateProfile } = mount();

      expect(await act(async () => hook.current.onSave())).toBe(EditProfileSaveOutcome.Unchanged);
      act(() => hook.current.onChangeName('   '));
      expect(await act(async () => hook.current.onSave())).toBe(EditProfileSaveOutcome.NameRequired);
      expect(updateProfile).not.toHaveBeenCalled();
    });
  });

  describe('leaving with unsaved changes', () => {
    it('asks before going back, and keeps editing when told to', () => {
      const { hook } = mount();
      act(() => hook.current.onChangeBio('New bio'));

      act(() => hook.current.onBack());
      expect(hook.current.discardVisible).toBe(true);
      act(() => hook.current.onKeepEditing());

      expect(hook.current.discardVisible).toBe(false);
      expect(mockGoBack).not.toHaveBeenCalled();
    });

    it('goes straight back when nothing changed', () => {
      const { hook } = mount();

      hook.current.onBack();

      expect(mockGoBack).toHaveBeenCalled();
    });

    it('goes back on discard when the user pressed the in-page back', () => {
      const { hook } = mount();
      act(() => hook.current.onChangeBio('New bio'));
      act(() => hook.current.onBack());

      act(() => hook.current.onConfirmDiscard());

      expect(mockGoBack).toHaveBeenCalled();
      expect(mockGuard.release).not.toHaveBeenCalled();
    });

    it('lets the held system back gesture through on discard, instead of navigating itself', () => {
      const { hook } = mount();
      act(() => hook.current.onChangeBio('New bio'));
      act(() => mockGuard.ask());
      expect(hook.current.discardVisible).toBe(true);

      act(() => hook.current.onConfirmDiscard());

      expect(mockGuard.release).toHaveBeenCalled();
      expect(mockGoBack).not.toHaveBeenCalled();
    });

    it('forgets the held gesture when the user keeps editing', () => {
      const { hook } = mount();
      act(() => hook.current.onChangeBio('New bio'));
      act(() => mockGuard.ask());
      act(() => hook.current.onKeepEditing());

      act(() => hook.current.onBack());
      act(() => hook.current.onConfirmDiscard());

      expect(mockGuard.release).not.toHaveBeenCalled();
      expect(mockGoBack).toHaveBeenCalled();
    });
  });
});
