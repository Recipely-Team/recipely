import { NetworkFailure } from '@core/failure';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { t } from '@presentation/i18n';

describe('showErrorToast', () => {
  afterEach(() => {
    toastStore.getState().clear();
  });

  it('offers no action when the caller has nothing to retry', () => {
    showErrorToast(new NetworkFailure('offline'));

    const toast = toastStore.getState().toasts[0];
    expect(toast?.actionLabel).toBeUndefined();
    expect(toast?.onAction).toBeUndefined();
  });

  it('labels the retry action with the default word when the caller gives none', () => {
    const onRetry = jest.fn();

    showErrorToast(new NetworkFailure('offline'), { onRetry });
    toastStore.getState().toasts[0]?.onAction?.();

    expect(toastStore.getState().toasts[0]?.actionLabel).toBe(t().errors.retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('uses the caller label for the retry action when one is given', () => {
    showErrorToast(new NetworkFailure('offline'), { onRetry: jest.fn(), label: 'Try the import again' });

    expect(toastStore.getState().toasts[0]?.actionLabel).toBe('Try the import again');
  });
});
