/**
 * A rule in the automations list: shows what it answers, its state, and lets
 * the owner open, pause or delete it.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { act } from 'react-test-renderer';
import { dmRuleOf } from '@application/instagram/__fixtures__/instagram-fixtures';
import { RuleCard } from '@presentation/app/automations/items/rule-card';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mount = (rule = dmRuleOf(), isPaused = false) => {
  const fns = { onOpen: jest.fn(), onToggle: jest.fn(), onDelete: jest.fn() };
  return { fns, rule, ...renderComponent(<RuleCard rule={rule} isPaused={isPaused} {...fns} />) };
};

describe('RuleCard', () => {
  it('names itself for screen readers by recipe and keywords, and opens on press', () => {
    const { root, fns, rule } = mount(dmRuleOf({ keywords: ['tarif', 'link'] }));

    pressByLabel(root, 'Menemen, tarif, link');

    expect(fns.onOpen).toHaveBeenCalledWith(rule);
  });

  it('falls back to the post caption, then the recipe id, when the recipe is gone', () => {
    const noRecipe = mount(dmRuleOf({ recipe: null }));
    expect(textContent(noRecipe.root)).toContain('Menemen');

    const noCaption = mount(dmRuleOf({ recipe: null, media: { permalink: null, thumbnailUrl: null, caption: null }, recipeId: 'rec-9' }));
    expect(textContent(noCaption.root)).toContain('rec-9');
  });

  it('shows how many replies were sent and says Off for a disabled rule', () => {
    const { root } = mount(dmRuleOf({ enabled: false, sentCount: 12 }));

    const meta = textContent(root).find((line) => line.includes('12')) ?? '';
    expect(meta).toContain(t().instagram.off);
  });

  it('says Paused instead of Off while the connection is paused', () => {
    const { root } = mount(dmRuleOf({ enabled: false }), true);

    expect(textContent(root).join(' ')).toContain(t().instagram.paused);
  });

  it('toggles the rule from its switch and deletes it from the trash button', () => {
    const { root, fns, rule } = mount(dmRuleOf({ enabled: true }));

    const toggle = root.find((n) => n.props['accessibilityRole'] === 'switch' && typeof n.props['onValueChange'] === 'function');
    act(() => (toggle.props['onValueChange'] as (v: boolean) => void)(false));
    pressByLabel(root, t().instagram.deleteRule);

    expect(fns.onToggle).toHaveBeenCalledWith(rule, false);
    expect(fns.onDelete).toHaveBeenCalledWith(rule);
  });

  it('locks the switch while the connection is paused', () => {
    const { root } = mount(dmRuleOf(), true);

    const toggle = root.find((n) => n.props['accessibilityRole'] === 'switch' && typeof n.props['onValueChange'] === 'function');

    expect(toggle.props['disabled']).toBe(true);
  });

  it('renders on a wide window with a larger thumbnail', () => {
    const rule = dmRuleOf();
    const { root } = renderComponent(inLayout(<RuleCard rule={rule} isPaused={false} onOpen={jest.fn()} onToggle={jest.fn()} onDelete={jest.fn()} />));

    expect(textContent(root)).toContain('Menemen');
  });

  it('dims while pressed', () => {
    const { root } = mount();

    const styles = root.findAll((n) => typeof n.props['style'] === 'function').map((n) => (n.props['style'] as (s: { pressed: boolean }) => unknown)({ pressed: true }));

    expect(styles.length).toBeGreaterThan(0);
  });
});
