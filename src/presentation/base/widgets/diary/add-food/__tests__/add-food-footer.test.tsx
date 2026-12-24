/** The sheet's pinned actions: add with the kcal on the label, or remove / save when editing. */
import { pressByText, resolvePressStyles, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { AddFoodFooter, type AddFoodFooterProps } from '@presentation/base/widgets/diary/add-food/add-food-footer';
import { t } from '@presentation/i18n';

const mount = (overrides: Partial<AddFoodFooterProps> = {}) => {
  const fns = { onSubmit: jest.fn(), onRemove: jest.fn() };
  const { root } = renderComponent(<AddFoodFooter isEdit={false} calories={1460} isSubmitting={false} {...fns} {...overrides} />);
  return { root, fns };
};

describe('AddFoodFooter', () => {
  it('labels the add button with the grouped kcal of the chosen amount', () => {
    const { root, fns } = mount();

    const label = t().diary.addToDiaryKcal.replace('{k}', '1,460');
    expect(textContent(root)).toContain(label);
    pressByText(root, label);
    expect(fns.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('offers remove and save changes when editing, and no add button', () => {
    const { root, fns } = mount({ isEdit: true });

    expect(textContent(root)).not.toContain(t().diary.addToDiaryKcal.replace('{k}', '1,460'));
    pressByText(root, t().diary.remove);
    pressByText(root, t().diary.saveChanges);
    expect(fns.onRemove).toHaveBeenCalledTimes(1);
    expect(fns.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('cannot remove an entry while a save is in flight', () => {
    const { root } = mount({ isEdit: true, isSubmitting: true });

    const label = root.findAllByType('Text').find((node) => node.children.includes(t().diary.remove));
    let control = label?.parent ?? null;
    while (control !== null && typeof control.props['onPress'] !== 'function') control = control.parent;
    expect(control?.props['disabled']).toBe(true);
  });

  it('dims the remove button while it is pressed', () => {
    const { root } = mount({ isEdit: true });

    const [resting] = resolvePressStyles(root, { pressed: false }) as { opacity?: number }[][];
    const [pressed] = resolvePressStyles(root, { pressed: true }) as { opacity?: number }[][];

    const opacityOf = (style: { opacity?: number }[] | undefined): number | undefined => style?.find((entry) => entry.opacity !== undefined)?.opacity;
    expect(opacityOf(pressed)).toBeLessThan(opacityOf(resting) ?? 0);
  });
});
