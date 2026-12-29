import { Linking } from 'react-native';
import { PhotoPickFeedback } from '@presentation/base/feedback/photo-pick-feedback';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';
import { t } from '@presentation/i18n';

describe('PhotoPickFeedback', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    toastStore.getState().clear();
  });

  it('warns that access was refused and offers to open Settings', () => {
    const open = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);

    PhotoPickFeedback.permissionDenied();
    const toast = toastStore.getState().toasts[0];
    toast?.onAction?.();

    expect(toast?.severity).toBe(SeverityType.Warning);
    expect(toast?.message).toBe(t().recipes.photoPermissionDenied);
    expect(toast?.actionLabel).toBe(t().common.openSettings);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('does not crash the toast action when Settings cannot be opened', async () => {
    jest.spyOn(Linking, 'openSettings').mockRejectedValue(new Error('no settings'));

    PhotoPickFeedback.permissionDenied();

    expect(() => toastStore.getState().toasts[0]?.onAction?.()).not.toThrow();
    await Promise.resolve();
  });

  it('shows a danger toast when the pick failed for another reason', () => {
    PhotoPickFeedback.failed();

    const toast = toastStore.getState().toasts[0];
    expect(toast?.severity).toBe(SeverityType.Danger);
    expect(toast?.message).toBe(t().recipes.photoAddFailed);
  });
});
