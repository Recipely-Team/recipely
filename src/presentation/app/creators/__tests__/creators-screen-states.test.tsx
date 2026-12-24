/**
 * CreatorsScreen — the faces the list can be in besides "loaded": loading,
 * a failed load that retries, a failed next page, and the wide web heading.
 */
import { act } from 'react-test-renderer';
import { create } from 'zustand';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import { loadedList } from '@application/store/paging/loaded-list';
import { creatorPageOf } from '@application/__fixtures__/creator-page-of';
import { creatorSummaryOf } from '@application/__fixtures__/creator-summary-of';
import type { CreatorsStore } from '@application/creators/creators-store-contract';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { CreatorsScreen } from '@presentation/app/creators';
import { t } from '@presentation/i18n';

jest.mock('@presentation/base/widgets/navigation/shopping-cart-button', () => ({ ShoppingCartButton: () => null }));
jest.mock('@presentation/base/widgets/navigation/notifications-bell-button', () => ({ NotificationsBellButton: (): null => null }));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(() => effect(), [effect]),
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
}));

const storeWith = (creators: CreatorsStore['creators']) =>
  create<CreatorsStore>(() => ({
    creators,
    load: jest.fn(async () => undefined),
    refresh: jest.fn(async () => undefined),
    loadMore: jest.fn(async () => undefined),
  }));

afterEach(async () => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
});

describe('CreatorsScreen faces', () => {
  it('shows placeholders, not the coming-soon card, while the first load is on its way', () => {
    const { root } = renderComponent(<CreatorsScreen />, { creatorsStore: storeWith({ status: StoreStatus.Loading }) });

    expect(textContent(root)).not.toContain(t().creators.comingSoon.title);
    expect(textContent(root)).not.toContain('Creator 1');
  });

  it('says the load failed and refreshes from the retry button', () => {
    const creatorsStore = storeWith({ status: StoreStatus.Error, failure: new NetworkFailure('offline') });
    const { root } = renderComponent(<CreatorsScreen />, { creatorsStore });
    const before = jest.mocked(creatorsStore.getState().refresh).mock.calls.length;

    pressByText(root, t().errors.retry);

    expect(jest.mocked(creatorsStore.getState().refresh).mock.calls.length).toBe(before + 1);
  });

  it('keeps the creators on screen and offers a retry when only the next page failed', () => {
    const page = loadedList(creatorPageOf([creatorSummaryOf('1')]));
    const creatorsStore = storeWith({ ...page, moreFailure: new NetworkFailure('offline') });
    const { root } = renderComponent(<CreatorsScreen />, { creatorsStore });
    const before = jest.mocked(creatorsStore.getState().loadMore).mock.calls.length;

    expect(textContent(root)).toContain('Creator 1');
    pressByText(root, t().errors.retry);

    expect(jest.mocked(creatorsStore.getState().loadMore).mock.calls.length).toBe(before + 1);
  });

  it('draws the web heading with its subtitle once there are chefs, and without while there are none', () => {
    const withChefs = renderComponent(inLayout(<CreatorsScreen />), { creatorsStore: storeWith(loadedList(creatorPageOf([creatorSummaryOf('1')]))) });
    expect(textContent(withChefs.root)).toEqual(expect.arrayContaining([t().creators.title, t().creators.listSubtitle]));

    const none = renderComponent(inLayout(<CreatorsScreen />), { creatorsStore: storeWith(loadedList(creatorPageOf([]))) });
    expect(textContent(none.root)).not.toContain(t().creators.listSubtitle);
  });

  it('dims the apply button while it is pressed', () => {
    const { root } = renderComponent(<CreatorsScreen />, { creatorsStore: storeWith(loadedList(creatorPageOf([]))) });
    const styles = (pressed: boolean): string => JSON.stringify(resolvePressStyles(root, { pressed }));

    expect(styles(true)).not.toBe(styles(false));
  });

  it('tells the assistant which chefs are listed, and that the list is still loading while it is', () => {
    const registry = new AssistantActionRegistry();
    renderComponent(<CreatorsScreen />, { creatorsStore: storeWith(loadedList(creatorPageOf([creatorSummaryOf('1'), creatorSummaryOf('2')]))), assistantActionRegistry: registry });
    expect(registry.screenContext).toContain('1) Creator 1 2) Creator 2');
    expect(registry.screenReading).toContain('Creator 2');

    const loading = new AssistantActionRegistry();
    renderComponent(<CreatorsScreen />, { creatorsStore: storeWith({ status: StoreStatus.Loading }), assistantActionRegistry: loading });
    expect(loading.screenContext).toContain('=loading');
  });

  it('tells the assistant the load failed rather than that there are no chefs', () => {
    const registry = new AssistantActionRegistry();
    renderComponent(<CreatorsScreen />, { creatorsStore: storeWith({ status: StoreStatus.Error, failure: new NetworkFailure('offline') }), assistantActionRegistry: registry });

    expect(registry.screenContext).toContain('=failed');
  });
});
