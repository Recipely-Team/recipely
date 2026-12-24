/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { FridgeAvailability } from '@application/fridge/fridge-availability';
import { FridgeCameraButton } from '@presentation/app/recipes/items/banners/fridge-camera-button';
import { RoutePaths } from '@presentation/base/constants';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const mount = (availability: string): { root: ReturnType<typeof renderComponent>['root']; check: jest.Mock } => {
  const check = jest.fn(async () => undefined);
  const fridgeStore = createStore(() => ({ availability, checkAvailability: check }));
  const { root } = renderComponent(<FridgeCameraButton />, { fridgeStore } as unknown as Partial<ApplicationStores>);
  return { root, check };
};

describe('FridgeCameraButton', () => {
  beforeEach(() => mockPush.mockClear());

  it('is hidden while the fridge feature is off', () => {
    const { root } = mount(FridgeAvailability.Off);

    expect(textContent(root)).toHaveLength(0);
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().fridge.bannerA11y)).toHaveLength(0);
  });

  it('asks the feature flag while it is still unknown, and shows nothing until the answer', () => {
    const { root, check } = mount(FridgeAvailability.Unknown);

    expect(check).toHaveBeenCalledTimes(1);
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().fridge.bannerA11y)).toHaveLength(0);
  });

  it('opens the fridge scanner when the feature is on, dimming while pressed', () => {
    const { root, check } = mount(FridgeAvailability.On);

    pressByLabel(root, t().fridge.bannerA11y);

    expect(mockPush).toHaveBeenCalledWith(RoutePaths.fridge);
    expect(check).not.toHaveBeenCalled();
    const [pressed] = resolvePressStyles(root, { pressed: true });
    expect(flatStyle(pressed).opacity).toBe(opacities.pressedSubtle);
  });
});
