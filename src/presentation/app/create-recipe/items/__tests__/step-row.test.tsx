import { act } from 'react-test-renderer';
import { renderComponent, pressByLabel, textContent } from '@presentation/base/test-support/render-component';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { StepRow } from '@presentation/app/create-recipe/items/step-row';
import { GuessedLinesContext } from '@presentation/app/create-recipe/model/review/guessed-lines-context';
import { t } from '@presentation/i18n';

const renderRow = (value: string, guessed: ReadonlySet<string> = new Set()) => {
  const onChange = jest.fn();
  const onRemove = jest.fn();
  const view = renderComponent(
    <GuessedLinesContext.Provider value={guessed}>
      <StepRow index={1} value={value} onChange={onChange} onRemove={onRemove} removeLabel="Remove step 2" />
    </GuessedLinesContext.Provider>,
  );
  const input = () => view.root.find((n) => n.props['placeholder'] === t().createRecipe.stepPlaceholder && typeof n.props['onFocus'] === 'function');
  return { ...view, onChange, onRemove, input };
};

describe('StepRow', () => {
  it('numbers the badge from one, so the second row says 2', () => {
    const { root } = renderRow('Simmer');

    expect(textContent(root)).toContain('2');
  });

  it('reports typing and removal', () => {
    const { root, input, onChange, onRemove } = renderRow('Simmer');

    act(() => (input().props['onChangeText'] as (v: string) => void)('Simmer 10 min'));
    pressByLabel(root, 'Remove step 2');

    expect(onChange).toHaveBeenCalledWith('Simmer 10 min');
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('highlights the row while the cook is typing in it and calms it on blur', () => {
    const { root, input } = renderRow('Simmer');
    const rowBorder = () => flatStyle(root.find((n) => flatStyle(n.props['style']).borderColor !== undefined && flatStyle(n.props['style']).backgroundColor !== undefined).props['style']).borderColor;
    const idle = rowBorder();

    act(() => (input().props['onFocus'] as () => void)());
    const focused = rowBorder();
    act(() => (input().props['onBlur'] as () => void)());

    expect(focused).not.toBe(idle);
    expect(rowBorder()).toBe(idle);
  });

  it('flags a step the import guessed with the Check chip, trimmed for matching', () => {
    const { root } = renderRow('  Simmer  ', new Set(['Simmer']));

    expect(textContent(root)).toContain(t().createRecipe.importReview.check);
  });

  it('shows no Check chip on a step the cook wrote', () => {
    const { root } = renderRow('Simmer', new Set(['Chop']));

    expect(textContent(root)).not.toContain(t().createRecipe.importReview.check);
  });
});
