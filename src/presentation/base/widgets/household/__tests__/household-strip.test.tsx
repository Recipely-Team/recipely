/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { AppState } from 'react-native';
import { act } from 'react-test-renderer';
import { fakeHouseholdRepository } from '@application/__fixtures__/fake-household-repository';
import { householdStoreOf } from '@application/__fixtures__/household-store-of';
import { NetworkFailure } from '@core/failure';
import { fail } from '@core/result/result-helpers';
import { mealPlanEntryOf } from '@domain/meal-plan/__fixtures__/meal-plan-entry-of';
import { householdOfPeople } from '@domain/households/__fixtures__/household-of-people';
import { MealAddedBy } from '@presentation/app/diary/items/plan/meal-added-by';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { userOf } from '@presentation/base/test-support/user-of';
import { HouseholdStrip } from '@presentation/base/widgets/household/household-strip';
import { t } from '@presentation/i18n';

const originalState = Object.getOwnPropertyDescriptor(AppState, 'currentState');
const setAppState = (value: string): void => void Object.defineProperty(AppState, 'currentState', { value, configurable: true });

const mount = async (names: readonly string[] | null, of: 'shopping' | 'plan' = 'shopping', isSignedIn = true) => {
  const repo = fakeHouseholdRepository(names === null ? null : householdOfPeople(names));
  const view = renderComponent(<HouseholdStrip of={of} />, { householdStore: householdStoreOf(repo), authStore: authStoreOf(isSignedIn ? userOf() : null) });
  await act(async () => undefined);
  return { repo, ...view };
};

describe('HouseholdStrip', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    setAppState('active');
  });
  afterEach(() => {
    if (originalState !== undefined) Object.defineProperty(AppState, 'currentState', originalState);
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('names everybody, and opens the household page', async () => {
    const { root } = await mount(['Ada', 'Ben', 'Cem', 'Dee']);
    expect(textContent(root)).toContain('Shared with Ada, Ben, Cem and Dee');
    expect(resolvePressStyles(root, { pressed: true }).length).toBeGreaterThan(0);
    pressByText(root, 'Shared with Ada, Ben, Cem and Dee');
    expect(mockPush).toHaveBeenCalledWith('/household');
  });

  it('alone, offers to share the shopping list and says nothing on the plan', async () => {
    expect(textContent((await mount(null)).root)).toContain(t().household.invitePrompt);
    expect(textContent((await mount(null, 'plan')).root)).toEqual([]);
  });

  it('says on the plan that servings are per person', async () => {
    expect(textContent((await mount(['Ada', 'Ben'], 'plan')).root)).toContain(t().household.each);
  });

  it('shows nothing when the household is not known, and asks nothing for a guest', async () => {
    const repo = fakeHouseholdRepository();
    repo.get.mockResolvedValue(fail(new NetworkFailure('offline')));
    const { root } = renderComponent(<HouseholdStrip of="shopping" />, { householdStore: householdStoreOf(repo), authStore: authStoreOf(userOf()) });
    await act(async () => undefined);
    expect(textContent(root)).toEqual([]);
    expect((await mount(['Ada', 'Ben'], 'shopping', false)).repo.get).not.toHaveBeenCalled();
  });

  it('asks for changes every few seconds while shared and in front, never alone or in the background', async () => {
    const shared = await mount(['Ada', 'Ben']);
    expect(shared.repo.pulse).toHaveBeenCalledTimes(1);
    await act(async () => jest.advanceTimersByTimeAsync(10_000));
    expect(shared.repo.pulse).toHaveBeenCalledTimes(3);
    setAppState('background');
    await act(async () => jest.advanceTimersByTimeAsync(20_000));
    expect(shared.repo.pulse).toHaveBeenCalledTimes(3);
    act(() => shared.renderer.unmount());

    setAppState('active');
    const alone = await mount(['Ada']);
    await act(async () => jest.advanceTimersByTimeAsync(20_000));
    expect(alone.repo.pulse).not.toHaveBeenCalled();
  });

  it('catches up at once when the app comes back', async () => {
    const listen = jest.spyOn(AppState, 'addEventListener');
    const { repo } = await mount(['Ada', 'Ben']);
    const onChange = listen.mock.calls.at(-1)?.[1] as (state: string) => void;
    await act(async () => onChange('background'));
    expect(repo.pulse).toHaveBeenCalledTimes(1);
    await act(async () => onChange('active'));
    expect(repo.pulse).toHaveBeenCalledTimes(2);
    listen.mockRestore();
  });

  it('names who planned a meal, when it was somebody else', async () => {
    const householdStore = householdStoreOf(fakeHouseholdRepository(householdOfPeople(['Ada', 'Ben'])));
    await householdStore.getState().load();
    const { root } = renderComponent(
      <>
        <MealAddedBy entry={mealPlanEntryOf({ addedBy: 'u2' })} />
        <MealAddedBy entry={mealPlanEntryOf()} />
      </>,
      { householdStore, authStore: authStoreOf(userOf()) },
    );
    expect(textContent(root)).toEqual([t().household.addedBy.replace('{name}', 'Ben')]);
  });
});
