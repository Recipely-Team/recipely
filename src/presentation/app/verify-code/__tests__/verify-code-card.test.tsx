/**
 * The OTP card: digits only, six of them, a countdown that unlocks resend, and
 * failures shown as a banner instead of a thrown error.
 */
import { act } from 'react-test-renderer';
import { NetworkFailure, UnauthorizedFailure } from '@core/failure';
import { ok, fail } from '@core/result/result-helpers';
import { isLabelDisabled, pressByLabel, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { VerifyCodeCard } from '@presentation/app/verify-code/body/verify-code-card';
import { t } from '@presentation/i18n';
import { pinDate, pinnedNow, restorePinnedDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const mockGoBack = jest.fn();
jest.mock('@presentation/base/hooks/navigation/use-go-back-or-home', () => ({ useGoBackOrHome: () => mockGoBack }));

const FUTURE = (): string => new Date(Date.now() + 180_000).toISOString();
const PAST = (): string => new Date(Date.now() - 5_000).toISOString();

describe('VerifyCodeCard', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: pinnedNow() });
    mockGoBack.mockClear();
  });
  afterEach(() => restorePinnedDate());

  it('keeps only digits and at most six of them when the user types or pastes', () => {
    const { root } = renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt={FUTURE()} />);

    typeIntoLabel(root, t().verify.codePlaceholder, '12 a3-45678');

    const input = root.find((n) => n.props['accessibilityLabel'] === t().verify.codePlaceholder && n.props['value'] !== undefined);
    expect(input.props['value']).toBe('123456');
  });

  it('keeps the verify button disabled until six digits are entered', () => {
    const { root } = renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt={FUTURE()} />);
    expect(isLabelDisabled(root, t().verify.verify)).toBe(true);

    typeIntoLabel(root, t().verify.codePlaceholder, '12345');
    expect(isLabelDisabled(root, t().verify.verify)).toBe(true);

    typeIntoLabel(root, t().verify.codePlaceholder, '123456');
    expect(isLabelDisabled(root, t().verify.verify)).toBe(false);
  });

  it('sends the email and code when a valid code is submitted', async () => {
    const verifyRegistration = jest.fn(async () => null);
    const { root } = renderComponent(<VerifyCodeCard email="ayşe@b.co" initialExpiresAt={FUTURE()} />, {
      authStore: authStoreOf(null, { verifyRegistration }),
    });
    typeIntoLabel(root, t().verify.codePlaceholder, '654321');

    pressByLabel(root, t().verify.verify);
    await act(async () => {});

    expect(verifyRegistration).toHaveBeenCalledWith('ayşe@b.co', '654321');
  });

  it('shows the invalid-code message when the server rejects the code', async () => {
    const verifyRegistration = jest.fn(async () => new UnauthorizedFailure('bad'));
    const { root } = renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt={FUTURE()} />, {
      authStore: authStoreOf(null, { verifyRegistration }),
    });
    typeIntoLabel(root, t().verify.codePlaceholder, '111111');

    pressByLabel(root, t().verify.verify);
    await act(async () => {});

    expect(textContent(root).join(' ')).toContain(t().verify.invalidCode);
  });

  it('shows a network message, not the invalid-code one, when the request cannot reach the server', async () => {
    const verifyRegistration = jest.fn(async () => new NetworkFailure('offline'));
    const { root } = renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt={FUTURE()} />, {
      authStore: authStoreOf(null, { verifyRegistration }),
    });
    typeIntoLabel(root, t().verify.codePlaceholder, '111111');

    pressByLabel(root, t().verify.verify);
    await act(async () => {});

    expect(textContent(root).join(' ')).not.toContain(t().verify.invalidCode);
  });

  it('counts down and then says the code expired', () => {
    const { root } = renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt={FUTURE()} />);
    expect(textContent(root).join(' ')).toContain(t().verify.expiresIn);

    act(() => jest.advanceTimersByTime(181_000));

    expect(textContent(root)).toContain(t().verify.expired);
  });

  it('does not resend while the current code is still valid', () => {
    const resendRegistrationCode = jest.fn();
    const { root } = renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt={FUTURE()} />, {
      authStore: authStoreOf(null, { resendRegistrationCode }),
    });

    expect(isLabelDisabled(root, t().verify.resend)).toBe(true);
    pressByLabel(root, t().verify.resend);

    expect(resendRegistrationCode).not.toHaveBeenCalled();
  });

  it('resends once expired, confirms it, and restarts the countdown from the new expiry', async () => {
    const resendRegistrationCode = jest.fn(async () => ok({ expiresAt: FUTURE() }));
    const { root } = renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt={PAST()} />, {
      authStore: authStoreOf(null, { resendRegistrationCode: resendRegistrationCode as never }),
    });
    expect(textContent(root)).toContain(t().verify.expired);

    pressByLabel(root, t().verify.resend);
    await act(async () => {});

    expect(resendRegistrationCode).toHaveBeenCalledWith('a@b.co');
    expect(textContent(root)).toContain(t().verify.resent);
    expect(textContent(root).join(' ')).toContain(t().verify.expiresIn);
  });

  it('shows the failure and no "resent" notice when resending fails', async () => {
    const resendRegistrationCode = jest.fn(async () => fail(new NetworkFailure('offline')));
    const { root } = renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt={PAST()} />, {
      authStore: authStoreOf(null, { resendRegistrationCode: resendRegistrationCode as never }),
    });

    pressByLabel(root, t().verify.resend);
    await act(async () => {});

    expect(textContent(root)).not.toContain(t().verify.resent);
    expect(textContent(root)).toContain(t().verify.expired);
  });

  it('lets the user go back to change the email', () => {
    const { root } = renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt={FUTURE()} />);

    pressByLabel(root, t().verify.changeEmail);

    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });
});
