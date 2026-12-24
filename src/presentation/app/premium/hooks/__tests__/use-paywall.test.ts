/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showSuccessToast: jest.fn() }));
jest.mock('@presentation/base/hooks/subscriptions/use-is-premium', () => ({ useIsPremium: () => false }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { FailureCode, NetworkFailure, type Failure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { PremiumProductIds } from '@application/subscriptions/premium-product-ids';
import type { ApplicationStores } from '@application/di/application-stores';
import type { SubscriptionProduct } from '@domain/subscriptions/subscription-product';
import { RoutePaths } from '@presentation/base/constants';
import { showSuccessToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { t } from '@presentation/i18n';
import { PaywallPhase } from '@presentation/app/premium/model/paywall-phase';
import { usePaywall } from '@presentation/app/premium/hooks/use-paywall';

const PLAN = { id: PremiumProductIds.Yearly } as SubscriptionProduct;

const mount = (plans: readonly SubscriptionProduct[] | Failure = [PLAN]) => {
  const actions = {
    loadPlans: jest.fn(async () => (Array.isArray(plans) ? ok(plans) : fail(plans as Failure))),
    purchase: jest.fn(async (_id: string) => ok(undefined) as unknown),
    restore: jest.fn(async () => ok({}) as unknown),
  };
  const premiumStore = createStore(() => ({ entitlement: null, ...actions }));
  const hook = renderHookIn(usePaywall, { premiumStore } as unknown as Partial<ApplicationStores>);
  return { hook, ...actions };
};

const ready = async (options?: Parameters<typeof mount>[0]) => {
  const view = mount(options);
  await act(async () => undefined);
  return view;
};

describe('usePaywall', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouter.canGoBack.mockReturnValue(true);
  });

  describe('loading the plans', () => {
    it('shows them, with the yearly one chosen, once the store answers', async () => {
      const { hook } = await ready();

      expect(hook.current).toMatchObject({ phase: PaywallPhase.Ready, plans: [PLAN], selected: PremiumProductIds.Yearly });
    });

    it.each([
      ['no plans', [] as SubscriptionProduct[]],
      ['a failure', new NetworkFailure('offline')],
    ])('says it is unavailable when the store answers with %s', async (_name, answer) => {
      const { hook } = await ready(answer);

      expect(hook.current.phase).toBe(PaywallPhase.Unavailable);
    });

    it('does not touch the page once it was left before the plans arrived', async () => {
      const { hook, loadPlans } = mount();
      let release: (value: unknown) => void = () => undefined;
      loadPlans.mockImplementation(() => new Promise<never>((resolve) => { release = resolve as (value: unknown) => void; }));
      const late = renderHookIn(usePaywall, {
        premiumStore: createStore(() => ({ entitlement: null, loadPlans, purchase: jest.fn(), restore: jest.fn() })),
      } as unknown as Partial<ApplicationStores>);
      expect(hook.current.phase).toBe(PaywallPhase.Loading);

      late.unmount();
      await act(async () => release(ok([PLAN])));

      expect(late.current.phase).toBe(PaywallPhase.Loading);
      expect(late.current.plans).toEqual([]);
    });
  });

  it('chooses another plan', async () => {
    const { hook } = await ready();

    act(() => hook.current.select('monthly'));

    expect(hook.current.selected).toBe('monthly');
  });

  describe('buying', () => {
    it('buys the chosen plan and welcomes the new subscriber', async () => {
      const { hook, purchase } = await ready();

      await act(async () => hook.current.purchase());

      expect(purchase).toHaveBeenCalledWith(PremiumProductIds.Yearly);
      expect(showSuccessToast).toHaveBeenCalledWith(t().premium.welcome);
    });

    it('stays quiet when the user closed the store sheet themselves', async () => {
      const { hook, purchase } = await ready();
      purchase.mockResolvedValue(fail({ code: FailureCode.Cancelled } as Failure));

      await act(async () => hook.current.purchase());

      expect(hook.current.message).toBeNull();
      expect(hook.current.phase).toBe(PaywallPhase.Ready);
    });

    it('says the purchase failed for any other refusal, and lets the user try again', async () => {
      const { hook, purchase } = await ready();
      purchase.mockResolvedValue(fail(new NetworkFailure('offline')));

      await act(async () => hook.current.purchase());

      expect(hook.current.message).toBe(t().premium.purchaseFailed);
      expect(hook.current.phase).toBe(PaywallPhase.Ready);
    });
  });

  describe('restoring', () => {
    it('welcomes back a subscriber whose purchase was found', async () => {
      const { hook } = await ready();

      await act(async () => hook.current.restore());

      expect(showSuccessToast).toHaveBeenCalledWith(t().premium.welcome);
    });

    it('says there was nothing to restore', async () => {
      const { hook, restore } = await ready();
      restore.mockResolvedValue(ok(null));

      await act(async () => hook.current.restore());

      expect(hook.current.message).toBe(t().premium.nothingToRestore);
      expect(showSuccessToast).not.toHaveBeenCalled();
    });

    it('says it failed when the store could not be asked', async () => {
      const { hook, restore } = await ready();
      restore.mockResolvedValue(fail(new NetworkFailure('offline')));

      await act(async () => hook.current.restore());

      expect(hook.current.message).toBe(t().premium.purchaseFailed);
    });
  });

  describe('leaving', () => {
    it('goes back when there is somewhere to go back to', async () => {
      const { hook } = await ready();

      hook.current.close();

      expect(mockRouter.back).toHaveBeenCalled();
    });

    it('opens the profile when the page was the first one opened', async () => {
      mockRouter.canGoBack.mockReturnValue(false);
      const { hook } = await ready();

      hook.current.close();

      expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.profile);
    });
  });
});
