/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
  usePathname: () => '/diet',
  useFocusEffect: (callback: () => void) => {
    jest.requireActual<typeof import('react')>('react').useEffect(callback, [callback]);
  },
}));

import { act } from 'react-test-renderer';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { dietProfileOf } from '@application/diet/diet-profile-of';
import { dietStore } from '@application/diet/diet-store';
import { Diet } from '@domain/diet/diet';
import DietScreen from '@presentation/app/diet';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { pressByLabel, renderComponent, resolvePressStyles } from '@presentation/base/test-support/render-component';
import { userOf } from '@presentation/base/test-support/user-of';
import { t } from '@presentation/i18n';

const checked = (root: ReturnType<typeof renderComponent>['root'], label: string): unknown =>
  root.findAll((n) => n.props['accessibilityLabel'] === label && n.props['accessibilityState'] !== undefined)[0]?.props['accessibilityState'];
const press = async (root: ReturnType<typeof renderComponent>['root'], label: string): Promise<void> => {
  await act(async () => pressByLabel(root, label));
};

describe('DietScreen', () => {
  afterEach(() => dietStore.setState({ byPerson: {} }));

  it('saves each tap: one way of eating, any number of things avoided', async () => {
    const assistantActionRegistry = new AssistantActionRegistry();
    const { root } = renderComponent(<DietScreen />, { assistantActionRegistry });

    await press(root, t().diet.diets.vegan);
    await press(root, t().diet.diets.pescatarian);
    await press(root, 'Milk');
    await press(root, 'Gluten');
    await press(root, 'Milk');

    expect(checked(root, t().diet.diets.pescatarian)).toEqual({ checked: true });
    expect(checked(root, t().diet.diets.vegan)).toEqual({ checked: false });
    expect(checked(root, 'Gluten')).toEqual({ checked: true });
    expect(dietProfileOf(dietStore.getState().byPerson, null).value).toEqual({ diet: Diet.Pescatarian, avoids: ['gluten'] });
    expect(assistantActionRegistry.screenContext).toContain('diet=pescatarian avoids=gluten');
    expect(assistantActionRegistry.screenReading).toContain(t().diet.kinds.gluten);
    expect(JSON.stringify(resolvePressStyles(root, { pressed: true }))).not.toBe(JSON.stringify(resolvePressStyles(root, {})));
  });

  it('saves a signed-in person under their own account', async () => {
    const { root } = renderComponent(<DietScreen />, { authStore: authStoreOf(userOf()) });
    await press(root, t().diet.diets.vegan);
    expect(Object.keys(dietStore.getState().byPerson)).toEqual(['user-1']);
  });
});
