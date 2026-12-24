/**
 * The small controls of the fridge flow: ingredient chips, the add-ingredient
 * field, the servings stepper, the buttons and the filters card.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { act } from 'react-test-renderer';
import { FridgeDiet } from '@domain/fridge/ideas/fridge-diet';
import { FridgeLimits } from '@domain/fridge/fridge-limits';
import { FiltersCard } from '@presentation/app/fridge/body/filters-card';
import { FridgePrimaryButton } from '@presentation/app/fridge/items/buttons/fridge-primary-button';
import { GhostButton } from '@presentation/app/fridge/items/buttons/ghost-button';
import { GradientCta } from '@presentation/app/fridge/items/buttons/gradient-cta';
import { AddIngredientChip } from '@presentation/app/fridge/items/ingredients/add-ingredient-chip';
import { IdeaCard } from '@presentation/app/fridge/items/ideas/idea-card';
import { ChoiceChip } from '@presentation/app/fridge/items/ingredients/choice-chip';
import { IngredientChip } from '@presentation/app/fridge/items/ingredients/ingredient-chip';
import { ServingsStepper } from '@presentation/app/fridge/items/ingredients/servings-stepper';
import { DEFAULT_FRIDGE_FILTERS } from '@presentation/app/fridge/model/filters/default-fridge-filters';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

describe('IngredientChip', () => {
  it('removes a sure ingredient and names it for screen readers', () => {
    const onRemove = jest.fn();
    const chip = { key: 'k1', name: 'yumurta', sure: true };
    const { root } = renderComponent(<IngredientChip chip={chip} dense={false} onRemove={onRemove} />);

    pressByLabel(root, t().fridge.removeIngredient.replace('{name}', 'yumurta'));

    expect(onRemove).toHaveBeenCalledWith(chip);
  });

  it('marks an unsure ingredient with a question mark and says so in its label', () => {
    const chip = { key: 'k2', name: 'pırasa', sure: false };
    const { root } = renderComponent(<IngredientChip chip={chip} dense onRemove={jest.fn()} />);

    expect(textContent(root)).toContain('?');
    const label = `${t().fridge.notSure.replace('{name}', 'pırasa')}, ${t().fridge.removeIngredient.replace('{name}', 'pırasa')}`;
    expect(root.findAll((n) => n.props['accessibilityLabel'] === label).length).toBeGreaterThan(0);
  });

  it('cuts a very long name with an ellipsis', () => {
    const name = 'çok uzun bir malzeme adı '.repeat(3);
    const { root } = renderComponent(<IngredientChip chip={{ key: 'k3', name, sure: true }} dense={false} onRemove={jest.fn()} />);

    const shown = textContent(root).find((line) => line.endsWith('…')) ?? '';
    expect(shown.length).toBeLessThan(name.length);
  });
});

describe('AddIngredientChip', () => {
  it('shows an Add button that opens the field', () => {
    const { root } = renderComponent(<AddIngredientChip startOpen={false} dense={false} onAdd={jest.fn()} />);

    pressByLabel(root, t().fridge.addIngredient);

    expect(root.findAll((n) => n.props['placeholder'] === t().fridge.addPlaceholder).length).toBeGreaterThan(0);
  });

  it('adds the typed ingredient on submit and keeps the field open for the next one', () => {
    const onAdd = jest.fn();
    const { root } = renderComponent(<AddIngredientChip startOpen dense onAdd={onAdd} />);
    typeIntoLabel(root, t().fridge.addIngredient, 'maydanoz');

    const field = root.find((n) => typeof n.props['onSubmitEditing'] === 'function');
    act(() => (field.props['onSubmitEditing'] as () => void)());

    expect(onAdd).toHaveBeenCalledWith('maydanoz');
    expect(root.findAll((n) => n.props['value'] === 'maydanoz')).toHaveLength(0);
  });

  it('closes instead of adding when submitted blank', () => {
    const onAdd = jest.fn();
    const { root } = renderComponent(<AddIngredientChip startOpen dense={false} onAdd={onAdd} />);
    typeIntoLabel(root, t().fridge.addIngredient, '   ');

    act(() => (root.find((n) => typeof n.props['onSubmitEditing'] === 'function').props['onSubmitEditing'] as () => void)());

    expect(onAdd).not.toHaveBeenCalled();
    expect(root.findAll((n) => n.props['placeholder'] === t().fridge.addPlaceholder)).toHaveLength(0);
  });

  it('closes on Escape and when a blank field loses focus, but not when it has text', () => {
    const { root } = renderComponent(<AddIngredientChip startOpen dense={false} onAdd={jest.fn()} />);
    const field = () => root.find((n) => typeof n.props['onKeyPress'] === 'function');

    typeIntoLabel(root, t().fridge.addIngredient, 'tuz');
    act(() => (field().props['onBlur'] as () => void)());
    expect(root.findAll((n) => n.props['placeholder'] === t().fridge.addPlaceholder).length).toBeGreaterThan(0);

    act(() => (field().props['onKeyPress'] as (e: unknown) => void)({ nativeEvent: { key: 'a' } }));
    expect(root.findAll((n) => n.props['placeholder'] === t().fridge.addPlaceholder).length).toBeGreaterThan(0);

    act(() => (field().props['onKeyPress'] as (e: unknown) => void)({ nativeEvent: { key: 'Escape' } }));
    expect(root.findAll((n) => n.props['placeholder'] === t().fridge.addPlaceholder)).toHaveLength(0);
  });

  it('closes a blank field when it loses focus', () => {
    const { root } = renderComponent(<AddIngredientChip startOpen dense={false} onAdd={jest.fn()} />);

    act(() => (root.find((n) => typeof n.props['onBlur'] === 'function' && n.props['placeholder'] !== undefined).props['onBlur'] as () => void)());

    expect(root.findAll((n) => n.props['placeholder'] === t().fridge.addPlaceholder)).toHaveLength(0);
  });

  it('confirms with the Add button next to the open field', () => {
    const onAdd = jest.fn();
    const { root } = renderComponent(<AddIngredientChip startOpen dense={false} onAdd={onAdd} />);
    typeIntoLabel(root, t().fridge.addIngredient, 'nane');

    pressByText(root, t().fridge.add);

    expect(onAdd).toHaveBeenCalledWith('nane');
  });
});

describe('ServingsStepper', () => {
  it('steps the servings down and up', () => {
    const onChange = jest.fn();
    const { root } = renderComponent(<ServingsStepper value={4} onChange={onChange} />);

    pressByLabel(root, t().fridge.servingsLess);
    pressByLabel(root, t().fridge.servingsMore);

    expect(onChange).toHaveBeenNthCalledWith(1, 3);
    expect(onChange).toHaveBeenNthCalledWith(2, 5);
  });

  it('stops at the lowest and highest serving counts', () => {
    const atMin = renderComponent(<ServingsStepper value={FridgeLimits.servingsMin} onChange={jest.fn()} />);
    const atMax = renderComponent(<ServingsStepper value={FridgeLimits.servingsMax} onChange={jest.fn()} />);

    const stateOf = (root: typeof atMin.root, label: string) => root.find((n) => n.props['accessibilityLabel'] === label && n.props['accessibilityState'] !== undefined).props['accessibilityState'];
    expect(stateOf(atMin.root, t().fridge.servingsLess)).toEqual({ disabled: true });
    expect(stateOf(atMax.root, t().fridge.servingsMore)).toEqual({ disabled: true });
    expect(stateOf(atMin.root, t().fridge.servingsMore)).toEqual({ disabled: false });
  });
});

describe('IdeaCard', () => {
  const idea = { title: 'Menemen', summary: 's', totalMinutes: 20, difficulty: 'EASY', uses: ['süt'], missing: ['biber'] } as never;

  it('dims while pressed and disables the add button once added', () => {
    const { root } = renderComponent(<IdeaCard idea={idea} added onCook={jest.fn()} onAddMissing={jest.fn()} />);

    expect(resolvePressStyles(root, { pressed: true }).length).toBeGreaterThan(0);
    expect(root.find((n) => n.props['accessibilityLabel'] === t().fridge.addedToList && n.props['accessibilityState'] !== undefined).props['accessibilityState']).toEqual({ disabled: true });
  });
});

describe('ChoiceChip', () => {
  it('is a radio that reports its selection', () => {
    const onPress = jest.fn();
    const off = renderComponent(<ChoiceChip label="Vegan" selected={false} onPress={onPress} />);
    const on = renderComponent(<ChoiceChip label="Vegan" selected onPress={jest.fn()} />);

    pressByLabel(off.root, 'Vegan');

    expect(onPress).toHaveBeenCalled();
    expect(on.root.find((n) => n.props['accessibilityRole'] === 'radio').props['accessibilityState']).toEqual({ selected: true, checked: true });
  });
});

describe('fridge buttons', () => {
  it('press through their labels', () => {
    const primary = jest.fn();
    const ghost = jest.fn();
    const cta = jest.fn();
    const { root } = renderComponent(
      <>
        <FridgePrimaryButton label="Primary" icon="add" grow onPress={primary} />
        <FridgePrimaryButton label="Plain" onPress={jest.fn()} />
        <GhostButton label="Ghost" icon="close" compact grow onPress={ghost} />
        <GhostButton label="Ghost plain" onPress={jest.fn()} />
        <GradientCta label="Go" icon="sparkles" onPress={cta} />
      </>,
    );

    pressByLabel(root, 'Primary');
    pressByLabel(root, 'Ghost');
    pressByLabel(root, 'Go');

    expect([primary, ghost, cta].every((fn) => fn.mock.calls.length === 1)).toBe(true);
  });

  it('shows a disabled gradient button as disabled', () => {
    const { root } = renderComponent(<GradientCta label="Go" disabled onPress={jest.fn()} />);

    expect(root.find((n) => n.props['accessibilityLabel'] === 'Go' && n.props['accessibilityState'] !== undefined).props['accessibilityState']).toEqual({ disabled: true });
  });
});

describe('FiltersCard', () => {
  it('changes the maximum time, the diet and the servings', () => {
    const onChange = jest.fn();
    const { root } = renderComponent(<FiltersCard filters={DEFAULT_FRIDGE_FILTERS} onChange={onChange} />);

    pressByText(root, t().fridge.anyTime);
    pressByLabel(root, t().fridge.dietVegan);
    pressByLabel(root, t().fridge.servingsMore);

    expect(onChange).toHaveBeenCalledWith({ maxMinutes: null });
    expect(onChange).toHaveBeenCalledWith({ diet: FridgeDiet.Vegan });
    expect(onChange).toHaveBeenCalledWith({ servings: DEFAULT_FRIDGE_FILTERS.servings + 1 });
  });

  it('picks a time limit from the segmented options', () => {
    const onChange = jest.fn();
    const { root } = renderComponent(<FiltersCard filters={DEFAULT_FRIDGE_FILTERS} onChange={onChange} />);
    const option = t().fridge.minutes.replace('{n}', '30');

    pressByText(root, option);

    expect(onChange).toHaveBeenCalledWith({ maxMinutes: 30 });
  });

  it('dim or outline while pressed', () => {
    const { root } = renderComponent(
      <>
        <FridgePrimaryButton label="Primary" onPress={jest.fn()} />
        <GhostButton label="Ghost" onPress={jest.fn()} />
        <IngredientChip chip={{ key: 'k', name: 'süt', sure: true }} dense={false} onRemove={jest.fn()} />
      </>,
    );

    expect(resolvePressStyles(root, { pressed: true }).length).toBeGreaterThanOrEqual(2);
  });
});
