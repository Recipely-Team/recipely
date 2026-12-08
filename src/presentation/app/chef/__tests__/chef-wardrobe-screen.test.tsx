import { act, type ReactTestInstance } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { ok } from '@core/result/result-helpers';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { ScreenPressOutcome } from '@application/assistant/screen/screen-press-outcome';
import { defaultChefLook } from '@domain/chef/default-chef-look';
import type { ChefStore } from '@application/chef/chef-store-contract';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { ChefWardrobeScreen } from '@presentation/app/chef';
import { en } from '@presentation/i18n/locales/en';
import { flatStyle } from '@presentation/base/test-support/flat-style';

const mockRouter = { back: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@presentation/base/hooks/auth/use-is-signed-in', () => ({ useIsSignedIn: () => true }));
jest.mock('@presentation/base/hooks/subscriptions/use-is-premium', () => ({ useIsPremium: () => false }));

function chefStore(isPremium = false) {
  const save = jest.fn(async (look: typeof defaultChefLook) => ok({ look, isPremium }));
  const store = createStore<ChefStore>(() => ({
    look: defaultChefLook,
    isPremium,
    hasLoaded: true,
    refresh: async () => undefined,
    save,
    clear: () => undefined,
  }));
  return { store, save };
}

async function render(store: ReturnType<typeof chefStore>['store']) {
  const view = renderComponent(<ChefWardrobeScreen />, { chefStore: store } as unknown as Partial<ApplicationStores>);
  await act(async () => undefined);
  return view.root;
}

const tile = (root: ReactTestInstance, name: string): ReactTestInstance => {
  const node = root.find((n) => n.props['accessibilityRole'] === 'radio' && String(n.props['accessibilityLabel']).startsWith(name) && typeof n.props['onPress'] === 'function');
  return node;
};

describe('ChefWardrobeScreen', () => {
  it('keeps the slot tabs as short pills: the tab strip never grows to fill the wide column', async () => {
    const root = await render(chefStore().store);
    const strip = root.find((n) => n.props['accessibilityRole'] === 'tablist' && n.props['horizontal'] === true);
    expect(flatStyle(strip.props['style'])).toMatchObject({ flexGrow: 0 });
    expect(flatStyle(strip.props['contentContainerStyle'])).toMatchObject({ alignItems: 'center' });
  });

  beforeEach(() => jest.clearAllMocks());

  it('puts a free item on the chef and saves it', async () => {
    const { store, save } = chefStore();
    const root = await render(store);
    await act(async () => (tile(root, en.chef.items.mint).props['onPress'] as () => void)());
    expect(save).toHaveBeenCalledWith({ ...defaultChefLook, aura: 'mint' });
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('opens the paywall for a premium item instead of wearing it', async () => {
    const { store, save } = chefStore();
    const root = await render(store);
    await act(async () => (tile(root, en.chef.items.lilac).props['onPress'] as () => void)());
    expect(mockRouter.push).toHaveBeenCalledWith('/premium');
    expect(save).not.toHaveBeenCalled();
  });

  it('marks the worn item as equipped and labels every tile free or premium', async () => {
    const { store } = chefStore();
    const root = await render(store);
    expect(tile(root, en.chef.items.peach).props['accessibilityState']).toEqual({ checked: true });
    expect(String(tile(root, en.chef.items.cobalt).props['accessibilityLabel'])).toContain(en.chef.premium);
  });

  it('shows no lock on premium items once the account has premium', async () => {
    const free = await render(chefStore(false).store);
    expect(tile(free, en.chef.items.lilac).props['accessibilityHint']).toBe(en.chef.lockHint);

    const premium = await render(chefStore(true).store);
    expect(tile(premium, en.chef.items.lilac).props['accessibilityHint']).toBeUndefined();
    expect(String(tile(premium, en.chef.items.lilac).props['accessibilityLabel'])).toContain(en.chef.premium);
  });

  it('lets the assistant open a tab and dress the chef by voice, like a tap', async () => {
    const { store, save } = chefStore();
    const registry = new AssistantActionRegistry();
    renderComponent(<ChefWardrobeScreen />, { chefStore: store, assistantActionRegistry: registry } as unknown as Partial<ApplicationStores>);
    await act(async () => undefined);

    const controls = registry.screenElements.snapshot().controls;
    expect(controls).toEqual(expect.arrayContaining([en.chef.tabs.top, en.chef.done, en.chef.back]));
    await act(async () => {
      expect(registry.screenElements.press(en.chef.tabs.top).outcome).toBe(ScreenPressOutcome.Pressed);
    });
    await act(async () => {
      expect(registry.screenElements.press(en.chef.items.stripe).outcome).toBe(ScreenPressOutcome.Pressed);
    });
    expect(save).toHaveBeenCalledWith({ ...defaultChefLook, top: 'stripe' });
  });
});
