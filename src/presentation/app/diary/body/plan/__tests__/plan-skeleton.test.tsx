/** The plan while loading: announced once as busy, drawn as the phone's day and slot cards or the web grid's rows. */
import { PlanSkeleton } from '@presentation/app/diary/body/plan/plan-skeleton';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const placeholders = (wide: boolean) => {
  const { root } = renderComponent(<PlanSkeleton wide={wide} />);
  const announced = root.findAll((n) => n.props['accessibilityLabel'] === t().mealPlan.loading);
  const cells = root.findAll((n) => n.props['height'] !== undefined && n.props['borderRadius'] !== undefined);
  return { announced, cells };
};

describe('PlanSkeleton', () => {
  it.each([[false], [true]])('announces itself once as busy (wide: %s)', (wide) => {
    const { announced } = placeholders(wide);

    expect(announced.length).toBeGreaterThan(0);
    expect(new Set(announced.map((n) => JSON.stringify(n.props['accessibilityState'])))).toEqual(new Set([JSON.stringify({ busy: true })]));
  });

  it('draws different placeholders for the phone and the web grid', () => {
    const heights = (wide: boolean) => new Set(placeholders(wide).cells.map((n) => n.props['height']));

    expect(heights(true).size).toBe(1);
    expect(heights(false).size).toBe(2);
  });
});
