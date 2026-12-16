/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn(), showSuccessToast: jest.fn() }));

import { act, type ReactTestInstance } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { ok } from '@core/result/result-helpers';
import type { ApplicationStores } from '@application/di/application-stores';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { SuffixField } from '@presentation/base/widgets/diary/suffix-field';
import { GoalsSheet } from '@presentation/app/diary/sheets/goals-sheet';
import { t } from '@presentation/i18n';

const diary = t().diary;
const copy = diary.workOut;

const open = () => {
  const saveGoals = jest.fn(async (goals: NutritionGoals) => ok(goals));
  const diaryStore = createStore(() => ({ goals: NutritionGoals.defaults(), saveGoals }));
  const { root } = renderComponent(<GoalsSheet visible onClose={() => undefined} />, { diaryStore } as unknown as Partial<ApplicationStores>);
  return { root, saveGoals };
};

const textOf = (node: ReactTestInstance): string => textContent(node).join('\n');

const press = async (root: ReactTestInstance, label: string): Promise<void> => {
  const button = root
    .findAll((node) => typeof node.props['onPress'] === 'function' && typeof node.props['accessibilityRole'] === 'string')
    .filter((node) => node.props['accessibilityLabel'] === label || textContent(node).includes(label))
    .at(-1);
  if (button === undefined) throw new Error(`no "${label}" button`);
  await act(async () => (button.props['onPress'] as () => void)());
};

const field = (root: ReactTestInstance, label: string): ReactTestInstance => {
  const found = root.findAllByType(SuffixField).find((node) => node.props['accessibilityLabel'] === label);
  if (found === undefined) throw new Error(`no "${label}" field`);
  return found;
};
const type = (root: ReactTestInstance, label: string, value: string): void => {
  act(() => {
    (field(root, label).props['onChangeText'] as (text: string) => void)(value);
  });
};
const valueOf = (root: ReactTestInstance, label: string): unknown => field(root, label).props['value'];

const box = (label: string, unit: string): string => `${label}, ${unit}`;
const [HEIGHT, WEIGHT, AGE] = [box(copy.height, copy.units.cm), box(copy.weight, copy.units.kg), box(copy.age, copy.units.years)];

const answer = (root: ReactTestInstance, height: string, weight: string, age: string): void => {
  type(root, HEIGHT, height);
  type(root, WEIGHT, weight);
  type(root, AGE, age);
};

describe('Daily goals: work out my goals', () => {
  it('fills the fields from the answers and saves only on Save', async () => {
    const { root, saveGoals } = open();
    await press(root, copy.title);
    answer(root, '168', '64', '31');
    await press(root, copy.aims.lose);
    await press(root, copy.sexes.female);
    await press(root, copy.show);

    expect(valueOf(root, t().nutrition.calories)).toBe('1600');
    expect(valueOf(root, t().nutrition.protein)).toBe('102');
    expect(textOf(root)).toContain(copy.done);
    expect(saveGoals).not.toHaveBeenCalled();

    await press(root, diary.saveGoals);
    expect(saveGoals.mock.calls[0]?.[0].value).toEqual({ calories: 1600, protein: 102, carbs: 179, fat: 53, fiber: 22, waterGlasses: 8 });
  });

  it('marks what is missing only after the first try, and clears it once fixed', async () => {
    const { root } = open();
    await press(root, copy.title);
    answer(root, '168', '', '16');
    expect(textOf(root)).not.toContain(copy.adultsOnly);

    await press(root, copy.show);
    expect(textOf(root)).toContain(copy.adultsOnly);
    expect(textOf(root)).toContain('35');

    type(root, AGE, '31');
    expect(textOf(root)).not.toContain(copy.adultsOnly);
  });

  it('keeps the answers when the units change', async () => {
    const { root } = open();
    await press(root, copy.title);
    answer(root, '168', '64', '31');
    await press(root, copy.imperial);
    expect(valueOf(root, box(copy.height, copy.units.feet))).toBe('5');
    expect(valueOf(root, box(copy.height, copy.units.inches))).toBe('6');
    expect(valueOf(root, box(copy.weight, copy.units.pounds))).toBe('141');
  });

  it('says so when a low weight is kept steady instead of lowered', async () => {
    const { root } = open();
    await press(root, copy.title);
    answer(root, '175', '54', '24');
    await press(root, copy.aims.lose);
    await press(root, copy.show);
    expect(textOf(root)).toContain(copy.keepsSteady);
  });

  it('stops saying the goals were worked out after Defaults, and Back changes nothing', async () => {
    const { root } = open();
    await press(root, copy.title);
    answer(root, '168', '64', '31');
    await press(root, copy.show);
    await press(root, diary.goalsDefaults);
    expect(textOf(root)).not.toContain(copy.done);
    expect(valueOf(root, t().nutrition.calories)).toBe('2000');

    await press(root, copy.title);
    await press(root, t().common.back);
    expect(valueOf(root, t().nutrition.calories)).toBe('2000');
  });
});
