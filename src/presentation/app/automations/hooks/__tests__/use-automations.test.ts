/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (run: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(run, [run]),
}));
const mockConnect = { phase: 'idle', connect: jest.fn() };
jest.mock('@presentation/base/hooks/instagram/use-instagram-connect', () => ({ useInstagramConnect: () => mockConnect }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn(), showSuccessToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { StoreStatus } from '@application/store/store-status';
import { dmRuleOf } from '@application/instagram/__fixtures__/instagram-fixtures';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { showErrorToast, showSuccessToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { t } from '@presentation/i18n';
import { AutomationsViewKind } from '@presentation/app/automations/model/automations-view-kind';
import { useAutomations } from '@presentation/app/automations/hooks/use-automations';

const RULE = dmRuleOf({ id: 'rule-1' });
const offline = new NetworkFailure('offline');
const linked = (over: Record<string, unknown> = {}) => ({
  status: StoreStatus.Loaded,
  connection: { isConnected: true, isAvailable: true, isExpired: false, displayHandle: '@recipely', ...over },
});

const mount = (connection: unknown = linked(), rules: unknown = { status: StoreStatus.Loaded, items: [RULE] }) => {
  const instagram = { load: jest.fn(async () => undefined) };
  const automations = {
    loadRules: jest.fn(async () => undefined),
    loadMoreRules: jest.fn(async () => undefined),
    setEnabled: jest.fn(async () => ok(undefined) as unknown),
    deleteRule: jest.fn(async () => ok(undefined) as unknown),
  };
  const instagramStore = createStore(() => ({ connection, ...instagram }));
  const automationsStore = createStore(() => ({ rules, ...automations }));
  const hook = renderHookIn(useAutomations, { instagramStore, automationsStore } as unknown as Partial<ApplicationStores>);
  return { hook, instagram, automations };
};

describe('useAutomations', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouter.canGoBack.mockReturnValue(true);
  });

  describe('which view the page shows', () => {
    it.each([
      ['a link that could not be read', { status: StoreStatus.Error, failure: offline }, AutomationsViewKind.Error],
      ['a link that has not been read yet', { status: StoreStatus.Loading }, AutomationsViewKind.Loading],
      ['a feature that is switched off', linked({ isAvailable: false }), AutomationsViewKind.Unavailable],
      ['an account that is not linked', linked({ isConnected: false }), AutomationsViewKind.Locked],
      ['a linked account', linked(), AutomationsViewKind.Rules],
    ])('for %s', (_name, connection, view) => {
      expect(mount(connection).hook.current.view).toBe(view);
    });

    it('carries the failure so the page can offer Try again, and retries the link', () => {
      const { hook, instagram } = mount({ status: StoreStatus.Error, failure: offline });
      instagram.load.mockClear();

      hook.current.onRetryConnection();

      expect(hook.current.connectionFailure).toBe(offline);
      expect(instagram.load).toHaveBeenCalledTimes(1);
    });
  });

  describe('loading', () => {
    it('reads the link when the page is focused, and the rules once the account is linked', () => {
      const { instagram, automations } = mount();

      expect(instagram.load).toHaveBeenCalled();
      expect(automations.loadRules).toHaveBeenCalled();
    });

    it('does not read the rules of an account that is not linked', () => {
      const { automations } = mount(linked({ isConnected: false }));

      expect(automations.loadRules).not.toHaveBeenCalled();
    });

    it('retries the rules and loads the next page on request', () => {
      const { hook, automations } = mount();
      automations.loadRules.mockClear();

      hook.current.onRetry();
      hook.current.onEndReached();

      expect(automations.loadRules).toHaveBeenCalledTimes(1);
      expect(automations.loadMoreRules).toHaveBeenCalledTimes(1);
    });
  });

  describe('what the page knows about the account', () => {
    it('shows the handle and whether the link has expired', () => {
      const { hook } = mount(linked({ isExpired: true }));

      expect(hook.current).toMatchObject({ handle: '@recipely', isPaused: true, hasRules: true });
    });

    it('has no handle and nothing paused before the link is read', () => {
      const { hook } = mount({ status: StoreStatus.Loading });

      expect(hook.current).toMatchObject({ handle: '', isPaused: false, hasRules: false });
    });

    it('has no rules to show for an empty list or one that has not loaded', () => {
      expect(mount(linked(), { status: StoreStatus.Loaded, items: [] }).hook.current.hasRules).toBe(false);
      expect(mount(linked(), { status: StoreStatus.Loading }).hook.current.hasRules).toBe(false);
    });

    it('passes the connect flow through', () => {
      const { hook } = mount();

      expect(hook.current.phase).toBe('idle');
      expect(hook.current.connect).toBe(mockConnect.connect);
    });
  });

  describe('navigation', () => {
    it('opens a rule activity, the new-rule editor and the stats', () => {
      const { hook } = mount();

      hook.current.onOpen(RULE);
      hook.current.onNew();
      hook.current.onStats();

      expect(mockRouter.push).toHaveBeenNthCalledWith(1, RoutePaths.automationActivity('rule-1'));
      expect(mockRouter.push).toHaveBeenNthCalledWith(2, RoutePaths.automationEdit);
      expect(mockRouter.push).toHaveBeenNthCalledWith(3, RoutePaths.automationStats);
    });

    it('goes back when it can, and to the profile when opened cold', () => {
      const { hook } = mount();

      hook.current.onBack();
      expect(mockRouter.back).toHaveBeenCalled();

      mockRouter.canGoBack.mockReturnValue(false);
      hook.current.onBack();
      expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.profile);
    });
  });

  describe('switching a rule', () => {
    it('stays quiet when it saved', async () => {
      const { hook, automations } = mount();

      await act(async () => hook.current.onToggle(RULE, false));

      expect(automations.setEnabled).toHaveBeenCalledWith(RULE, false);
      expect(showErrorToast).not.toHaveBeenCalled();
    });

    it('tells the user when it could not be saved', async () => {
      const { hook, automations } = mount();
      automations.setEnabled.mockResolvedValue(fail(offline));

      await act(async () => hook.current.onToggle(RULE, true));

      expect(showErrorToast).toHaveBeenCalledWith(offline);
    });
  });

  describe('deleting a rule', () => {
    it('asks first, deletes, then closes the question and confirms', async () => {
      const { hook, automations } = mount();
      act(() => hook.current.onAskDelete(RULE));
      expect(hook.current.pendingDelete).toBe(RULE);

      await act(async () => hook.current.onConfirmDelete());

      expect(automations.deleteRule).toHaveBeenCalledWith('rule-1');
      expect(hook.current.pendingDelete).toBeNull();
      expect(hook.current.isDeleting).toBe(false);
      expect(showSuccessToast).toHaveBeenCalledWith(t().instagram.deleted);
    });

    it('closes the question and reports the failure rather than a success', async () => {
      const { hook, automations } = mount();
      automations.deleteRule.mockResolvedValue(fail(offline));
      act(() => hook.current.onAskDelete(RULE));

      await act(async () => hook.current.onConfirmDelete());

      expect(showErrorToast).toHaveBeenCalledWith(offline);
      expect(showSuccessToast).not.toHaveBeenCalled();
      expect(hook.current.pendingDelete).toBeNull();
    });

    it('deletes nothing when no question is open, and the question can be dismissed', () => {
      const { hook, automations } = mount();

      act(() => hook.current.onConfirmDelete());
      expect(automations.deleteRule).not.toHaveBeenCalled();

      act(() => hook.current.onAskDelete(RULE));
      act(() => hook.current.onCloseDelete());
      expect(hook.current.pendingDelete).toBeNull();
    });
  });
});
