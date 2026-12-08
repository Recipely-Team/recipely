/**
 * Reduce Motion is honoured everywhere else in the app; the loading skeleton
 * kept sweeping. With it on, the block is drawn still — no band.
 */
import { renderComponent } from '@presentation/base/test-support/render-component';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader';

const mockReduceMotion = { value: false };
jest.mock('@presentation/base/hooks/accessibility/use-reduce-motion', () => ({ useReduceMotion: () => mockReduceMotion.value }));

const viewCount = (): number => renderComponent(<SkeletonLoader width={300} height={20} />).root.findAll(() => true).length;

describe('the skeleton under Reduce Motion', () => {
  it('draws no moving band when Reduce Motion is on', () => {
    mockReduceMotion.value = false;
    const moving = viewCount();
    mockReduceMotion.value = true;
    expect(viewCount()).toBeLessThan(moving);
  });
});
