/** The recipes / likes / views / saved row: each state of the stats and the tabs it links to. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

import { ProfileStats } from '@presentation/app/profile/body/profile-stats';
import { StoreStatus } from '@application/store/store-status';
import type { ProfileStatsState } from '@presentation/app/profile/model/profile-stats-state';
import { RoutePaths } from '@presentation/base/constants';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const loaded: ProfileStatsState = { status: StoreStatus.Loaded, recipeCount: 12, totalLikes: 1500, totalViews: 2_300_000, savedCount: 4 };

describe('ProfileStats', () => {
  beforeEach(() => mockRouter.push.mockClear());

  it('shows the four counts, abbreviating the large ones', () => {
    const { root } = renderComponent(<ProfileStats stats={loaded} />);

    expect(textContent(root)).toEqual(expect.arrayContaining(['12', '4']));
    expect(textContent(root).some((text) => /1[.,]5\s?K/i.test(text))).toBe(true);
    expect(textContent(root).some((text) => /2[.,]3\s?M/i.test(text))).toBe(true);
  });

  it('opens the Created and Saved tabs from their counts', () => {
    const { root } = renderComponent(<ProfileStats stats={loaded} />);

    pressByLabel(root, `12 ${t().profile.recipes}`);
    pressByLabel(root, `4 ${t().profile.saved}`);

    expect(mockRouter.push).toHaveBeenNthCalledWith(1, RoutePaths.myRecipesTab(RoutePaths.myRecipesCreatedTab));
    expect(mockRouter.push).toHaveBeenNthCalledWith(2, RoutePaths.myRecipesTab(RoutePaths.myRecipesSavedTab));
  });

  it('leaves likes and views as plain text, not links', () => {
    const { root } = renderComponent(<ProfileStats stats={loaded} isGrid />);

    const cell = (label: string): { role: unknown; disabled: unknown } => {
      const node = root.find((n) => typeof n.props['accessibilityLabel'] === 'string' && n.props['accessibilityLabel'].endsWith(` ${label}`) && n.props['accessibilityRole'] !== undefined);
      return { role: node.props['accessibilityRole'], disabled: node.props['disabled'] };
    };

    expect(cell(t().profile.likes)).toEqual({ role: 'text', disabled: true });
    expect(cell(t().profile.views)).toEqual({ role: 'text', disabled: true });
    expect(cell(t().profile.recipes)).toEqual({ role: 'link', disabled: false });
    expect(cell(t().profile.saved)).toEqual({ role: 'link', disabled: false });
  });

  it('dims a pressed count', () => {
    const { root } = renderComponent(<ProfileStats stats={loaded} />);

    const styles = resolvePressStyles(root, { pressed: true }).map((s) => flatStyle(s).opacity);

    expect(styles.every((opacity) => opacity === opacities.pressedSubtle)).toBe(true);
  });

  it('shows the failure message with a retry that calls back', () => {
    const onRetry = jest.fn();
    const { root } = renderComponent(<ProfileStats stats={{ status: StoreStatus.Error, message: 'Stats are down', onRetry }} />);

    expect(textContent(root)).toContain('Stats are down');
    pressByLabel(root, t().common.retry);

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('draws nothing while idle', () => {
    const { root } = renderComponent(<ProfileStats stats={{ status: StoreStatus.Idle } as ProfileStatsState} />);

    expect(textContent(root)).toHaveLength(0);
  });
});
