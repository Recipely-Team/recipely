/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) };
let mockParams: { ruleId?: string } = {};
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => mockParams }));
const mockGuard = jest.fn();
jest.mock('@presentation/app/automations/shared/hooks/use-automations-guard', () => ({ useAutomationsGuard: (isMissing: boolean) => mockGuard(isMissing) }));
const mockToast = jest.fn();
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: (failure: unknown) => mockToast(failure) }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { StoreStatus } from '@application/store/store-status';
import { dmRuleOf } from '@application/instagram/__fixtures__/instagram-fixtures';
import type { ApplicationStores } from '@application/di/application-stores';
import { DmSendStatus } from '@domain/instagram/activity/dm-send-status';
import { RoutePaths } from '@presentation/base/constants';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { SendFilter } from '@presentation/app/automations/activity/model/send-filter';
import { useAutomationActivity } from '@presentation/app/automations/activity/hooks/use-automation-activity';

const sendOf = (id: string, status: typeof DmSendStatus.Sent | typeof DmSendStatus.Failed) => ({
  id,
  commenterUsername: 'ayse_k',
  commentText: 'tarif',
  status,
  reason: null,
  publicReplied: false,
  createdAt: new Date(0),
});

const setup = (options: { sends?: unknown; opened?: unknown; isExpired?: boolean } = {}) => {
  const actions = {
    openRule: jest.fn(async () => undefined),
    loadSends: jest.fn(async () => undefined),
    loadMoreSends: jest.fn(async () => undefined),
    setEnabled: jest.fn(async () => ok(undefined) as unknown),
  };
  const automationsStore = createStore(() => ({
    opened: options.opened ?? { status: StoreStatus.Loaded, rule: dmRuleOf() },
    sends: options.sends ?? { status: StoreStatus.Loaded, items: [sendOf('a', DmSendStatus.Sent), sendOf('b', DmSendStatus.Failed)] },
    ...actions,
  }));
  const instagramStore = createStore(() => ({
    connection: { status: StoreStatus.Loaded, connection: { isExpired: options.isExpired ?? false } },
  }));
  const hook = renderHookIn(useAutomationActivity, { automationsStore, instagramStore } as unknown as Partial<ApplicationStores>);
  return { hook, actions };
};

describe('useAutomationActivity', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { ruleId: 'rule-1' };
    mockRouter.canGoBack.mockReturnValue(true);
  });

  it('opens the rule and loads its sends when the page mounts', () => {
    const { actions } = setup();

    expect(actions.openRule).toHaveBeenCalledWith('rule-1');
    expect(actions.loadSends).toHaveBeenCalledWith('rule-1');
    expect(mockGuard).toHaveBeenCalledWith(false);
  });

  it('asks nothing of the backend and sends the user away when the link carries no rule id', () => {
    mockParams = {};

    const { actions, hook } = setup();
    act(() => hook.current.onRetry());

    expect(actions.openRule).not.toHaveBeenCalled();
    expect(actions.loadSends).not.toHaveBeenCalled();
    expect(mockGuard).toHaveBeenCalledWith(true);
  });

  it('shows every send under All, only the delivered under Sent and only the failed under Failed', () => {
    const { hook } = setup();

    expect(hook.current.shown.map((s) => s.id)).toEqual(['a', 'b']);
    act(() => hook.current.setFilter(SendFilter.Sent));
    expect(hook.current.shown.map((s) => s.id)).toEqual(['a']);
    act(() => hook.current.setFilter(SendFilter.Failed));
    expect(hook.current.shown.map((s) => s.id)).toEqual(['b']);
  });

  it('shows nothing while the sends have not loaded', () => {
    const { hook } = setup({ sends: { status: StoreStatus.Loading } });

    expect(hook.current.shown).toEqual([]);
  });

  it('reports the connection as paused once the Instagram token has expired', () => {
    expect(setup({ isExpired: true }).hook.current.isPaused).toBe(true);
    expect(setup({ isExpired: false }).hook.current.isPaused).toBe(false);
  });

  it('goes back when it can, and to Automations when the page was opened cold', () => {
    const { hook } = setup();

    hook.current.onBack();
    expect(mockRouter.back).toHaveBeenCalled();

    mockRouter.canGoBack.mockReturnValue(false);
    hook.current.onBack();
    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.automations);
  });

  it('opens the editor for this rule', () => {
    const { hook } = setup();

    hook.current.onEdit();

    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: RoutePaths.automationEdit, params: { ruleId: 'rule-1' } });
  });

  it('switches the rule and stays quiet when that works', async () => {
    const { hook, actions } = setup();

    await act(async () => hook.current.onToggle(false));

    expect(actions.setEnabled).toHaveBeenCalledWith(expect.anything(), false);
    expect(mockToast).not.toHaveBeenCalled();
  });

  it('tells the user when the switch could not be saved', async () => {
    const failure = new NetworkFailure('offline');
    const { hook, actions } = setup();
    actions.setEnabled.mockResolvedValue(fail(failure));

    await act(async () => hook.current.onToggle(true));

    expect(mockToast).toHaveBeenCalledWith(failure);
  });

  it('ignores the switch while the rule has not opened', async () => {
    const { hook, actions } = setup({ opened: { status: StoreStatus.Loading } });

    await act(async () => hook.current.onToggle(true));

    expect(actions.setEnabled).not.toHaveBeenCalled();
  });

  it('loads the next page of sends when the list is scrolled to the end', () => {
    const { hook, actions } = setup();

    hook.current.onEndReached();

    expect(actions.loadMoreSends).toHaveBeenCalled();
  });

  it('retries both requests', () => {
    const { hook, actions } = setup();
    actions.openRule.mockClear();
    actions.loadSends.mockClear();

    hook.current.onRetry();

    expect(actions.openRule).toHaveBeenCalledWith('rule-1');
    expect(actions.loadSends).toHaveBeenCalledWith('rule-1');
  });
});
