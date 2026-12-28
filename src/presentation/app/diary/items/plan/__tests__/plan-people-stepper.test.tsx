import { PlanPeopleStepper } from '@presentation/app/diary/items/plan/plan-people-stepper';
import { isLabelDisabled, pressByLabel, renderComponent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

describe('PlanPeopleStepper', () => {
  it('steps by one person and stops at one and at twelve', () => {
    const onChange = jest.fn();
    const { root } = renderComponent(<PlanPeopleStepper people={2} onChange={onChange} />);
    pressByLabel(root, t().household.more);
    pressByLabel(root, t().household.fewer);
    expect(onChange.mock.calls).toEqual([[3], [1]]);
    const { root: least } = renderComponent(<PlanPeopleStepper people={1} onChange={onChange} />);
    const { root: most } = renderComponent(<PlanPeopleStepper people={12} onChange={onChange} />);
    expect(isLabelDisabled(least, t().household.fewer)).toBe(true);
    expect(isLabelDisabled(most, t().household.more)).toBe(true);
  });
});
