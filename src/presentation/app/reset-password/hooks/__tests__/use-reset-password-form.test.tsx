import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { Failure } from '@shared-kernel/core';
import { NetworkFailure, NotFoundFailure, ValidationFailure } from '@core/failure';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { en } from '@presentation/i18n/locales/en';
import { useResetPasswordForm } from '@presentation/app/reset-password/hooks/use-reset-password-form';

const setup = (outcome: Failure | null = null) => {
  const resetPassword = jest.fn(async () => outcome);
  const authStore = createStore(() => ({ resetPassword }));
  const hook = renderHookIn(() => useResetPasswordForm('token-1'), { authStore } as unknown as Partial<ApplicationStores>);
  return { hook, resetPassword };
};

const fill = (hook: ReturnType<typeof setup>['hook'], password: string, confirm: string) => {
  act(() => hook.current.setNewPassword(password));
  act(() => hook.current.setConfirmPassword(confirm));
};

describe('useResetPasswordForm', () => {
  it('starts empty, idle and without an error', () => {
    const { hook } = setup();
    expect(hook.current).toMatchObject({ newPassword: '', confirmPassword: '', loading: false, succeeded: false, error: undefined });
  });

  it('refuses a password that is too short without calling the server', async () => {
    const { hook, resetPassword } = setup();
    fill(hook, 'short', 'short');
    await act(async () => hook.current.submit());
    expect(hook.current.error).toBe(en.resetPassword.tooShort);
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it('refuses two passwords that differ', async () => {
    const { hook, resetPassword } = setup();
    fill(hook, 'longenough1', 'longenough2');
    await act(async () => hook.current.submit());
    expect(hook.current.error).toBe(en.resetPassword.mismatch);
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it('sends the token and the new password and reports success', async () => {
    const { hook, resetPassword } = setup(null);
    fill(hook, 'yeni-şifre-123', 'yeni-şifre-123');
    await act(async () => hook.current.submit());
    expect(resetPassword).toHaveBeenCalledWith('token-1', 'yeni-şifre-123');
    expect(hook.current.succeeded).toBe(true);
    expect(hook.current.loading).toBe(false);
    expect(hook.current.error).toBeUndefined();
  });

  it.each([
    ['an unknown token', new NotFoundFailure('gone')],
    ['an expired token', new ValidationFailure('expired')],
  ])('says the link no longer works for %s', async (_name, failure) => {
    const { hook } = setup(failure);
    fill(hook, 'longenough1', 'longenough1');
    await act(async () => hook.current.submit());
    expect(hook.current.error).toBe(en.resetPassword.invalidOrExpired);
    expect(hook.current.succeeded).toBe(false);
  });

  it('shows the generic copy for a failure it has no special words for', async () => {
    const { hook } = setup(new NetworkFailure());
    fill(hook, 'longenough1', 'longenough1');
    await act(async () => hook.current.submit());
    expect(hook.current.error).toBeDefined();
    expect(hook.current.error).not.toBe(en.resetPassword.invalidOrExpired);
    expect(hook.current.loading).toBe(false);
  });

  it('clears an earlier error when a valid retry goes out, and lets the form clear it by hand', async () => {
    const { hook } = setup();
    fill(hook, 'short', 'short');
    await act(async () => hook.current.submit());
    expect(hook.current.error).toBeDefined();
    fill(hook, 'longenough1', 'longenough1');
    await act(async () => hook.current.submit());
    expect(hook.current.error).toBeUndefined();
    act(() => hook.current.setError('x'));
    expect(hook.current.error).toBe('x');
  });
});
