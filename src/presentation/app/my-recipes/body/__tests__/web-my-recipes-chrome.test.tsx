/** My Recipes on the web: the header band with its create button, and the underlined tab row with count pills. */
import { TabType as TabValue } from '@presentation/app/my-recipes/model/tab-type';
import { WebMyRecipesHeader } from '@presentation/app/my-recipes/body/web-my-recipes-header';
import { WebMyRecipesTabs } from '@presentation/app/my-recipes/body/web-my-recipes-tabs';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

describe('WebMyRecipesHeader', () => {
  it('shows the title and subtitle and opens recipe creation from the button', () => {
    const onCreate = jest.fn();
    const { root } = renderComponent(<WebMyRecipesHeader onCreate={onCreate} />);

    expect(textContent(root)).toEqual(expect.arrayContaining([t().myRecipes.title, t().myRecipes.webSubtitle]));
    pressByLabel(root, t().myRecipes.createNew);
    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it('dims the create button while pressed', () => {
    const { root } = renderComponent(<WebMyRecipesHeader onCreate={jest.fn()} />);

    expect(JSON.stringify(resolvePressStyles(root, { pressed: true }))).not.toBe(JSON.stringify(resolvePressStyles(root, { pressed: false })));
  });
});

describe('WebMyRecipesTabs', () => {
  const tabs = [
    { key: TabValue.Saved, label: 'Saved', count: 3 },
    { key: TabValue.Created, label: 'Created', count: 12 },
  ] as const;
  const mount = (active: TabValue) => {
    const onChange = jest.fn();
    return { ...renderComponent(<WebMyRecipesTabs tabs={tabs} active={active} onChange={onChange} />), onChange };
  };
  const selectedLabels = (root: ReturnType<typeof mount>['root']): string[] =>
    root
      .findAll((node) => node.props['accessibilityRole'] === 'tab' && (node.props['accessibilityState'] as { selected: boolean }).selected && typeof node.props['onPress'] === 'function')
      .map((node) => node.props['accessibilityLabel'] as string);

  it('shows each tab with its count', () => {
    const { root } = mount(TabValue.Saved);

    expect(textContent(root)).toEqual(expect.arrayContaining(['Saved', '3', 'Created', '12']));
  });

  it('marks only the active tab selected', () => {
    expect(new Set(selectedLabels(mount(TabValue.Saved).root))).toEqual(new Set(['Saved']));
    expect(new Set(selectedLabels(mount(TabValue.Created).root))).toEqual(new Set(['Created']));
  });

  it('switches to the pressed tab', () => {
    const { root, onChange } = mount(TabValue.Saved);

    pressByLabel(root, 'Created');

    expect(onChange).toHaveBeenCalledWith(TabValue.Created);
  });
});
