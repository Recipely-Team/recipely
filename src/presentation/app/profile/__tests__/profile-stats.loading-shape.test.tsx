/**
 * The symptom (Mac, 2026-12-02): while the profile loaded, a spinner stood
 * where the Recipes / Likes / Views / Saved row goes; when the numbers came the
 * card changed height and everything under it jumped.
 *
 * The loading state is now the same row — the same four labels, a shimmer in
 * place of each number — so the card keeps its size when it fills in.
 */
import { ActivityIndicator } from 'react-native';
import { ProfileStats } from '@presentation/app/profile/body/profile-stats';
import { StoreStatus } from '@application/store/store-status';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';
import { upperCase } from '@presentation/i18n/upper-case';
import type { ProfileStatsState } from '@presentation/app/profile/model/profile-stats-state';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

const loading = { status: StoreStatus.Loading } as ProfileStatsState;
const labels = (): string[] => [t().profile.recipes, t().profile.likes, t().profile.views, t().profile.saved].map((label) => upperCase(label));

describe('profile stats keep their shape while they load', () => {
  it.each([[false], [true]])('shows the four labels with a shimmer for each number, no spinner (grid: %s)', (isGrid) => {
    const { root } = renderComponent(<ProfileStats stats={loading} isGrid={isGrid} />);

    expect(root.findAllByType(ActivityIndicator)).toHaveLength(0);
    expect(root.findAllByType(SkeletonLoader)).toHaveLength(4);
    expect(textContent(root)).toEqual(expect.arrayContaining(labels()));
  });
});
