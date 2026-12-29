/** The wardrobe by window and text size, leaving it, and a failed save. */
import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { fail, ok } from '@core/result/result-helpers';
import { NetworkFailure } from '@core/failure/kinds/network-failure';
import { defaultChefLook } from '@domain/chef/default-chef-look';
import type { ChefStore } from '@application/chef/chef-store-contract';
import type { ApplicationStores } from '@application/di/application-stores';
import { ChefWardrobeScreen } from '@presentation/app/chef';
import { isHostNode } from '@presentation/base/test-support/node-props';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

let mockFontScale = 1;
const mockRouter = { back: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 390, height: 844, scale: 3, fontScale: mockFontScale }),
}));
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@presentation/base/hooks/auth/use-is-signed-in', () => ({ useIsSignedIn: () => true }));
jest.mock('@presentation/base/hooks/subscriptions/use-is-premium', () => ({ useIsPremium: () => false }));

const storeWith = (saved: 'ok' | 'fail') =>
  createStore<ChefStore>(() => ({
    look: defaultChefLook,
    isPremium: false,
    hasLoaded: true,
    refresh: async () => undefined,
    save: async (look) => (saved === 'ok' ? ok({ look, isPremium: false }) : fail(new NetworkFailure())),
    clear: () => undefined,
  }));

const mount = async (element: React.ReactElement, saved: 'ok' | 'fail' = 'ok') => {
  const view = renderComponent(element, { chefStore: storeWith(saved) } as unknown as Partial<ApplicationStores>);
  await act(async () => undefined);
  return view.root;
};

const tilesPerRow = (root: Awaited<ReturnType<typeof mount>>): number => {
  const grid = root.find((node) => node.props['accessibilityRole'] === 'radiogroup');
  const firstRow = grid.findAll((node) => isHostNode(node) && flatStyle(node.props['style'])['flexDirection'] === 'row')[0];
  if (firstRow === undefined) return 0;
  return firstRow.findAll((node) => node.props['accessibilityRole'] === 'radio' && typeof node.props['onPress'] === 'function').length;
};

beforeEach(() => {
  jest.clearAllMocks();
  mockFontScale = 1;
});
afterEach(() => jest.restoreAllMocks());

describe('ChefWardrobeScreen layouts', () => {
  it('lays the tiles out in more columns on a wide window than on a phone', async () => {
    const phone = tilesPerRow(await mount(<ChefWardrobeScreen />));
    const wide = tilesPerRow(await mount(inLayout(<ChefWardrobeScreen />)));

    expect(wide).toBeGreaterThan(phone);
  });

  it('uses fewer columns at large system text so the names stay readable', async () => {
    const normal = tilesPerRow(await mount(<ChefWardrobeScreen />));
    mockFontScale = 2;

    expect(tilesPerRow(await mount(<ChefWardrobeScreen />))).toBeLessThan(normal);
  });

  it('keeps a wide window readable at large text too, with fewer columns than at normal size', async () => {
    const normal = tilesPerRow(await mount(inLayout(<ChefWardrobeScreen />)));
    mockFontScale = 2;

    expect(tilesPerRow(await mount(inLayout(<ChefWardrobeScreen />)))).toBeLessThan(normal);
  });

  it('leaves through either the back button or "Done", and stays put when there is nowhere to go back to', async () => {
    const root = await mount(<ChefWardrobeScreen />);
    pressByLabel(root, t().chef.back);
    pressByText(root, t().chef.done);
    expect(mockRouter.back).toHaveBeenCalledTimes(2);

    mockRouter.canGoBack.mockReturnValue(false);
    pressByText(root, t().chef.done);
    expect(mockRouter.back).toHaveBeenCalledTimes(2);
  });

  it('says the look could not be saved when saving fails', async () => {
    const root = await mount(<ChefWardrobeScreen />, 'fail');
    const free = root.find((node) => node.props['accessibilityRole'] === 'radio' && String(node.props['accessibilityLabel']).startsWith(t().chef.items.mint) && typeof node.props['onPress'] === 'function');

    await act(async () => (free.props['onPress'] as () => void)());

    expect(textContent(root)).toContain(t().chef.saveFailed);
  });
});
