import { act } from 'react-test-renderer';
import { GoalAim } from '@domain/diary/goals/goal-aim';
import type { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { t } from '@presentation/i18n';
import { useGoalsWorkOut } from '@presentation/app/diary/hooks/use-goals-work-out';

const mount = (isVisible = true) => {
  const onWorkedOut = jest.fn((_goals: NutritionGoals) => undefined);
  let visible = isVisible;
  const hook = renderHookIn(() => useGoalsWorkOut(visible, 8, onWorkedOut));
  return { hook, onWorkedOut, show: (next: boolean) => { visible = next; hook.rerender(); } };
};

const typeBody = (hook: ReturnType<typeof mount>['hook'], over: Partial<Record<'cm' | 'kg' | 'age', string>> = {}) => {
  const values = { cm: '175', kg: '70', age: '30', ...over };
  for (const [field, value] of Object.entries(values)) act(() => hook.current.type(field as 'cm' | 'kg' | 'age', value));
};

describe('useGoalsWorkOut', () => {
  it('works out goals from the body measurements, hands them over and closes the question', () => {
    const { hook, onWorkedOut } = mount();
    act(() => hook.current.ask());
    expect(hook.current.isAsking).toBe(true);
    typeBody(hook);

    act(() => hook.current.finish());

    expect(onWorkedOut).toHaveBeenCalledTimes(1);
    expect(hook.current.isAsking).toBe(false);
    expect(hook.current.note).toBe(t().diary.workOut.done);
    expect(hook.current.wrongFields).toEqual([]);
  });

  it('keeps asking, and names the wrong fields, when the measurements are not usable', () => {
    const { hook, onWorkedOut } = mount();
    act(() => hook.current.ask());
    typeBody(hook, { age: '' });
    expect(hook.current.wrongFields).toEqual([]);

    act(() => hook.current.finish());

    expect(onWorkedOut).not.toHaveBeenCalled();
    expect(hook.current.isAsking).toBe(true);
    expect(hook.current.wrongFields).toEqual(['ageYears']);
    expect(hook.current.note).toBeNull();
  });

  it('says it kept the weight steady when asked to lose weight at a body mass already low', () => {
    const { hook, onWorkedOut } = mount();
    act(() => hook.current.change({ aim: GoalAim.Lose }));
    typeBody(hook, { kg: '40', cm: '175' });

    act(() => hook.current.finish());

    expect(onWorkedOut).toHaveBeenCalledTimes(1);
    expect(hook.current.note).toBe(t().diary.workOut.keepsSteady);
  });

  it('forgets the note, and goes back from the question', () => {
    const { hook } = mount();
    typeBody(hook);
    act(() => hook.current.finish());
    expect(hook.current.note).not.toBeNull();

    act(() => hook.current.forget());
    act(() => hook.current.ask());
    act(() => hook.current.goBack());

    expect(hook.current.note).toBeNull();
    expect(hook.current.isAsking).toBe(false);
  });

  it('measures in feet, inches and pounds after switching units', () => {
    const { hook, onWorkedOut } = mount();
    act(() => hook.current.setImperial(true));
    act(() => hook.current.type('feet' as never, '5'));
    act(() => hook.current.type('inches' as never, '9'));
    act(() => hook.current.type('pounds' as never, '154'));
    act(() => hook.current.type('age', '30'));

    act(() => hook.current.finish());

    expect(hook.current.form.isImperial).toBe(true);
    expect(onWorkedOut).toHaveBeenCalledTimes(1);
  });

  describe('opening the sheet again', () => {
    it('starts from a clean form each time it is shown', () => {
      const { hook, show } = mount(true);
      typeBody(hook);
      act(() => hook.current.finish());
      show(false);
      expect(hook.current.note).not.toBeNull();

      show(true);

      expect(hook.current.note).toBeNull();
      expect(hook.current.form.values.cm).toBe('');
    });

    it('keeps what was typed while the sheet stays shown', () => {
      const { hook } = mount(true);
      typeBody(hook);

      hook.rerender();

      expect(hook.current.form.values.cm).toBe('175');
    });
  });
});
