/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn(), showSuccessToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { ApplicationStores } from '@application/di/application-stores';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { showErrorToast, showSuccessToast } from '@presentation/base/feedback/show-toast';
import { en } from '@presentation/i18n/locales/en';
import { useGoalsForm } from '@presentation/app/diary/hooks/use-goals-form';

const saved = NutritionGoals.create({ calories: 1800, protein: 100, carbs: 200, fat: 60, fiber: 25, waterGlasses: 6 });
if (!saved.ok) throw new Error('fixture goals must be valid');
const SAVED = saved.value;

const setup = (initialVisible = true, saveGoals: jest.Mock = jest.fn(async () => ok(undefined))) => {
  const diaryStore = createStore(() => ({ goals: SAVED, saveGoals }));
  const onSaved = jest.fn();
  const view = { isVisible: initialVisible };
  const hook = renderHookIn(() => useGoalsForm(view.isVisible, onSaved), { diaryStore } as unknown as Partial<ApplicationStores>);
  const setVisible = (next: boolean) => {
    view.isVisible = next;
    hook.rerender();
  };
  return { hook, saveGoals, onSaved, diaryStore, setVisible };
};

describe('useGoalsForm', () => {
  beforeEach(() => jest.clearAllMocks());

  it('starts from the saved goals and keeps the saved water, which the sheet does not edit', () => {
    const { hook } = setup();
    expect(hook.current.values).toEqual({ calories: '1800', protein: '100', carbs: '200', fat: '60', fiber: '25' });
    expect(hook.current.waterGlasses).toBe(6);
    expect(hook.current.candidate?.calories).toBe(1800);
  });

  it('builds no candidate while a field is empty, so Save has nothing to send', async () => {
    const { hook, saveGoals } = setup();
    act(() => hook.current.setField('protein', ''));
    expect(hook.current.candidate).toBeNull();
    await act(async () => hook.current.save());
    expect(saveGoals).not.toHaveBeenCalled();
  });

  it('builds no candidate for a value the domain refuses, such as 100 kcal or unreadable text', () => {
    const { hook } = setup();
    act(() => hook.current.setField('calories', '100'));
    expect(hook.current.candidate).toBeNull();
    act(() => hook.current.setField('calories', '2000'));
    act(() => hook.current.setField('fat', 'abc'));
    expect(hook.current.candidate).toBeNull();
    act(() => hook.current.setField('fat', '700'));
    expect(hook.current.candidate).toBeNull();
  });

  it('reads a decimal comma typed on a Turkish keyboard', () => {
    const { hook } = setup();
    act(() => hook.current.setField('protein', '99,5'));
    expect(hook.current.candidate?.protein).toBe(99.5);
  });

  it('steps calories by 50 in either direction and stops at the bounds', () => {
    const { hook } = setup();
    act(() => hook.current.stepCalories(1));
    expect(hook.current.values.calories).toBe('1850');
    act(() => hook.current.stepCalories(-1));
    act(() => hook.current.stepCalories(-1));
    expect(hook.current.values.calories).toBe('1750');
    act(() => hook.current.setField('calories', '500'));
    act(() => hook.current.stepCalories(-1));
    expect(hook.current.values.calories).toBe('500');
    act(() => hook.current.setField('calories', '6000'));
    act(() => hook.current.stepCalories(1));
    expect(hook.current.values.calories).toBe('6000');
  });

  it('steps from the minimum when the calorie field is empty', () => {
    const { hook } = setup();
    act(() => hook.current.setField('calories', ''));
    act(() => hook.current.stepCalories(1));
    expect(hook.current.values.calories).toBe('550');
  });

  it('resets the fields to the defaults, and fills them from a suggestion', () => {
    const { hook } = setup();
    act(() => hook.current.resetToDefaults());
    expect(hook.current.values.calories).toBe('2000');
    act(() => hook.current.fill(SAVED));
    expect(hook.current.values.calories).toBe('1800');
  });

  it('saves the candidate, closes the sheet and says so', async () => {
    const { hook, saveGoals, onSaved } = setup();
    act(() => hook.current.setField('calories', '2100'));
    await act(async () => hook.current.save());
    expect(saveGoals).toHaveBeenCalledTimes(1);
    expect((saveGoals.mock.calls[0] as unknown as [NutritionGoals])[0].calories).toBe(2100);
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(showSuccessToast).toHaveBeenCalledWith(en.diary.goalsSaved);
    expect(hook.current.isSaving).toBe(false);
  });

  it('keeps the sheet open and shows the failure when saving fails', async () => {
    const failure = new NetworkFailure();
    const { hook, onSaved } = setup(true, jest.fn(async () => fail(failure)));
    await act(async () => hook.current.save());
    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(onSaved).not.toHaveBeenCalled();
    expect(showSuccessToast).not.toHaveBeenCalled();
    expect(hook.current.isSaving).toBe(false);
  });

  it('shows the saved goals again each time the sheet opens, dropping a stale edit', () => {
    const { hook, setVisible } = setup();
    act(() => hook.current.setField('calories', '3000'));
    setVisible(false);
    expect(hook.current.values.calories).toBe('3000');
    setVisible(true);
    expect(hook.current.values.calories).toBe('1800');
  });
});
