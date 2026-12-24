/**
 * The OTP card driven from the keyboard: Done on a short code explains instead of sending, Done is
 * ignored while a verification is already running, the field shows focus, and a link without an
 * expiry shows no countdown.
 */
import { act } from 'react-test-renderer';
import { StoreStatus } from '@application/store/store-status';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { callProp } from '@presentation/base/test-support/node-props';
import { renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { VerifyCodeCard } from '@presentation/app/verify-code/body/verify-code-card';
import { t } from '@presentation/i18n';
import { pinDate, pinnedNow, restorePinnedDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

jest.mock('@presentation/base/hooks/navigation/use-go-back-or-home', () => ({ useGoBackOrHome: () => jest.fn() }));

const FUTURE = (): string => new Date(Date.now() + 180_000).toISOString();

const field = (root: ReturnType<typeof renderComponent>['root']) =>
  root.find((n) => n.props['accessibilityLabel'] === t().verify.codePlaceholder && n.props['returnKeyType'] === 'done');

describe('VerifyCodeCard from the keyboard', () => {
  beforeEach(() => jest.useFakeTimers({ now: pinnedNow() }));
  afterEach(() => restorePinnedDate());

  it('explains that six digits are needed, and sends nothing, when Done is pressed on a short code', async () => {
    const verifyRegistration = jest.fn(async () => null);
    const { root } = renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt={FUTURE()} />, { authStore: authStoreOf(null, { verifyRegistration }) });
    typeIntoLabel(root, t().verify.codePlaceholder, '123');

    await act(async () => void callProp(field(root), 'onSubmitEditing'));

    expect(textContent(root)).toContain(t().verify.errorCode);
    expect(verifyRegistration).not.toHaveBeenCalled();
  });

  it('sends the code when Done is pressed on a full one', async () => {
    const verifyRegistration = jest.fn(async () => null);
    const { root } = renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt={FUTURE()} />, { authStore: authStoreOf(null, { verifyRegistration }) });
    typeIntoLabel(root, t().verify.codePlaceholder, '123456');

    await act(async () => void callProp(field(root), 'onSubmitEditing'));

    expect(verifyRegistration).toHaveBeenCalledWith('a@b.co', '123456');
  });

  it('ignores Done while a verification is already running, and says it is verifying', async () => {
    const verifyRegistration = jest.fn(async () => null);
    const { root } = renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt={FUTURE()} />, {
      authStore: authStoreOf(null, { verifyRegistration, state: { status: StoreStatus.Loading } }),
    });
    typeIntoLabel(root, t().verify.codePlaceholder, '123456');

    await act(async () => void callProp(field(root), 'onSubmitEditing'));

    expect(verifyRegistration).not.toHaveBeenCalled();
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().verify.verifying).length).toBeGreaterThan(0);
  });

  it('highlights the field while it has focus and drops the highlight on blur', () => {
    const { root } = renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt={FUTURE()} />);
    const border = () => flatStyle(field(root).props['style']).borderColor;
    const resting = border();

    act(() => void callProp(field(root), 'onFocus'));
    const focused = border();
    act(() => void callProp(field(root), 'onBlur'));

    expect(focused).not.toBe(resting);
    expect(border()).toBe(resting);
  });

  it('starts no countdown timer when the link carries no expiry', () => {
    renderComponent(<VerifyCodeCard email="a@b.co" initialExpiresAt="" />);

    act(() => jest.advanceTimersByTime(5_000));

    expect(jest.getTimerCount()).toBe(0);
  });
});
