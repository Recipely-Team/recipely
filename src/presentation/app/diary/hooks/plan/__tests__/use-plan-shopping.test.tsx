/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { ApplicationStores } from '@application/di/application-stores';
import { householdStoreOf } from '@application/__fixtures__/household-store-of';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import type { PlanShoppingLine } from '@domain/meal-plan/shopping/plan-shopping-line';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { RoutePaths } from '@presentation/base/constants';
import { usePlanShopping } from '@presentation/app/diary/hooks/plan/use-plan-shopping';

const line = (key: string, isStaple = false): PlanShoppingLine => ({ key, label: key, drafts: [{ name: key }] as never, aisle: 'produce' as never, isStaple, sources: [] });
/** The merged lines as the use case answers them: the same for any number of people. */
const shoppingOf = (lines: PlanShoppingLine[]) => ({ linesFor: jest.fn(() => lines) });
const week = CalendarDate.of(2026, 12, 21);
const nextWeek = CalendarDate.of(2026, 12, 28);

const setup = (shoppingList: jest.Mock, addDrafts: jest.Mock = jest.fn(async () => ok(undefined)), isOpen = true) => {
  const mealPlanStore = createStore(() => ({ shoppingList }));
  const shoppingListStore = createStore(() => ({ addDrafts }));
  const householdStore = householdStoreOf();
  const onDone = jest.fn();
  const view = { isOpen, week };
  const hook = renderHookIn(() => usePlanShopping(view.isOpen, view.week, onDone), { mealPlanStore, shoppingListStore, householdStore } as unknown as Partial<ApplicationStores>);
  const update = async (next: Partial<typeof view>) => {
    Object.assign(view, next);
    await act(async () => hook.rerender());
  };
  return { hook, addDrafts, onDone, update };
};

const flush = () => act(async () => undefined);

describe('usePlanShopping', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    toastStore.getState().clear();
  });

  it('is loading until the week\'s ingredients arrive, then ticks everything but the staples', async () => {
    const { hook } = setup(jest.fn(async () => ok(shoppingOf([line('domates'), line('tuz', true), line('süt')]))));
    expect(hook.current.lines).toBeNull();
    await flush();
    expect(hook.current.lines?.map((l) => l.key)).toEqual(['domates', 'tuz', 'süt']);
    expect([...hook.current.selected].sort()).toEqual(['domates', 'süt']);
    expect(hook.current.failure).toBeNull();
  });

  it('asks for nothing while the sheet is closed', async () => {
    const shoppingList = jest.fn(async () => ok(shoppingOf([])));
    setup(shoppingList, undefined, false);
    await flush();
    expect(shoppingList).not.toHaveBeenCalled();
  });

  it('shows the failure and reads again on retry', async () => {
    const failure = new NetworkFailure();
    const shoppingList = jest.fn().mockResolvedValueOnce(fail(failure)).mockResolvedValueOnce(ok(shoppingOf([line('süt')])));
    const { hook } = setup(shoppingList);
    await flush();
    expect(hook.current.failure).toBe(failure);
    expect(hook.current.lines).toBeNull();
    act(() => hook.current.retry());
    await flush();
    expect(hook.current.failure).toBeNull();
    expect(hook.current.lines).toHaveLength(1);
  });

  it('forgets last time\'s list when the sheet closes, and when it shows another week', async () => {
    const shoppingList = jest.fn(async () => ok(shoppingOf([line('süt')])));
    const { hook, update } = setup(shoppingList);
    await flush();
    await update({ isOpen: false });
    expect(hook.current.lines).toBeNull();
    await update({ isOpen: true });
    await flush();
    expect(hook.current.lines).toHaveLength(1);
    await update({ week: nextWeek });
    expect(shoppingList).toHaveBeenLastCalledWith(nextWeek);
    expect(hook.current.lines).toHaveLength(1);
  });

  it('ignores an answer that lands after the sheet closed', async () => {
    let answer!: (value: unknown) => void;
    const shoppingList = jest.fn(() => new Promise((resolve) => (answer = resolve)));
    const { hook, update } = setup(shoppingList);
    await update({ isOpen: false });
    await act(async () => answer(ok(shoppingOf([line('süt')]))));
    expect(hook.current.lines).toBeNull();
  });

  it('ticks, unticks, selects all and clears all', async () => {
    const { hook } = setup(jest.fn(async () => ok(shoppingOf([line('a'), line('b', true)]))));
    await flush();
    act(() => hook.current.toggle('b'));
    expect([...hook.current.selected].sort()).toEqual(['a', 'b']);
    act(() => hook.current.toggle('a'));
    expect([...hook.current.selected]).toEqual(['b']);
    act(() => hook.current.clearAll());
    expect(hook.current.selected.size).toBe(0);
    act(() => hook.current.selectAll());
    expect([...hook.current.selected].sort()).toEqual(['a', 'b']);
  });

  it('selects nothing when there are no lines yet', () => {
    const { hook } = setup(jest.fn(() => new Promise(() => undefined)));
    act(() => hook.current.selectAll());
    expect(hook.current.selected.size).toBe(0);
  });

  it('sends only the ticked lines\' drafts, closes the sheet and offers the shopping list', async () => {
    const { hook, addDrafts, onDone } = setup(jest.fn(async () => ok(shoppingOf([line('a'), line('b', true)]))));
    await flush();
    await act(async () => hook.current.submit());
    expect(addDrafts).toHaveBeenCalledWith([{ name: 'a' }]);
    expect(onDone).toHaveBeenCalledTimes(1);
    const toast = toastStore.getState().toasts[0];
    expect(toast?.message).toContain('1');
    act(() => toast?.onAction?.());
    expect(mockPush).toHaveBeenCalledWith(RoutePaths.shoppingList);
    expect(hook.current.isSubmitting).toBe(false);
  });

  it('keeps the sheet open and shows the failure when the list cannot be updated', async () => {
    const failure = new NetworkFailure();
    const { hook, onDone } = setup(jest.fn(async () => ok(shoppingOf([line('a')]))), jest.fn(async () => fail(failure)));
    await flush();
    await act(async () => hook.current.submit());
    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(onDone).not.toHaveBeenCalled();
    expect(toastStore.getState().toasts).toHaveLength(0);
  });

  it('submits an empty selection as nothing to add before the lines arrive', async () => {
    const { hook, addDrafts } = setup(jest.fn(() => new Promise(() => undefined)));
    await act(async () => hook.current.submit());
    expect(addDrafts).toHaveBeenCalledWith([]);
  });
});
