/** The meal panel's first face: describe or photograph a meal, and be told the values are estimates. */
import { isLabelDisabled, pressByLabel, renderComponent, resolvePressStyles, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { MealComposeForm } from '@presentation/base/widgets/diary/add-food/meal/meal-compose-form';
import type { MealLog } from '@presentation/base/widgets/diary/add-food/meal/state/meal-log';
import { DiaryLimits } from '@domain/diary/diary-limits';
import { t } from '@presentation/i18n';

const logOf = (overrides: Partial<MealLog> = {}): MealLog =>
  ({ text: '', setText: jest.fn(), photoDenied: false, parseText: jest.fn(), pickPhoto: jest.fn(), ...overrides }) as unknown as MealLog;

describe('MealComposeForm', () => {
  it('passes what is typed to the meal log, capped at the diary limit', () => {
    const log = logOf();
    const { root } = renderComponent(<MealComposeForm log={log} />);

    typeIntoLabel(root, t().diary.mealLogLabel, '2 yumurta ve bir dilim ekmek');

    expect(log.setText).toHaveBeenCalledWith('2 yumurta ve bir dilim ekmek');
    expect(root.findAll((node) => node.props['accessibilityLabel'] === t().diary.mealLogLabel && node.props['maxLength'] === DiaryLimits.MealTextMaxLength)).not.toHaveLength(0);
  });

  it('cannot search for foods until something is described', () => {
    const blank = renderComponent(<MealComposeForm log={logOf({ text: '   ' })} />);
    expect(isLabelDisabled(blank.root, t().diary.mealLogFind)).toBe(true);

    const filled = renderComponent(<MealComposeForm log={logOf({ text: 'menemen' })} />);
    expect(isLabelDisabled(filled.root, t().diary.mealLogFind)).toBe(false);
  });

  it('parses the description from the find button', () => {
    const log = logOf({ text: 'menemen' });
    const { root } = renderComponent(<MealComposeForm log={log} />);

    pressByLabel(root, t().diary.mealLogFind);

    expect(log.parseText).toHaveBeenCalledTimes(1);
  });

  it('opens the photo picker from the camera chip', () => {
    const log = logOf();
    const { root } = renderComponent(<MealComposeForm log={log} />);

    pressByLabel(root, t().diary.mealLogPhoto);

    expect(log.pickPhoto).toHaveBeenCalledTimes(1);
  });

  it('dims the camera chip while it is pressed', () => {
    const { root } = renderComponent(<MealComposeForm log={logOf()} />);
    const opacityOf = (pressed: boolean): number | undefined =>
      (resolvePressStyles(root, { pressed })[0] as { opacity?: number }[]).find((entry) => entry.opacity !== undefined)?.opacity;

    expect(opacityOf(true)).toBeLessThan(opacityOf(false) ?? 0);
  });

  it('explains a denied photo permission, and says nothing otherwise', () => {
    const denied = renderComponent(<MealComposeForm log={logOf({ photoDenied: true })} />);
    expect(textContent(denied.root)).toContain(t().diary.mealLogPhotoDenied);

    const allowed = renderComponent(<MealComposeForm log={logOf()} />);
    expect(textContent(allowed.root)).not.toContain(t().diary.mealLogPhotoDenied);
  });

  it('always says the values are estimates', () => {
    const { root } = renderComponent(<MealComposeForm log={logOf()} />);

    expect(textContent(root)).toContain(t().diary.mealLogDisclaimer);
  });
});
