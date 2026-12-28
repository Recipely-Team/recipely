import { renderComponent, pressByLabel, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { CookStepPane } from '@presentation/app/recipes/[recipeId]/cook/body/cook-step-pane';
import { t } from '@presentation/i18n';

jest.mock('@presentation/base/timers/timer-controls', () => ({
  startTimer: jest.fn(() => Promise.resolve()),
  stopTimer: jest.fn(() => Promise.resolve()),
  pauseTimer: jest.fn(() => Promise.resolve()),
  resumeTimer: jest.fn(() => Promise.resolve()),
}));

const STEPS = ['Chop the onion', 'Simmer for 10 minutes', 'Serve hot'];

const pane = (over: Partial<React.ComponentProps<typeof CookStepPane>> = {}) =>
  <CookStepPane recipeId="r1" recipeName="Soup" steps={STEPS} index={0} uses={[]} note={null} isDone={false} onToggleDone={jest.fn()} minutes={null} onSwipe={jest.fn()} {...over} />;

describe('CookStepPane', () => {
  // The cook had to leave the step to look up how much flour it meant.
  it('lists what the step adds, amount first, and reads it as one sentence', () => {
    const { root } = renderComponent(pane({ uses: ['250 g flour', 'salt'] }));

    expect(textContent(root)).toEqual(expect.arrayContaining([t().cookMode.stepUses, '250 g', 'flour', 'salt']));
    expect(root.findAll((n) => n.props['accessibilityLabel'] === `${t().cookMode.stepUses}: 250 g flour, salt`)).not.toHaveLength(0);
  });

  it("shows the cook's own note, to read only", () => {
    const texts = textContent(renderComponent(pane({ note: 'less salt' })).root);
    expect(texts).toEqual(expect.arrayContaining([t().recipeNote.title, 'less salt']));
    expect(texts).not.toContain(t().recipeNote.edit);
  });

  it('draws no card for a step that adds nothing', () => {
    expect(textContent(renderComponent(pane()).root)).not.toContain(t().cookMode.stepUses);
  });

  it('shows the step and its place in the recipe', () => {
    const { root } = renderComponent(pane({ index: 1 }));

    expect(textContent(root)).toEqual(expect.arrayContaining([STEPS[1], t().cookMode.stepOf.replace('{n}', '2').replace('{total}', '3').toUpperCase()]));
  });

  it('shows no text instead of crashing when the index points past the last step', () => {
    const { root } = renderComponent(pane({ index: 7 }));

    expect(textContent(root)).not.toContain('undefined');
    expect(STEPS.some((step) => textContent(root).includes(step))).toBe(false);
  });

  it('lets the cook tick a step done, and says so to a screen reader once it is', () => {
    const onToggleDone = jest.fn();
    const todo = renderComponent(pane({ onToggleDone }));
    pressByLabel(todo.root, t().cookMode.markDone);
    expect(onToggleDone).toHaveBeenCalledTimes(1);

    const done = renderComponent(pane({ isDone: true }));
    const box = done.root.find((n) => n.props['accessibilityRole'] === 'checkbox');
    expect(box.props['accessibilityLabel']).toBe(t().cookMode.markUndone);
    expect((box.props['accessibilityState'] as { checked: boolean }).checked).toBe(true);
  });

  it('dims the done button while it is pressed', () => {
    const { root } = renderComponent(pane());
    const opacityOf = (pressed: boolean) => resolvePressStyles(root, { pressed }).map((style) => flatStyle(style).opacity).find((opacity) => opacity !== undefined);

    expect(opacityOf(false)).toBe(1);
    expect(opacityOf(true)).toBeLessThan(1);
  });

  it('sets the step text larger on a wide window', () => {
    const size = (root: ReturnType<typeof renderComponent>['root']) => flatStyle(root.findAllByType('Text').find((n) => n.children.includes(STEPS[0] ?? ''))?.props['style']).fontSize;

    const phone = size(renderComponent(pane()).root);
    const wide = size(renderComponent(inLayout(pane())).root);

    expect(Number(wide)).toBeGreaterThan(Number(phone));
  });
});
