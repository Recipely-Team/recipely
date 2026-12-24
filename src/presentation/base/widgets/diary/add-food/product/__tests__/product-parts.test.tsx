/** The pieces of the product step: header, variants, units and the amount stepper. */
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { LoggableProduct } from '@domain/diary/foods/loggable-product';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { productOf } from '@application/diary/foods/__fixtures__/food-fixtures';
import { AmountStepper } from '@presentation/base/widgets/diary/add-food/product/amount-stepper';
import { ProductHeader } from '@presentation/base/widgets/diary/add-food/product/product-header';
import { UnitChips } from '@presentation/base/widgets/diary/add-food/product/unit-chips';
import { VariantPicker } from '@presentation/base/widgets/diary/add-food/product/variant-picker';
import type { VariantOption } from '@presentation/base/widgets/diary/add-food/state/product/variant-option';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { isLabelDisabled, pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';
import { pinDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const variant = (key: string, name: string, calories: number): VariantOption => ({ key, name, per100: nutrientsOf({ calories }), unitKeys: ['ml'] });
const radios = (root: ReturnType<typeof renderComponent>['root']): { checked: unknown }[] =>
  root.findAll((n) => n.props['accessibilityRole'] === 'radio' && typeof n.props['onPress'] === 'function' && n.parent?.props['accessibilityRole'] !== 'radio').map((n) => n.props['accessibilityState'] as { checked: unknown });

describe('AmountStepper', () => {
  it('steps up and down and shows the amount', () => {
    const onIncrement = jest.fn();
    const onDecrement = jest.fn();
    const { root } = renderComponent(<AmountStepper value="1,5" canDecrement canIncrement onIncrement={onIncrement} onDecrement={onDecrement} />);

    pressByLabel(root, t().diary.increaseAmount);
    pressByLabel(root, t().diary.decreaseAmount);

    expect(textContent(root)).toContain('1,5');
    expect([onIncrement.mock.calls.length, onDecrement.mock.calls.length]).toEqual([1, 1]);
  });

  it('locks the button at each bound', () => {
    const { root } = renderComponent(<AmountStepper value="0,5" canDecrement={false} canIncrement={false} onIncrement={jest.fn()} onDecrement={jest.fn()} />);

    expect(isLabelDisabled(root, t().diary.increaseAmount)).toBe(true);
    expect(isLabelDisabled(root, t().diary.decreaseAmount)).toBe(true);
  });
});

describe('VariantPicker', () => {
  const few = [variant('classic', 'Klasik', 38), variant('light', 'Az yağlı', 30)];
  const many = ['a', 'b', 'c', 'd', 'e'].map((key, i) => variant(key, `Variant ${key}`, 100 + i));

  it('shows up to four variants as a segmented control and selects by index', () => {
    const onSelect = jest.fn();
    const { root } = renderComponent(<VariantPicker variants={few} selected={0} baseUnit="ml" onSelect={onSelect} />);

    pressByText(root, 'Az yağlı');

    expect(onSelect).toHaveBeenCalledWith(1);
    expect(radios(root)).toHaveLength(0);
  });

  it('falls back to the first variant when the selection is out of range', () => {
    const { root } = renderComponent(<VariantPicker variants={few} selected={9} baseUnit="ml" onSelect={jest.fn()} />);

    expect(textContent(root)).toEqual(expect.arrayContaining(['Klasik', 'Az yağlı']));
  });

  it('draws an empty segmented control for no variants without failing', () => {
    const { root } = renderComponent(<VariantPicker variants={[]} selected={0} baseUnit="ml" onSelect={jest.fn()} />);

    expect(radios(root)).toHaveLength(0);
  });

  it('lists five or more variants as radio rows with their calories, marking the chosen one', () => {
    const onSelect = jest.fn();
    const { root } = renderComponent(<VariantPicker variants={many} selected={2} baseUnit="g" onSelect={onSelect} />);

    expect(radios(root).map((r) => r.checked)).toEqual([false, false, true, false, false]);
    pressByText(root, 'Variant d');
    expect(onSelect).toHaveBeenCalledWith(3);
    expect(textContent(root).some((text) => text.includes('102'))).toBe(true);
  });
});

describe('UnitChips', () => {
  const units = [
    { key: 'glass', amount: 200 },
    { key: 'strange-unit', amount: 300 },
    { key: 'ml', amount: 1 },
  ];

  it('offers each unit as a radio chip and marks the selected one', () => {
    const { root } = renderComponent(<UnitChips units={units} baseUnit="ml" selected="glass" onSelect={jest.fn()} />);

    expect(radios(root).map((r) => r.checked)).toEqual([true, false, false]);
  });

  it('words a known unit with its base amount, an unknown one as just its amount, and the base unit plainly', () => {
    const { root } = renderComponent(<UnitChips units={units} baseUnit="ml" selected="glass" onSelect={jest.fn()} />);

    const text = textContent(root);
    expect(text.some((s) => s.includes(t().diary.units.glass.one) && s.includes('200'))).toBe(true);
    expect(text.some((s) => s.includes('300') && !s.includes('strange-unit'))).toBe(true);
    expect(text).toContain('ml');
  });

  it('shows the unit word alone when the product has no base unit to relate it to', () => {
    const { root } = renderComponent(<UnitChips units={[{ key: 'glass', amount: 1 }]} baseUnit={null} selected="glass" onSelect={jest.fn()} />);

    expect(textContent(root)).toContain(t().diary.units.glass.other);
  });

  it('reports the tapped unit, on the web layout too', () => {
    const onSelect = jest.fn();
    const { root } = renderComponent(inLayout(<UnitChips units={units} baseUnit="ml" selected="glass" onSelect={onSelect} />));

    pressByText(root, 'ml');

    expect(onSelect).toHaveBeenCalledWith({ key: 'ml', amount: 1 });
  });
});

describe('ProductHeader', () => {
  const date = CalendarDate.of(2026, 10, 12);
  const mount = (canGoBack: boolean, product = productOf()): { root: ReturnType<typeof renderComponent>['root']; onBack: jest.Mock } => {
    const onBack = jest.fn();
    const { root } = renderComponent(<ProductHeader product={product.loggable()} date={date} canGoBack={canGoBack} onBack={onBack} />);
    return { root, onBack };
  };

  it('names the product with its calories per 100 and the day', () => {
    const { root } = mount(false);

    expect(textContent(root)).toContain('Ayran · Klasik');
    expect(textContent(root).some((text) => text.includes('38'))).toBe(true);
  });

  it('offers Back only when the sheet did not open on this step', () => {
    const withBack = mount(true);
    const without = mount(false);

    pressByLabel(withBack.root, t().common.back);
    expect(withBack.onBack).toHaveBeenCalledTimes(1);
    expect(without.root.findAll((n) => n.props['accessibilityLabel'] === t().common.back)).toHaveLength(0);
  });

  it('leaves the per-100 figure out when the product has no base unit', () => {
    const logged = LoggableProduct.fromLogged('Pide', { source: 'curated', foodVariantId: 'v1', offBarcode: null, unitKey: 'slice', unitAmount: 40 }, nutrientsOf({ calories: 100 }));
    const { root } = renderComponent(<ProductHeader product={logged} date={date} canGoBack={false} onBack={jest.fn()} />);

    expect(textContent(root)).toContain('Pide');
    expect(textContent(root).some((text) => text.includes('/ 100'))).toBe(false);
  });

  it('marks today in the day line', () => {
    const onBack = jest.fn();
    const { root } = renderComponent(<ProductHeader product={productOf().loggable()} date={CalendarDate.today()} canGoBack={false} onBack={onBack} />);

    expect(textContent(root).some((text) => text.includes(t().diary.today))).toBe(true);
  });

  it('shows the brand and pack size of a branded product', () => {
    const branded = productOf({ source: 'openfoodfacts', offBarcode: '869', brand: 'Sütaş', packSize: '1 L' });
    const { root } = mount(false, branded);

    expect(textContent(root).some((text) => text.includes('Sütaş') && text.includes('1 L'))).toBe(true);
  });
});
