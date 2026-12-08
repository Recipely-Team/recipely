/**
 * The Chefs screen showed one centred spinner while it loaded, then a grid of
 * cards appeared and the page changed shape (owner, 2026-12-02: "chefs screen
 * needs a shimmer for mobile and bigger screens"). It now shows placeholder
 * cards in the loaded grid's own columns.
 */
import { ActivityIndicator } from 'react-native';
import { StoreStatus } from '@application/store/store-status';
import { CreatorsGrid } from '@presentation/app/creators/body/creators-grid';
import { CreatorsGridMetrics } from '@presentation/app/creators/model/creators-grid-metrics';
import type { UseCreatorsScreenResult } from '@presentation/app/creators/model/use-creators-screen-result';
import { CreatorCardSkeleton } from '@presentation/base/widgets/creators/creator-card-skeleton';
import { renderComponent } from '@presentation/base/test-support/render-component';

const loadingVm = (columns: number) =>
  ({ listState: { status: StoreStatus.Loading }, columns, gap: CreatorsGridMetrics.gap, creators: [], onOpenCreator: jest.fn() }) as unknown as UseCreatorsScreenResult;

describe('the Chefs grid keeps its shape while it loads', () => {
  it.each([[2], [5]])('fills %i columns with placeholder cards, no spinner', (columns) => {
    const { root } = renderComponent(<CreatorsGrid vm={loadingVm(columns)} scrollable={{} as never} />);

    expect(root.findAllByType(ActivityIndicator)).toHaveLength(0);
    expect(root.findAllByType(CreatorCardSkeleton)).toHaveLength(columns * CreatorsGridMetrics.skeletonRows);
  });
});
